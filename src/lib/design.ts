import { generateDesignFromDescription } from "@/lib/design-from-description";
import {
  DEFAULT_DESIGN_SPEC,
  parseStoredDesign,
  type DesignSpec,
} from "@/lib/design-spec";
import { prisma } from "@/lib/db";

export type { DesignSpec } from "@/lib/design-spec";
export { parseStoredDesign, specSummary } from "@/lib/design-spec";

/** @deprecated use parseStoredDesign */
export const parseTankerConfig = parseStoredDesign;

export const DEFAULT_DESIGN_SPEC_EXPORT = DEFAULT_DESIGN_SPEC;

export function isCustomFabricationLine(description: string, productId?: string | null) {
  const lower = description.toLowerCase();
  return (
    !productId ||
    lower.includes("tanker") ||
    lower.includes("tank") ||
    lower.includes("vessel") ||
    lower.includes("fabricat") ||
    lower.includes("custom") ||
    lower.includes("hopper") ||
    lower.includes("frame") ||
    lower.includes("pipe") ||
    lower.includes("heat exchanger") ||
    lower.includes("enclosure")
  );
}

export function orderRequiresDesign(
  items: { description: string; productId?: string | null }[]
) {
  return items.some((i) => isCustomFabricationLine(i.description, i.productId));
}

export async function inferDesignFromDescription(
  items: { description: string; quantity: number; productId?: string | null }[]
): Promise<DesignSpec | null> {
  const customLine = items.find((i) =>
    isCustomFabricationLine(i.description, i.productId)
  );
  if (!customLine) return null;
  return generateDesignFromDescription(customLine.description);
}

export async function createDesignSnapshot(
  customerId: string,
  spec: DesignSpec,
  name?: string
) {
  return prisma.productDesign.create({
    data: {
      customerId,
      name: name ?? spec.title,
      config: JSON.stringify(spec),
    },
  });
}

export async function linkDesignToQuotation(designId: string, quotationId: string) {
  await prisma.productDesign.updateMany({
    where: { quotationId },
    data: { quotationId: null },
  });
  return prisma.productDesign.update({
    where: { id: designId },
    data: { quotationId, approved: true },
  });
}

export async function linkDesignToOrder(designId: string, orderId: string) {
  return prisma.productDesign.update({
    where: { id: designId },
    data: { orderId },
  });
}

export async function ensureDesignForQuotation(quotationId: string) {
  const existing = await prisma.productDesign.findUnique({
    where: { quotationId },
  });
  if (existing) return existing;

  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { items: true },
  });
  if (!quotation || !orderRequiresDesign(quotation.items)) return null;

  const spec =
    (await inferDesignFromDescription(quotation.items)) ?? DEFAULT_DESIGN_SPEC;

  return prisma.productDesign.create({
    data: {
      customerId: quotation.customerId,
      quotationId: quotation.id,
      name: `Design for ${quotation.number}`,
      config: JSON.stringify(spec),
      approved: true,
    },
  });
}

export async function getDesignConfigForOrder(orderId: string): Promise<{
  spec: DesignSpec;
  designId: string;
  name: string;
} | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      design: true,
      items: true,
      quotation: { include: { design: true } },
    },
  });
  if (!order) return null;

  const linked = order.design ?? order.quotation?.design;
  if (linked) {
    return {
      designId: linked.id,
      name: linked.name,
      spec: parseStoredDesign(linked.config),
    };
  }

  if (!orderRequiresDesign(order.items)) return null;

  const inferred =
    (await inferDesignFromDescription(order.items)) ?? DEFAULT_DESIGN_SPEC;
  return {
    designId: "inferred",
    name: `Order ${order.number}`,
    spec: inferred,
  };
}

export async function propagateDesignToOrder(quotationId: string, orderId: string) {
  let design = await prisma.productDesign.findUnique({
    where: { quotationId },
  });

  if (!design) {
    design = await ensureDesignForQuotation(quotationId);
  }

  if (!design) return null;

  return linkDesignToOrder(design.id, orderId);
}

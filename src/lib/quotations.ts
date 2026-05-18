import { prisma } from "@/lib/db";
import {
  inferDesignFromDescription,
  linkDesignToQuotation,
  orderRequiresDesign,
} from "@/lib/design";
import { DEFAULT_DESIGN_SPEC } from "@/lib/design-spec";
import { calculateQuoteLines, reserveInventory } from "@/lib/pricing";
import { generateNumber } from "@/lib/utils";
import type { QuoteLineInput } from "@/lib/pricing";

export async function createQuotation(
  customerId: string,
  lines: QuoteLineInput[],
  notes?: string,
  designId?: string
) {
  const { lines: calculated, subtotal, taxRate, taxAmount, total } =
    await calculateQuoteLines(lines);

  const number = await generateNumber("QT");
  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 14);

  const quotation = await prisma.quotation.create({
    data: {
      number,
      customerId,
      status: "SENT",
      notes,
      subtotal,
      taxRate,
      taxAmount,
      total,
      validUntil,
      items: {
        create: calculated.map((l) => ({
          productId: l.productId,
          description: l.description,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineTotal: l.lineTotal,
        })),
      },
    },
    include: { items: true, customer: true },
  });

  await reserveInventory(
    calculated.map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
    }))
  );

  if (designId) {
    const design = await prisma.productDesign.findFirst({
      where: { id: designId, customerId },
    });
    if (design) await linkDesignToQuotation(design.id, quotation.id);
  } else if (orderRequiresDesign(quotation.items)) {
    const inferred =
      (await inferDesignFromDescription(quotation.items)) ?? DEFAULT_DESIGN_SPEC;
    await prisma.productDesign.create({
      data: {
        customerId,
        quotationId: quotation.id,
        name: `Design for ${number}`,
        config: JSON.stringify(inferred),
        approved: true,
      },
    });
  }

  await prisma.activityLog.create({
    data: {
      type: "QUOTATION_CREATED",
      message: `Quotation ${number} created for ${quotation.customer.name}`,
      meta: JSON.stringify({ quotationId: quotation.id, total }),
    },
  });

  return prisma.quotation.findUniqueOrThrow({
    where: { id: quotation.id },
    include: { items: true, customer: true, design: true },
  });
}

export async function acceptQuotation(quotationId: string) {
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { items: true, order: true },
  });
  if (!quotation) throw new Error("Quotation not found");
  if (quotation.status === "ACCEPTED" && quotation.order)
    return quotation.order;
  if (quotation.status !== "SENT" && quotation.status !== "DRAFT")
    throw new Error("Quotation cannot be accepted");

  const orderNumber = await generateNumber("ORD");

  const order = await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { status: "ACCEPTED" },
    });

    const deliveryEta = new Date();
    deliveryEta.setDate(deliveryEta.getDate() + 21);

    const created = await tx.order.create({
      data: {
        number: orderNumber,
        customerId: quotation.customerId,
        quotationId: quotation.id,
        status: "CONFIRMED",
        subtotal: quotation.subtotal,
        taxAmount: quotation.taxAmount,
        total: quotation.total,
        deliveryEta,
        items: {
          create: quotation.items.map((item) => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),
        },
      },
      include: { items: true },
    });

    for (const item of quotation.items) {
      if (!item.productId) continue;
      await tx.inventoryItem.update({
        where: { productId: item.productId },
        data: {
          quantity: { decrement: Math.floor(item.quantity) },
          reservedQty: { decrement: Math.floor(item.quantity) },
        },
      });
    }

    const hasCustom = quotation.items.some((i) => !i.productId);
    await tx.productionTask.create({
      data: {
        orderId: created.id,
        title: hasCustom
          ? "Custom fabrication & assembly"
          : "Pick, pack & quality check",
        description: hasCustom
          ? "Manufacturing per approved design specifications"
          : "Prepare order for dispatch",
        status: "PLANNED",
        progress: 0,
      },
    });

    if (hasCustom) {
      await tx.productionTask.create({
        data: {
          orderId: created.id,
          title: "Material procurement",
          description: "Source stainless steel and accessories",
          status: "PLANNED",
          progress: 0,
        },
      });
    }

    await tx.order.update({
      where: { id: created.id },
      data: { status: "IN_PRODUCTION" },
    });

    await tx.activityLog.create({
      data: {
        type: "ORDER_CREATED",
        message: `Order ${orderNumber} created from ${quotation.number}`,
        meta: JSON.stringify({ orderId: created.id }),
      },
    });

    return created;
  });

  const { propagateDesignToOrder } = await import("@/lib/design");
  await propagateDesignToOrder(quotationId, order.id);

  return prisma.order.findUniqueOrThrow({
    where: { id: order.id },
    include: { items: true, design: true },
  });
}

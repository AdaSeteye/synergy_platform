import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { createQuotation, acceptQuotation } from "@/lib/quotations";

const lineSchema = z.object({
  productId: z.string().optional(),
  description: z.string().min(1),
  quantity: z.number().positive(),
});

const createSchema = z.object({
  lines: z.array(lineSchema).min(1),
  notes: z.string().optional(),
  designId: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  const isStaff =
    session?.role === "ADMIN" || session?.role === "STAFF";

  if (isStaff) {
    const quotations = await prisma.quotation.findMany({
      include: { customer: true, items: true, order: true, design: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ quotations });
  }

  const { customer } = await resolvePortalCustomer({ establishGuest: true });
  const quotations = await prisma.quotation.findMany({
    where: { customerId: customer.id },
    include: { items: true, order: true, design: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ quotations });
}

export async function POST(req: Request) {
  const body = createSchema.parse(await req.json());
  const { customer } = await resolvePortalCustomer({ establishGuest: true });

  const quotation = await createQuotation(
    customer.id,
    body.lines,
    body.notes,
    body.designId
  );

  return NextResponse.json({ quotation });
}

export async function PATCH(req: Request) {
  const { quotationId, action } = z
    .object({
      quotationId: z.string(),
      action: z.enum(["accept", "reject"]),
    })
    .parse(await req.json());

  const { customer } = await resolvePortalCustomer({ establishGuest: true });
  const quotation = await prisma.quotation.findFirst({
    where: { id: quotationId, customerId: customer.id },
  });

  if (!quotation) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }

  if (action === "reject") {
    await prisma.quotation.update({
      where: { id: quotationId },
      data: { status: "REJECTED" },
    });
    return NextResponse.json({ ok: true });
  }

  const order = await acceptQuotation(quotationId);
  return NextResponse.json({ order });
}

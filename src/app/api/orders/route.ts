import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export async function GET() {
  const session = await getSession();
  const isStaff =
    session?.role === "ADMIN" || session?.role === "STAFF";

  if (isStaff) {
    const orders = await prisma.order.findMany({
      include: {
        customer: true,
        items: true,
        production: true,
        design: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ orders });
  }

  const { customer } = await resolvePortalCustomer({ establishGuest: true });
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    include: {
      customer: true,
      items: true,
      production: true,
      design: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "STAFF")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { orderId, status, deliveryEta } = z
    .object({
      orderId: z.string(),
      status: z
        .enum([
          "PENDING",
          "CONFIRMED",
          "IN_PRODUCTION",
          "READY",
          "SHIPPED",
          "DELIVERED",
          "CANCELLED",
        ])
        .optional(),
      deliveryEta: z.string().optional(),
    })
    .parse(await req.json());

  const order = await prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      deliveryEta: deliveryEta ? new Date(deliveryEta) : undefined,
    },
    include: { customer: true },
  });

  await prisma.activityLog.create({
    data: {
      type: "ORDER_UPDATED",
      message: `Order ${order.number} status → ${status ?? "updated"}`,
    },
  });

  return NextResponse.json({ order });
}

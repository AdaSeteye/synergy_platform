import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDesignConfigForOrder, orderRequiresDesign } from "@/lib/design";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true, items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const session = await getSession();
  const isStaff = session?.role === "ADMIN" || session?.role === "STAFF";

  if (!isStaff) {
    const { customer } = await resolvePortalCustomer({ establishGuest: true });
    if (order.customerId !== customer.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  if (!orderRequiresDesign(order.items)) {
    return NextResponse.json({
      hasDesign: false,
      message: "This order has no custom fabrication items for 3D preview.",
    });
  }

  const design = await getDesignConfigForOrder(orderId);
  if (!design) {
    return NextResponse.json({ error: "Design not available" }, { status: 404 });
  }

  return NextResponse.json({
    hasDesign: true,
    orderNumber: order.number,
    design,
  });
}

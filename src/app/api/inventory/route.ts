import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/auth";

/** Public product catalog for quotes and browsing. */
export async function GET() {
  const products = await prisma.product.findMany({
    include: { inventory: true },
    orderBy: { category: "asc" },
  });

  const lowStock = products.filter((p) => {
    const qty = p.inventory?.quantity ?? 0;
    return qty <= p.minStock;
  });

  return NextResponse.json({ products, lowStockCount: lowStock.length });
}

export async function PATCH(req: Request) {
  const session = await requireSession(["ADMIN", "STAFF"]);
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { productId, quantity, location } = z
    .object({
      productId: z.string(),
      quantity: z.number().int().nonnegative().optional(),
      location: z.string().optional(),
    })
    .parse(await req.json());

  const item = await prisma.inventoryItem.update({
    where: { productId },
    data: {
      quantity,
      location,
      lastRestockedAt: quantity !== undefined ? new Date() : undefined,
    },
    include: { product: true },
  });

  return NextResponse.json({ item });
}

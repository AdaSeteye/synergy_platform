import { prisma } from "@/lib/db";

export type QuoteLineInput = {
  productId?: string;
  description: string;
  quantity: number;
};

export async function calculateQuoteLines(lines: QuoteLineInput[]) {
  const result: {
    productId?: string;
    description: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    inStock: boolean;
    availableQty: number;
  }[] = [];

  for (const line of lines) {
    let unitPrice = 0;
    let inStock = true;
    let availableQty = 999;

    if (line.productId) {
      const product = await prisma.product.findUnique({
        where: { id: line.productId },
        include: { inventory: true },
      });
      if (product) {
        unitPrice = product.basePrice;
        availableQty =
          (product.inventory?.quantity ?? 0) -
          (product.inventory?.reservedQty ?? 0);
        inStock = availableQty >= line.quantity;
      }
    } else {
      unitPrice = estimateCustomUnitPrice(line.description);
    }

    const lineTotal = unitPrice * line.quantity;
    result.push({
      productId: line.productId,
      description: line.description,
      quantity: line.quantity,
      unitPrice,
      lineTotal,
      inStock,
      availableQty,
    });
  }

  const subtotal = result.reduce((s, l) => s + l.lineTotal, 0);
  const taxRate = 0.15;
  const taxAmount = subtotal * taxRate;
  const total = subtotal + taxAmount;

  return { lines: result, subtotal, taxRate, taxAmount, total };
}

function estimateCustomUnitPrice(description: string) {
  const lower = description.toLowerCase();
  if (lower.includes("tanker")) return 12500;
  if (lower.includes("fabricat")) return 8500;
  if (lower.includes("pipe")) return 45;
  if (lower.includes("sheet")) return 120;
  return 2500;
}

export async function reserveInventory(
  lines: { productId?: string; quantity: number }[]
) {
  for (const line of lines) {
    if (!line.productId) continue;
    await prisma.inventoryItem.update({
      where: { productId: line.productId },
      data: { reservedQty: { increment: line.quantity } },
    });
  }
}

export async function commitInventory(
  lines: { productId?: string; quantity: number }[]
) {
  for (const line of lines) {
    if (!line.productId) continue;
    await prisma.inventoryItem.update({
      where: { productId: line.productId },
      data: {
        quantity: { decrement: Math.floor(line.quantity) },
        reservedQty: { decrement: Math.floor(line.quantity) },
      },
    });
  }
}

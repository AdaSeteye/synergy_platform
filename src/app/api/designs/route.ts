import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export async function GET() {
  const { customer } = await resolvePortalCustomer({ establishGuest: true });
  const designs = await prisma.productDesign.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ designs });
}

export async function POST(req: Request) {
  const body = z
    .object({
      name: z.string(),
      config: z.record(z.unknown()),
    })
    .parse(await req.json());

  const { customer } = await resolvePortalCustomer({ establishGuest: true });

  const design = await prisma.productDesign.create({
    data: {
      customerId: customer.id,
      name: body.name,
      config: JSON.stringify(body.config),
    },
  });

  return NextResponse.json({ design });
}

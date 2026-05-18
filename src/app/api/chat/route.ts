import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAssistantReply } from "@/lib/ai";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  if (!conversationId) {
    return NextResponse.json({ error: "conversationId required" }, { status: 400 });
  }

  const { customer } = await resolvePortalCustomer({ establishGuest: true });
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, customerId: customer.id },
  });
  if (!conversation) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ messages });
}

const postSchema = z.object({
  message: z.string().min(1),
  conversationId: z.string().optional(),
  channel: z.enum(["WEB", "WHATSAPP", "TELEGRAM"]).optional(),
});

export async function POST(req: Request) {
  const body = postSchema.parse(await req.json());
  const { customer } = await resolvePortalCustomer({ establishGuest: true });

  let conversationId = body.conversationId;
  if (conversationId) {
    const owned = await prisma.conversation.findFirst({
      where: { id: conversationId, customerId: customer.id },
    });
    if (!owned) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  } else {
    const conv = await prisma.conversation.create({
      data: {
        customerId: customer.id,
        channel: body.channel ?? "WEB",
        subject: "Customer inquiry",
      },
    });
    conversationId = conv.id;
  }

  await prisma.message.create({
    data: {
      conversationId,
      role: "user",
      content: body.message,
    },
  });

  const reply = await getAssistantReply(body.message, conversationId);

  await prisma.message.create({
    data: {
      conversationId,
      role: "assistant",
      content: reply,
    },
  });

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ conversationId, messages });
}

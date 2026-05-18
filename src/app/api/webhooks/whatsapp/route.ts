import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAssistantReply } from "@/lib/ai";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (
    mode === "subscribe" &&
    token === process.env.WHATSAPP_VERIFY_TOKEN &&
    challenge
  ) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(req: Request) {
  const payload = await req.json();
  const message = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  const from = message?.from;
  const text = message?.text?.body;

  if (!from || !text) {
    return NextResponse.json({ ok: true });
  }

  let conv = await prisma.conversation.findFirst({
    where: { channel: "WHATSAPP", externalId: from },
  });

  if (!conv) {
    conv = await prisma.conversation.create({
      data: { channel: "WHATSAPP", externalId: from, subject: `WhatsApp ${from}` },
    });
  }

  await prisma.message.create({
    data: { conversationId: conv.id, role: "user", content: text },
  });

  const reply = await getAssistantReply(text, conv.id);
  await prisma.message.create({
    data: { conversationId: conv.id, role: "assistant", content: reply },
  });

  // In production: POST reply to Meta Graph API using WHATSAPP_ACCESS_TOKEN
  return NextResponse.json({ ok: true, reply });
}

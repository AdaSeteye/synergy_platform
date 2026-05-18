import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAssistantReply } from "@/lib/ai";

export async function POST(req: Request) {
  const update = await req.json();
  const message = update?.message;
  const chatId = message?.chat?.id?.toString();
  const text = message?.text;

  if (!chatId || !text) {
    return NextResponse.json({ ok: true });
  }

  let conv = await prisma.conversation.findFirst({
    where: { channel: "TELEGRAM", externalId: chatId },
  });

  if (!conv) {
    conv = await prisma.conversation.create({
      data: {
        channel: "TELEGRAM",
        externalId: chatId,
        subject: `Telegram ${chatId}`,
      },
    });
  }

  await prisma.message.create({
    data: { conversationId: conv.id, role: "user", content: text },
  });

  const reply = await getAssistantReply(text, conv.id);
  await prisma.message.create({
    data: { conversationId: conv.id, role: "assistant", content: reply },
  });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (token) {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: reply }),
    }).catch(() => undefined);
  }

  return NextResponse.json({ ok: true });
}

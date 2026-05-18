import OpenAI from "openai";
import { prisma } from "@/lib/db";

const SYSTEM_PROMPT = `You are Synergy Assistant, the AI customer service agent for Synergy — a stainless steel manufacturing and trading company.

You help customers with:
- Product information (sheets, pipes, raw materials, finished goods, custom tankers and fabricated equipment)
- Submitting requirements and requesting quotations
- Order status and delivery updates
- Guiding them through the ordering process on the platform

Be professional, concise, and helpful. If you don't know specific order details, suggest they check the Orders section or contact support.
Pricing is indicative; formal quotes are generated in the Quotations module after requirements are submitted.`;

const FALLBACK_RESPONSES: Record<string, string> = {
  quote:
    "To request a quotation, go to **Portal → Request Quote**, add your line items (or describe custom fabrication needs), and we'll check stock and generate pricing automatically.",
  order:
    "You can track orders under **Portal → My Orders**. Statuses include pending, in production, shipped, and delivered.",
  inventory:
    "We maintain real-time stock for raw materials, stainless sheets, pipes, and finished products. Availability is checked automatically when you request a quote.",
  tanker:
    "For custom tankers, use **Portal → 3D Designer** to set dimensions, material, compartments, and accessories — you'll get a live 3D preview before production.",
  default:
    "I'm here to help with products, quotations, orders, and custom stainless steel fabrication. What would you like to know?",
};

function matchFallback(message: string): string | null {
  const m = message.toLowerCase();
  if (m.includes("quot") || m.includes("price")) return FALLBACK_RESPONSES.quote;
  if (m.includes("order") || m.includes("delivery") || m.includes("ship"))
    return FALLBACK_RESPONSES.order;
  if (m.includes("stock") || m.includes("inventory") || m.includes("available"))
    return FALLBACK_RESPONSES.inventory;
  if (m.includes("tanker") || m.includes("3d") || m.includes("custom") || m.includes("design"))
    return FALLBACK_RESPONSES.tanker;
  return null;
}

export async function getAssistantReply(
  userMessage: string,
  conversationId?: string
) {
  let context = "";
  if (conversationId) {
    const recent = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 8,
    });
    context = recent
      .reverse()
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return matchFallback(userMessage) ?? FALLBACK_RESPONSES.default;
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...(context
          ? [{ role: "user" as const, content: `Recent conversation:\n${context}` }]
          : []),
        { role: "user", content: userMessage },
      ],
      max_tokens: 500,
      temperature: 0.6,
    });
    return (
      completion.choices[0]?.message?.content?.trim() ??
      FALLBACK_RESPONSES.default
    );
  } catch {
    return matchFallback(userMessage) ?? FALLBACK_RESPONSES.default;
  }
}

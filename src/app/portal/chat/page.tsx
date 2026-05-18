import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ChatPanel } from "@/components/chat/chat-panel";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { prisma } from "@/lib/db";

export default async function ChatPage() {
  const { customer, displayName, isGuest } = await resolvePortalCustomer();

  const conversation = await prisma.conversation.findFirst({
    where: { customerId: customer.id, channel: "WEB" },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title="AI Assistant"
      description="Ask about products, request quotes, or check order status — no login required"
    >
      <ChatPanel conversationId={conversation?.id} />
    </DashboardShell>
  );
}

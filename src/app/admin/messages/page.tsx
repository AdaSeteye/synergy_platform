import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export default async function MessagesPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const conversations = await prisma.conversation.findMany({
    include: {
      customer: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Customer messages"
      description="Web chat, WhatsApp, and Telegram conversations"
    >
      <div className="space-y-3">
        {conversations.map((c) => {
          const last = c.messages[0];
          return (
            <div key={c.id} className="glass rounded-xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-steel-100">
                    {c.customer?.name ?? c.subject ?? "Unknown"}
                  </p>
                  <p className="text-xs text-steel-500">
                    Channel: {c.channel}
                    {c.externalId && ` · ${c.externalId}`}
                  </p>
                </div>
                <span className="text-xs text-steel-500">
                  {formatDate(c.updatedAt)}
                </span>
              </div>
              {last && (
                <p className="mt-3 line-clamp-2 text-sm text-steel-400">
                  <span className="text-steel-500">{last.role}: </span>
                  {last.content}
                </p>
              )}
            </div>
          );
        })}
        {conversations.length === 0 && (
          <p className="text-steel-500">No conversations yet.</p>
        )}
      </div>
    </DashboardShell>
  );
}

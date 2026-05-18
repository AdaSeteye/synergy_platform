import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession(["ADMIN", "STAFF"]);
  if (!session) redirect("/login");
  return children;
}

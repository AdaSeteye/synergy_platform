import Link from "next/link";
import {
  MessageSquare,
  FileText,
  Package,
  Box,
  Factory,
  ArrowRight,
  Hexagon,
} from "lucide-react";
import { getSession } from "@/lib/auth";

const features = [
  {
    icon: MessageSquare,
    title: "Omnichannel communication",
    desc: "Website chat, WhatsApp, and Telegram with an AI assistant.",
  },
  {
    icon: FileText,
    title: "Automated quotations",
    desc: "Stock-aware pricing from requirements to confirmed orders.",
  },
  {
    icon: Package,
    title: "Real-time inventory",
    desc: "Raw materials, sheets, pipes, and finished goods in one view.",
  },
  {
    icon: Box,
    title: "3D product designer",
    desc: "Configure custom tankers and preview before production.",
  },
  {
    icon: Factory,
    title: "Manufacturing tracking",
    desc: "Production tasks, material usage, and order status updates.",
  },
];

export default async function HomePage() {
  const session = await getSession();

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/20 text-accent-400">
            <Hexagon className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-bold tracking-wide">SYNERGY</span>
        </div>
        <nav className="flex items-center gap-3">
          {session ? (
            <Link
              href={session.role === "CUSTOMER" ? "/portal" : "/admin"}
              className="btn-primary"
            >
              Open dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link href="/portal" className="btn-primary">
                Customer portal
              </Link>
              <Link href="/login" className="btn-secondary">
                Staff sign in
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20">
        <section className="py-16 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-widest text-accent-400">
            Smart Manufacturing Platform
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight text-steel-50 md:text-5xl">
            Stainless steel operations,{" "}
            <span className="text-accent-400">automated end to end</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-steel-400">
            Replace manual workflows with integrated customer communication,
            quotation automation, inventory control, 3D visualization, and
            manufacturing management.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/portal" className="btn-primary px-6 py-3">
              Open customer portal
            </Link>
            <Link href="/login" className="btn-secondary px-6 py-3">
              Staff sign in
            </Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="glass card-hover rounded-xl p-6">
              <f.icon className="mb-4 h-8 w-8 text-accent-400" />
              <h3 className="font-semibold text-steel-100">{f.title}</h3>
              <p className="mt-2 text-sm text-steel-400">{f.desc}</p>
            </div>
          ))}
        </section>

        <section className="glass mt-16 rounded-xl p-8 text-center">
          <h2 className="text-xl font-semibold text-steel-100">Access</h2>
          <p className="mt-2 text-sm text-steel-400">
            Customer portal is open — no account needed. Staff admin: admin@synergy.com /
            staff@synergy.com (password: synergy123)
          </p>
        </section>
      </main>
    </div>
  );
}

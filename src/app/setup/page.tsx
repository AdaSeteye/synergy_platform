import Link from "next/link";
import { Hexagon } from "lucide-react";

export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="glass max-w-lg rounded-xl p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-500/20 text-accent-400">
          <Hexagon className="h-7 w-7" strokeWidth={2.5} />
        </div>
        <h1 className="text-xl font-semibold text-steel-100">
          Deployment setup required
        </h1>
        <p className="mt-3 text-sm text-steel-400">
          {reason === "tables"
            ? "Database is reachable but tables are missing. Redeploy after connecting Neon, or run prisma db push."
            : reason === "database"
              ? "The customer portal needs a PostgreSQL database. SQLite does not work on Vercel."
              : "Something is not configured correctly for this environment."}
        </p>
        <p className="mt-4 text-sm">
          <a
            href="/api/health/db"
            className="text-accent-400 underline hover:text-accent-300"
            target="_blank"
            rel="noreferrer"
          >
            Open database health check
          </a>{" "}
          — shows connection, tables, and env var status.
        </p>
        <ol className="mt-6 space-y-2 text-left text-sm text-steel-400">
          <li>
            1. Add <strong className="text-steel-200">Vercel Postgres</strong> or{" "}
            <a
              href="https://neon.tech"
              className="text-accent-400 underline"
              target="_blank"
              rel="noreferrer"
            >
              Neon
            </a>{" "}
            and connect it to the project.
          </li>
          <li>
            2. Set <code className="text-steel-300">DATABASE_URL</code> to the Postgres
            connection string.
          </li>
          <li>
            3. Set <code className="text-steel-300">JWT_SECRET</code> to a long random
            string.
          </li>
          <li>
            4. Redeploy, then run seed once:{" "}
            <code className="mt-1 block text-steel-300">npx prisma db seed</code>
          </li>
        </ol>
        <Link href="/" className="btn-secondary mt-8 inline-flex">
          Back to home
        </Link>
      </div>
    </div>
  );
}

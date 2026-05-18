import { NextResponse } from "next/server";
import {
  getDatabaseUrl,
  getDatabaseUrlSource,
  isDatabaseConfigured,
  prisma,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const report: Record<string, unknown> = {
    ok: false,
    databaseConfigured: isDatabaseConfigured(),
    databaseUrlSource: getDatabaseUrlSource(),
    hasDatabaseUrl: Boolean(getDatabaseUrl()),
    jwtSecretSet: Boolean(process.env.JWT_SECRET?.trim()),
    prismaConnected: false,
    tablesReady: false,
    customerCount: null as number | null,
    error: null as string | null,
    hint: null as string | null,
  };

  if (!report.databaseConfigured) {
    report.hint =
      "Set DATABASE_URL or connect Neon (adds POSTGRES_PRISMA_URL). Redeploy after adding env vars.";
    return NextResponse.json(report, { status: 503 });
  }

  if (!report.jwtSecretSet) {
    report.hint =
      "Set JWT_SECRET in Vercel → Settings → Environment Variables, then redeploy.";
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    report.prismaConnected = true;

    const count = await prisma.customer.count();
    report.tablesReady = true;
    report.customerCount = count;
    report.ok = true;
    return NextResponse.json(report);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    report.error = message;

    if (
      message.includes("does not exist") ||
      message.includes("P2021") ||
      message.includes("relation")
    ) {
      report.hint =
        "Tables missing. Redeploy with DATABASE_URL set at build time, or run: npx prisma db push";
    } else if (message.includes("connect") || message.includes("ECONNREFUSED")) {
      report.hint = "Cannot reach database. Check Neon project is active and URL is correct.";
    } else {
      report.hint = "See Vercel → Deployments → Functions logs for full error.";
    }

    return NextResponse.json(report, { status: 503 });
  }
}

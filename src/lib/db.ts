import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

/** Neon on Vercel often sets POSTGRES_PRISMA_URL instead of DATABASE_URL. */
export function getDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ??
    process.env.POSTGRES_PRISMA_URL ??
    process.env.POSTGRES_URL ??
    ""
  );
}

export function getDatabaseUrlSource(): string | null {
  if (process.env.DATABASE_URL) return "DATABASE_URL";
  if (process.env.POSTGRES_PRISMA_URL) return "POSTGRES_PRISMA_URL";
  if (process.env.POSTGRES_URL) return "POSTGRES_URL";
  return null;
}

export function isDatabaseConfigured(): boolean {
  const url = getDatabaseUrl();
  return (
    url.startsWith("postgresql://") || url.startsWith("postgres://")
  );
}

function createPrismaClient() {
  const url = getDatabaseUrl();
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(url
      ? { datasources: { db: { url } } }
      : {}),
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;

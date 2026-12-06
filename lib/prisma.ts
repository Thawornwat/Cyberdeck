import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Normalizes Supabase pooler URLs to Transaction Mode (port 6543 + pgbouncer=true)
 * for serverless runtimes so concurrent invocations do not exhaust Session Mode's 15-client cap.
 */

function getServerlessDatabaseUrl(): string | undefined {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) return undefined;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.endsWith(".pooler.supabase.com")) {
      if (parsed.port === "5432" || parsed.port === "") {
        parsed.port = "6543";
      }
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "3");
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const datasourceUrl = getServerlessDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

globalForPrisma.prisma = prisma;

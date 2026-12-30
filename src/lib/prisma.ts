import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// A schema change can leave an older client in the global development cache.
const cachedClient = globalForPrisma.prisma;
export const prisma =
  (cachedClient?.exclusiveTracker && cachedClient.exclusiveTrackerEntry && cachedClient.todo?.fields?.status
    ? cachedClient
    : undefined) ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (!prisma.exclusiveTracker || !prisma.exclusiveTrackerEntry) {
  throw new Error(
    "Prisma Client is out of date. Run `npx prisma generate` and restart the Next.js server.",
  );
}

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

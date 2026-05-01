import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __runclubPrisma__: PrismaClient | undefined;
}

export const prisma =
  globalThis.__runclubPrisma__ ??
  new PrismaClient({
    log: ["warn", "error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__runclubPrisma__ = prisma;
}

import { prisma } from "./client.js";

export async function ensureDatabaseConnection(): Promise<void> {
  await prisma.$connect();
}

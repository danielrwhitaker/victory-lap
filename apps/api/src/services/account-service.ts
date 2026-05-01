import { prisma } from "../db/client.js";

export class AccountService {
  async getUserProviderStatus(userId: string) {
    const accounts = await prisma.connectedAccount.findMany({
      where: { userId },
      orderBy: { provider: "asc" }
    });

    return accounts.map((account) => ({
      id: account.id,
      provider: account.provider,
      providerAthleteId: account.providerAthleteId,
      syncStatus: account.syncStatus,
      expiresAt: account.expiresAt?.toISOString() ?? null,
      lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null
    }));
  }
}

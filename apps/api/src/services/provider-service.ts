import type {
  ConnectedAccount,
  NormalizedActivity,
  ProviderConnectionStatus
} from "@victorylap/domain";
import {
  providerRegistry,
  type ProviderAdapterRegistry
} from "@victorylap/providers";

type ProviderServiceDependencies = {
  registry?: ProviderAdapterRegistry;
};

export class ProviderService {
  private readonly registry: ProviderAdapterRegistry;

  constructor(deps: ProviderServiceDependencies = {}) {
    this.registry = deps.registry ?? providerRegistry;
  }

  getProviderStatuses(): ProviderConnectionStatus[] {
    return this.registry.list().map((adapter) => ({
      provider: adapter.name,
      available: adapter.availability === "available",
      status: adapter.availability,
      notes: adapter.notes
    }));
  }

  async syncActivities(account: ConnectedAccount): Promise<NormalizedActivity[]> {
    const adapter = this.registry.get(account.provider);

    if (adapter.availability !== "available") {
      return [];
    }

    const activities = await adapter.fetchActivities({
      accessToken: account.accessToken,
      refreshToken: account.refreshToken
    });

    return activities.map((activity) => adapter.normalizeActivity(activity, account.userId));
  }
}

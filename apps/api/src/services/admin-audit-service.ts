import type {
  AdminAuditAccessMode,
  AdminAuditAction,
  AdminAuditEntry,
  AdminAuditOutcome,
  AdminAuditTargetType
} from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { realtimeService as sharedRealtimeService, RealtimeService } from "./realtime-service.js";

type LogAdminActionInput = {
  actorUserId?: string;
  actorLabel: string;
  accessMode: AdminAuditAccessMode;
  action: AdminAuditAction;
  outcome: AdminAuditOutcome;
  targetType: AdminAuditTargetType;
  targetId: string;
  targetLabel: string;
  details?: string;
};

type ListAdminAuditEntriesInput = {
  search?: string;
  action?: AdminAuditAction;
  targetType?: AdminAuditTargetType;
  accessMode?: AdminAuditAccessMode;
  limit?: number;
};

function mapAdminAuditEntry(entry: {
  id: string;
  actorUserId: string | null;
  actorLabel: string;
  accessMode: AdminAuditAccessMode;
  action: AdminAuditAction;
  outcome: AdminAuditOutcome;
  targetType: AdminAuditTargetType;
  targetId: string;
  targetLabel: string;
  details: string | null;
  createdAt: Date;
}): AdminAuditEntry {
  return {
    id: entry.id,
    actorUserId: entry.actorUserId ?? undefined,
    actorLabel: entry.actorLabel,
    accessMode: entry.accessMode,
    action: entry.action,
    outcome: entry.outcome,
    targetType: entry.targetType,
    targetId: entry.targetId,
    targetLabel: entry.targetLabel,
    details: entry.details ?? undefined,
    createdAt: entry.createdAt.toISOString()
  };
}

export class AdminAuditService {
  constructor(private readonly realtimeService: RealtimeService = sharedRealtimeService) {}

  async logAction(input: LogAdminActionInput): Promise<AdminAuditEntry> {
    const entry = await prisma.adminAuditLog.create({
      data: {
        actorUserId: input.actorUserId,
        actorLabel: input.actorLabel,
        accessMode: input.accessMode,
        action: input.action,
        outcome: input.outcome,
        targetType: input.targetType,
        targetId: input.targetId,
        targetLabel: input.targetLabel,
        details: input.details
      }
    });

    const mappedEntry = mapAdminAuditEntry(entry);
    this.realtimeService.upsertAdminAuditEntry(mappedEntry);

    return mappedEntry;
  }

  async listEntries(input: ListAdminAuditEntriesInput = {}): Promise<AdminAuditEntry[]> {
    const search = input.search?.trim();
    const entries = await prisma.adminAuditLog.findMany({
      where: {
        action: input.action,
        targetType: input.targetType,
        accessMode: input.accessMode,
        OR: search
          ? [
              {
                actorLabel: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                targetLabel: {
                  contains: search,
                  mode: "insensitive"
                }
              },
              {
                details: {
                  contains: search,
                  mode: "insensitive"
                }
              }
            ]
          : undefined
      },
      orderBy: {
        createdAt: "desc"
      },
      take: Math.min(Math.max(input.limit ?? 40, 1), 100)
    });

    return entries.map(mapAdminAuditEntry);
  }

  async exportEntriesCsv(input: ListAdminAuditEntriesInput = {}): Promise<string> {
    const entries = await this.listEntries({
      ...input,
      limit: Math.min(Math.max(input.limit ?? 100, 1), 100)
    });

    const header = [
      "createdAt",
      "actorLabel",
      "accessMode",
      "action",
      "outcome",
      "targetType",
      "targetId",
      "targetLabel",
      "details"
    ];
    const rows = entries.map((entry) => [
      entry.createdAt,
      entry.actorLabel,
      entry.accessMode,
      entry.action,
      entry.outcome,
      entry.targetType,
      entry.targetId,
      entry.targetLabel,
      entry.details ?? ""
    ]);

    return [header, ...rows]
      .map((row) => row.map((value) => this.escapeCsvValue(value)).join(","))
      .join("\n");
  }

  private escapeCsvValue(value: string): string {
    const escaped = value.replaceAll("\"", "\"\"");
    return `"${escaped}"`;
  }
}

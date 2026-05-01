import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { prisma } from "../db/client.js";
import { config } from "../config.js";
import { serviceUnavailableError } from "../lib/http-error.js";
import { parseStorageReference } from "./storage-service.js";

type StorageFileEntry = {
  name: string;
  id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type CleanupOptions = {
  bucket?: string;
  dryRun?: boolean;
  minAgeHours?: number;
};

export type UploadCleanupReport = {
  bucket: string;
  dryRun: boolean;
  minAgeHours: number;
  scannedCount: number;
  referencedCount: number;
  candidateCount: number;
  deletedCount: number;
  deletedPaths: string[];
};

function getEntryTimestamp(entry: StorageFileEntry): Date | null {
  const rawValue = entry.created_at ?? entry.updated_at;
  if (!rawValue) {
    return null;
  }

  const parsed = new Date(rawValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export class StorageMaintenanceService {
  private readonly client: SupabaseClient | null;

  constructor() {
    this.client =
      config.supabase.url && config.supabase.serviceRoleKey
        ? createClient(config.supabase.url, config.supabase.serviceRoleKey, {
            auth: {
              autoRefreshToken: false,
              persistSession: false
            }
          })
        : null;
  }

  async cleanupUnreferencedUploads(options: CleanupOptions = {}): Promise<UploadCleanupReport> {
    this.assertConfigured();

    const bucket = options.bucket ?? config.supabase.assignmentUploadsBucket;
    const minAgeHours = options.minAgeHours ?? config.supabase.unreferencedUploadCleanupMinAgeHours;
    const dryRun = options.dryRun ?? true;
    const cutoffTime = Date.now() - minAgeHours * 60 * 60 * 1000;

    const [assignmentUploads, chatAttachments] = await Promise.all([
      prisma.assignmentUpload.findMany({
        select: {
          fileUrl: true
        }
      }),
      prisma.chatMessageAttachment.findMany({
        select: {
          fileUrl: true
        }
      })
    ]);

    const referencedPaths = new Set(
      [...assignmentUploads, ...chatAttachments]
        .map((entry) => parseStorageReference(entry.fileUrl))
        .filter(
          (entry): entry is { bucket: string; objectPath: string } =>
            Boolean(entry && entry.bucket === bucket)
        )
        .map((entry) => entry.objectPath)
    );

    const allObjects = await this.listAllObjects(bucket);
    const candidates = allObjects.filter((entry) => {
      if (referencedPaths.has(entry.objectPath)) {
        return false;
      }

      const timestamp = getEntryTimestamp(entry);
      return Boolean(timestamp && timestamp.getTime() <= cutoffTime);
    });

    if (!dryRun) {
      for (let index = 0; index < candidates.length; index += 100) {
        const paths = candidates.slice(index, index + 100).map((entry) => entry.objectPath);
        const response = await this.client!.storage.from(bucket).remove(paths);

        if (response.error) {
          throw serviceUnavailableError(
            response.error.message ?? "Unable to remove unreferenced uploads from storage."
          );
        }
      }
    }

    return {
      bucket,
      dryRun,
      minAgeHours,
      scannedCount: allObjects.length,
      referencedCount: referencedPaths.size,
      candidateCount: candidates.length,
      deletedCount: dryRun ? 0 : candidates.length,
      deletedPaths: candidates.map((entry) => entry.objectPath)
    };
  }

  private async listAllObjects(
    bucket: string,
    prefix = ""
  ): Promise<Array<StorageFileEntry & { objectPath: string }>> {
    const entries = await this.listPrefix(bucket, prefix);
    const files: Array<StorageFileEntry & { objectPath: string }> = [];

    for (const entry of entries) {
      const objectPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id) {
        files.push({
          ...entry,
          objectPath
        });
        continue;
      }

      files.push(...(await this.listAllObjects(bucket, objectPath)));
    }

    return files;
  }

  private async listPrefix(bucket: string, prefix: string): Promise<StorageFileEntry[]> {
    const entries: StorageFileEntry[] = [];
    let offset = 0;

    while (true) {
      const response = await this.client!.storage.from(bucket).list(prefix, {
        limit: 1000,
        offset,
        sortBy: {
          column: "name",
          order: "asc"
        }
      });

      if (response.error) {
        throw serviceUnavailableError(
          response.error.message ?? `Unable to list storage objects for prefix ${prefix || "/"}.`
        );
      }

      const page = (response.data ?? []) as StorageFileEntry[];
      entries.push(...page);

      if (page.length < 1000) {
        break;
      }

      offset += page.length;
    }

    return entries;
  }

  private assertConfigured(): void {
    if (!this.client || !config.supabase.assignmentUploadsBucket) {
      throw serviceUnavailableError(
        "Supabase Storage cleanup is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_ASSIGNMENT_UPLOADS_BUCKET first."
      );
    }
  }
}

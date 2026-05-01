import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../db/client.js";
import { config } from "../config.js";
import { StorageMaintenanceService } from "./storage-maintenance-service.js";

function createStorageMaintenanceHarness() {
  const originalSupabaseConfig = {
    url: config.supabase.url,
    serviceRoleKey: config.supabase.serviceRoleKey,
    assignmentUploadsBucket: config.supabase.assignmentUploadsBucket,
    unreferencedUploadCleanupMinAgeHours: config.supabase.unreferencedUploadCleanupMinAgeHours
  };

  config.supabase.url = "https://example.supabase.co";
  config.supabase.serviceRoleKey = "service-role-key";
  config.supabase.assignmentUploadsBucket = "assignment-uploads";
  config.supabase.unreferencedUploadCleanupMinAgeHours = 24;

  const service = new StorageMaintenanceService();
  const removeCalls: Array<{ bucket: string; paths: string[] }> = [];
  const oldTimestamp = new Date("2026-04-09T12:00:00.000Z").toISOString();
  const recentTimestamp = new Date("2026-04-12T10:00:00.000Z").toISOString();

  const listings: Record<string, any[]> = {
    "": [
      { name: "user-1", id: null },
      { name: "user-2", id: null }
    ],
    "user-1": [
      { name: "assignment-1", id: null },
      { name: "chat", id: null }
    ],
    "user-1/assignment-1": [
      { name: "workout.pdf", id: "file-1", created_at: oldTimestamp },
      { name: "stale.pdf", id: "file-2", created_at: oldTimestamp }
    ],
    "user-1/chat": [{ name: "conversation-1", id: null }],
    "user-1/chat/conversation-1": [
      { name: "clip.mp4", id: "file-3", created_at: oldTimestamp }
    ],
    "user-2": [{ name: "assignment-2", id: null }],
    "user-2/assignment-2": [
      { name: "fresh.png", id: "file-4", created_at: recentTimestamp }
    ]
  };

  (service as any).client = {
    storage: {
      from(bucket: string) {
        return {
          list: async (prefix: string) => ({
            data: listings[prefix] ?? [],
            error: null
          }),
          remove: async (paths: string[]) => {
            removeCalls.push({ bucket, paths });
            return {
              data: [],
              error: null
            };
          }
        };
      }
    }
  };

  return {
    service,
    removeCalls,
    restore: () => {
      config.supabase.url = originalSupabaseConfig.url;
      config.supabase.serviceRoleKey = originalSupabaseConfig.serviceRoleKey;
      config.supabase.assignmentUploadsBucket = originalSupabaseConfig.assignmentUploadsBucket;
      config.supabase.unreferencedUploadCleanupMinAgeHours =
        originalSupabaseConfig.unreferencedUploadCleanupMinAgeHours;
    }
  };
}

test("cleanupUnreferencedUploads removes only old unreferenced bucket objects", async () => {
  const { service, removeCalls, restore } = createStorageMaintenanceHarness();
  const originalAssignmentUploadFindMany = prisma.assignmentUpload.findMany;
  const originalChatAttachmentFindMany = prisma.chatMessageAttachment.findMany;
  const originalDateNow = Date.now;

  Date.now = () => new Date("2026-04-12T12:00:00.000Z").getTime();
  (prisma.assignmentUpload as any).findMany = async () => [
    {
      fileUrl: "supabase://assignment-uploads/user-1/assignment-1/workout.pdf"
    }
  ];
  (prisma.chatMessageAttachment as any).findMany = async () => [
    {
      fileUrl: "supabase://assignment-uploads/user-1/chat/conversation-1/clip.mp4"
    }
  ];

  try {
    const report = await service.cleanupUnreferencedUploads({
      dryRun: false
    });

    assert.equal(report.scannedCount, 4);
    assert.equal(report.referencedCount, 2);
    assert.equal(report.candidateCount, 1);
    assert.equal(report.deletedCount, 1);
    assert.deepEqual(report.deletedPaths, ["user-1/assignment-1/stale.pdf"]);
    assert.deepEqual(removeCalls, [
      {
        bucket: "assignment-uploads",
        paths: ["user-1/assignment-1/stale.pdf"]
      }
    ]);
  } finally {
    Date.now = originalDateNow;
    (prisma.assignmentUpload as any).findMany = originalAssignmentUploadFindMany;
    (prisma.chatMessageAttachment as any).findMany = originalChatAttachmentFindMany;
    restore();
  }
});

test("cleanupUnreferencedUploads supports dry-run mode without deleting objects", async () => {
  const { service, removeCalls, restore } = createStorageMaintenanceHarness();
  const originalAssignmentUploadFindMany = prisma.assignmentUpload.findMany;
  const originalChatAttachmentFindMany = prisma.chatMessageAttachment.findMany;
  const originalDateNow = Date.now;

  Date.now = () => new Date("2026-04-12T12:00:00.000Z").getTime();
  (prisma.assignmentUpload as any).findMany = async () => [];
  (prisma.chatMessageAttachment as any).findMany = async () => [];

  try {
    const report = await service.cleanupUnreferencedUploads({
      dryRun: true,
      minAgeHours: 1
    });

    assert.equal(report.candidateCount, 4);
    assert.equal(report.deletedCount, 0);
    assert.deepEqual(removeCalls, []);
  } finally {
    Date.now = originalDateNow;
    (prisma.assignmentUpload as any).findMany = originalAssignmentUploadFindMany;
    (prisma.chatMessageAttachment as any).findMany = originalChatAttachmentFindMany;
    restore();
  }
});

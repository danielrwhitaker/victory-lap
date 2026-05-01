import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../config.js";
import { HttpError } from "../lib/http-error.js";
import { StorageService } from "./storage-service.js";

type SupabaseStorageStub = {
  uploadCalls: Array<{ bucket: string; objectPath: string; options: { upsert: boolean } }>;
  signedUrlCalls: Array<{ bucket: string; objectPath: string; expiresIn: number; options?: Record<string, unknown> }>;
  failSignedUrl?: boolean;
};

function createStorageServiceTestHarness(): {
  service: StorageService;
  stub: SupabaseStorageStub;
  restore: () => void;
} {
  const originalSupabaseConfig = {
    url: config.supabase.url,
    serviceRoleKey: config.supabase.serviceRoleKey,
    assignmentUploadsBucket: config.supabase.assignmentUploadsBucket,
    signedDownloadExpiresInSeconds: config.supabase.signedDownloadExpiresInSeconds
  };

  config.supabase.url = "https://example.supabase.co";
  config.supabase.serviceRoleKey = "service-role-key";
  config.supabase.assignmentUploadsBucket = "assignment-uploads";
  config.supabase.signedDownloadExpiresInSeconds = 900;

  const service = new StorageService();
  const stub: SupabaseStorageStub = {
    uploadCalls: [],
    signedUrlCalls: []
  };

  (service as any).client = {
    storage: {
      from(bucket: string) {
        return {
          createSignedUploadUrl: async (objectPath: string, options: { upsert: boolean }) => {
            stub.uploadCalls.push({ bucket, objectPath, options });
            return {
              data: {
                token: "upload-token",
                signedUrl: `https://storage.example/upload/${bucket}/${objectPath}`
              },
              error: null
            };
          },
          createSignedUrl: async (
            objectPath: string,
            expiresIn: number,
            options?: Record<string, unknown>
          ) => {
            stub.signedUrlCalls.push({ bucket, objectPath, expiresIn, options });
            if (stub.failSignedUrl) {
              return {
                data: null,
                error: {
                  message: "missing-object"
                }
              };
            }

            return {
              data: {
                signedUrl: `https://storage.example/download/${bucket}/${objectPath}`
              },
              error: null
            };
          }
        };
      }
    }
  };

  return {
    service,
    stub,
    restore: () => {
      config.supabase.url = originalSupabaseConfig.url;
      config.supabase.serviceRoleKey = originalSupabaseConfig.serviceRoleKey;
      config.supabase.assignmentUploadsBucket = originalSupabaseConfig.assignmentUploadsBucket;
      config.supabase.signedDownloadExpiresInSeconds =
        originalSupabaseConfig.signedDownloadExpiresInSeconds;
    }
  };
}

test("prepareAssignmentUpload creates a signed upload target with a sanitized storage path", async () => {
  const { service, stub, restore } = createStorageServiceTestHarness();

  try {
    const preparedUpload = await service.prepareAssignmentUpload({
      userId: "user-1",
      assignmentId: "assignment-1",
      fileName: "race photo.png",
      kind: "image",
      mimeType: "image/png",
      sizeBytes: 1024
    });

    assert.equal(stub.uploadCalls.length, 1);
    assert.equal(stub.uploadCalls[0]?.bucket, "assignment-uploads");
    assert.equal(stub.uploadCalls[0]?.options.upsert, false);
    assert.match(stub.uploadCalls[0]?.objectPath ?? "", /^user-1\/assignment-1\/.+-race-photo\.png$/);
    assert.equal(preparedUpload.bucket, "assignment-uploads");
    assert.equal(preparedUpload.fileName, "race photo.png");
    assert.equal(preparedUpload.kind, "image");
    assert.equal(preparedUpload.mimeType, "image/png");
    assert.equal(preparedUpload.sizeBytes, 1024);
    assert.equal(preparedUpload.token, "upload-token");
    assert.match(preparedUpload.signedUploadUrl, /^https:\/\/storage\.example\/upload\//);
  } finally {
    restore();
  }
});

test("validatePreparedUploadReference rejects assignment uploads outside the athlete assignment path", async () => {
  const { service, restore } = createStorageServiceTestHarness();

  try {
    await assert.rejects(
      () =>
        service.validatePreparedUploadReference("user-1", "assignment-1", {
          storageBucket: "assignment-uploads",
          storageObjectPath: "user-2/assignment-1/file.png",
          kind: "image",
          mimeType: "image/png",
          sizeBytes: 1024
        }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.statusCode, 400);
        assert.equal(error.message, "Upload path does not belong to this athlete assignment.");
        return true;
      }
    );
  } finally {
    restore();
  }
});

test("validatePreparedChatUploadReference verifies uploaded chat attachments and returns a storage reference", async () => {
  const { service, stub, restore } = createStorageServiceTestHarness();

  try {
    const reference = await service.validatePreparedChatUploadReference("user-1", "conversation-1", {
      storageBucket: "assignment-uploads",
      storageObjectPath: "user-1/chat/conversation-1/clip.mp4",
      kind: "video",
      mimeType: "video/mp4",
      sizeBytes: 4096
    });

    assert.equal(reference, "supabase://assignment-uploads/user-1/chat/conversation-1/clip.mp4");
    assert.equal(stub.signedUrlCalls.length, 1);
    assert.deepEqual(stub.signedUrlCalls[0], {
      bucket: "assignment-uploads",
      objectPath: "user-1/chat/conversation-1/clip.mp4",
      expiresIn: 60,
      options: undefined
    });
  } finally {
    restore();
  }
});

test("validatePreparedChatUploadReference rejects missing uploaded files", async () => {
  const { service, stub, restore } = createStorageServiceTestHarness();
  stub.failSignedUrl = true;

  try {
    await assert.rejects(
      () =>
        service.validatePreparedChatUploadReference("user-1", "conversation-1", {
          storageBucket: "assignment-uploads",
          storageObjectPath: "user-1/chat/conversation-1/missing.mp4",
          kind: "video",
          mimeType: "video/mp4",
          sizeBytes: 4096
        }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError);
        assert.equal(error.statusCode, 400);
        assert.equal(error.message, "Uploaded file could not be verified in storage.");
        return true;
      }
    );
  } finally {
    restore();
  }
});

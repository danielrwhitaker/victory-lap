import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { PreparedAssignmentUpload, PreparedChatAttachment, UploadKind } from "@victorylap/domain";
import { config } from "../config.js";
import { badRequestError, serviceUnavailableError } from "../lib/http-error.js";

const MIME_VALIDATORS: Record<UploadKind, (mimeType: string | undefined) => boolean> = {
  video: (mimeType) => Boolean(mimeType?.startsWith("video/")),
  image: (mimeType) => Boolean(mimeType?.startsWith("image/")),
  document: (mimeType) =>
    Boolean(
      mimeType?.startsWith("application/") ||
      mimeType?.startsWith("text/") ||
      mimeType === "application/pdf"
    ),
  gps: (mimeType) =>
    Boolean(
      mimeType === "application/gpx+xml" ||
      mimeType === "application/xml" ||
      mimeType === "text/xml" ||
      mimeType === "text/plain"
    ),
  spreadsheet: (mimeType) =>
    Boolean(
      mimeType === "text/csv" ||
      mimeType?.includes("spreadsheet") ||
      mimeType?.includes("excel") ||
      mimeType === "application/vnd.ms-excel"
    )
};

const MAX_UPLOAD_BYTES: Record<UploadKind, number> = {
  video: 150 * 1024 * 1024,
  image: 20 * 1024 * 1024,
  document: 25 * 1024 * 1024,
  gps: 10 * 1024 * 1024,
  spreadsheet: 10 * 1024 * 1024
};

type PrepareAssignmentUploadInput = {
  userId: string;
  assignmentId: string;
  fileName: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
};

type PrepareChatAttachmentInput = {
  userId: string;
  conversationId: string;
  fileName: string;
  kind: UploadKind;
  mimeType?: string;
  sizeBytes?: number;
};

function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildStorageReference(bucket: string, objectPath: string): string {
  return `supabase://${bucket}/${objectPath}`;
}

export function parseStorageReference(reference: string): { bucket: string; objectPath: string } | null {
  if (!reference.startsWith("supabase://")) {
    return null;
  }

  const withoutScheme = reference.replace("supabase://", "");
  const firstSlashIndex = withoutScheme.indexOf("/");

  if (firstSlashIndex <= 0) {
    return null;
  }

  return {
    bucket: withoutScheme.slice(0, firstSlashIndex),
    objectPath: withoutScheme.slice(firstSlashIndex + 1)
  };
}

export class StorageService {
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

  isConfigured(): boolean {
    return Boolean(
      this.client &&
      config.supabase.assignmentUploadsBucket &&
      config.supabase.signedDownloadExpiresInSeconds > 0
    );
  }

  async prepareAssignmentUpload(input: PrepareAssignmentUploadInput): Promise<PreparedAssignmentUpload> {
    this.assertConfigured();
    this.assertUploadConstraints(input.kind, input.mimeType, input.sizeBytes);

    const safeFileName = sanitizeFileName(input.fileName);
    if (!safeFileName) {
      throw badRequestError("Upload file name must contain at least one valid character.");
    }

    const objectPath = `${input.userId}/${input.assignmentId}/${randomUUID()}-${safeFileName}`;
    const bucket = config.supabase.assignmentUploadsBucket;
    const response = await this.client!.storage.from(bucket).createSignedUploadUrl(objectPath, {
      upsert: false
    });

    if (response.error || !response.data) {
      throw serviceUnavailableError(response.error?.message ?? "Unable to prepare the upload target.");
    }

    return {
      bucket,
      objectPath,
      token: response.data.token,
      signedUploadUrl: response.data.signedUrl,
      fileName: input.fileName,
      kind: input.kind,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes
    };
  }

  async prepareChatAttachment(input: PrepareChatAttachmentInput): Promise<PreparedChatAttachment> {
    this.assertConfigured();
    this.assertUploadConstraints(input.kind, input.mimeType, input.sizeBytes);

    const safeFileName = sanitizeFileName(input.fileName);
    if (!safeFileName) {
      throw badRequestError("Upload file name must contain at least one valid character.");
    }

    const objectPath = `${input.userId}/chat/${input.conversationId}/${randomUUID()}-${safeFileName}`;
    const bucket = config.supabase.assignmentUploadsBucket;
    const response = await this.client!.storage.from(bucket).createSignedUploadUrl(objectPath, {
      upsert: false
    });

    if (response.error || !response.data) {
      throw serviceUnavailableError(response.error?.message ?? "Unable to prepare the upload target.");
    }

    return {
      bucket,
      objectPath,
      token: response.data.token,
      signedUploadUrl: response.data.signedUrl,
      fileName: input.fileName,
      kind: input.kind,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes
    };
  }

  async createSignedDownloadUrl(reference: string, fileName: string): Promise<string> {
    const parsed = parseStorageReference(reference);

    if (!parsed) {
      return reference;
    }

    this.assertConfigured();
    const response = await this.client!.storage
      .from(parsed.bucket)
      .createSignedUrl(parsed.objectPath, config.supabase.signedDownloadExpiresInSeconds, {
        download: fileName
      });

    if (response.error || !response.data) {
      throw serviceUnavailableError(response.error?.message ?? "Unable to create a signed download URL.");
    }

    return response.data.signedUrl;
  }

  async validatePreparedUploadReference(
    userId: string,
    assignmentId: string,
    input: {
      storageBucket: string;
      storageObjectPath: string;
      kind: UploadKind;
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<string> {
    this.assertConfigured();
    this.assertUploadConstraints(input.kind, input.mimeType, input.sizeBytes);

    if (input.storageBucket !== config.supabase.assignmentUploadsBucket) {
      throw badRequestError("Upload bucket is not allowed for assignment submissions.");
    }

    const expectedPrefix = `${userId}/${assignmentId}/`;
    if (!input.storageObjectPath.startsWith(expectedPrefix)) {
      throw badRequestError("Upload path does not belong to this athlete assignment.");
    }

    const signedUrlResult = await this.client!.storage
      .from(input.storageBucket)
      .createSignedUrl(input.storageObjectPath, 60);

    if (signedUrlResult.error) {
      throw badRequestError("Uploaded file could not be verified in storage.");
    }

    return buildStorageReference(input.storageBucket, input.storageObjectPath);
  }

  async validatePreparedChatUploadReference(
    userId: string,
    conversationId: string,
    input: {
      storageBucket: string;
      storageObjectPath: string;
      kind: UploadKind;
      mimeType?: string;
      sizeBytes?: number;
    }
  ): Promise<string> {
    this.assertConfigured();
    this.assertUploadConstraints(input.kind, input.mimeType, input.sizeBytes);

    if (input.storageBucket !== config.supabase.assignmentUploadsBucket) {
      throw badRequestError("Upload bucket is not allowed for chat attachments.");
    }

    const expectedPrefix = `${userId}/chat/${conversationId}/`;
    if (!input.storageObjectPath.startsWith(expectedPrefix)) {
      throw badRequestError("Upload path does not belong to this conversation.");
    }

    const signedUrlResult = await this.client!.storage
      .from(input.storageBucket)
      .createSignedUrl(input.storageObjectPath, 60);

    if (signedUrlResult.error) {
      throw badRequestError("Uploaded file could not be verified in storage.");
    }

    return buildStorageReference(input.storageBucket, input.storageObjectPath);
  }

  private assertConfigured(): void {
    if (!this.client) {
      throw serviceUnavailableError("Supabase Storage is not configured. Set SUPABASE_SERVICE_ROLE_KEY first.");
    }
  }

  private assertUploadConstraints(kind: UploadKind, mimeType?: string, sizeBytes?: number): void {
    if (typeof sizeBytes === "number" && sizeBytes > MAX_UPLOAD_BYTES[kind]) {
      throw badRequestError(
        `Upload exceeds the ${Math.round(MAX_UPLOAD_BYTES[kind] / (1024 * 1024))}MB limit for ${kind}.`
      );
    }

    if (mimeType && !MIME_VALIDATORS[kind](mimeType)) {
      throw badRequestError(`Upload MIME type ${mimeType} is not allowed for ${kind}.`);
    }
  }
}

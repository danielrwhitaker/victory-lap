CREATE TABLE IF NOT EXISTS "ChatMessageAttachment" (
  "id" TEXT NOT NULL,
  "messageId" TEXT NOT NULL,
  "uploaderId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "mimeType" TEXT,
  "sizeBytes" INTEGER,
  "kind" "UploadKind" NOT NULL,
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ChatMessageAttachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ChatMessageAttachment_messageId_uploadedAt_idx"
ON "ChatMessageAttachment"("messageId", "uploadedAt");

CREATE INDEX IF NOT EXISTS "ChatMessageAttachment_uploaderId_uploadedAt_idx"
ON "ChatMessageAttachment"("uploaderId", "uploadedAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ChatMessageAttachment_messageId_fkey'
  ) THEN
    ALTER TABLE "ChatMessageAttachment"
    ADD CONSTRAINT "ChatMessageAttachment_messageId_fkey"
    FOREIGN KEY ("messageId") REFERENCES "ChatMessage"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ChatMessageAttachment_uploaderId_fkey'
  ) THEN
    ALTER TABLE "ChatMessageAttachment"
    ADD CONSTRAINT "ChatMessageAttachment_uploaderId_fkey"
    FOREIGN KEY ("uploaderId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

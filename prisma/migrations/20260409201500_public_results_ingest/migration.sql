ALTER TABLE "ProgramMemberMark"
ADD COLUMN "sourceType" TEXT NOT NULL DEFAULT 'external_import',
ADD COLUMN "sourceLabel" TEXT,
ADD COLUMN "sourceUrl" TEXT,
ADD COLUMN "importedAt" TIMESTAMP(3);

DROP INDEX "ProgramMemberMark_memberProfileId_eventName_key";

CREATE UNIQUE INDEX "ProgramMemberMark_memberProfileId_eventName_sourceType_key"
ON "ProgramMemberMark"("memberProfileId", "eventName", "sourceType");

CREATE INDEX "ProgramMemberMark_memberProfileId_sourceType_idx"
ON "ProgramMemberMark"("memberProfileId", "sourceType");

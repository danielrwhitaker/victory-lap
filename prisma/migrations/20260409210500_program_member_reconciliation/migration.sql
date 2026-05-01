ALTER TABLE "ProgramMemberProfile"
ADD COLUMN "nameAliases" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "ProgramMemberProfile"
SET "nameAliases" = ARRAY["displayName"];

ALTER TABLE "ProgramMemberProfile"
ALTER COLUMN "nameAliases" SET NOT NULL;

CREATE TABLE "ProgramMemberExternalIdentity" (
  "id" TEXT NOT NULL,
  "memberProfileId" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL,
  "sourceId" TEXT,
  "sourceUrl" TEXT,
  "sourceLabel" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ProgramMemberExternalIdentity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProgramMemberExternalIdentity_sourceType_sourceId_key"
ON "ProgramMemberExternalIdentity"("sourceType", "sourceId");

CREATE UNIQUE INDEX "ProgramMemberExternalIdentity_sourceType_sourceUrl_key"
ON "ProgramMemberExternalIdentity"("sourceType", "sourceUrl");

CREATE INDEX "ProgramMemberExternalIdentity_memberProfileId_sourceType_idx"
ON "ProgramMemberExternalIdentity"("memberProfileId", "sourceType");

ALTER TABLE "ProgramMemberExternalIdentity"
ADD CONSTRAINT "ProgramMemberExternalIdentity_memberProfileId_fkey"
FOREIGN KEY ("memberProfileId") REFERENCES "ProgramMemberProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

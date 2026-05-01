ALTER TABLE "ClubMembership"
ADD COLUMN "coachNotes" TEXT,
ADD COLUMN "coachNotesUpdatedAt" TIMESTAMP(3),
ADD COLUMN "coachNotesUpdatedByUserId" TEXT;

CREATE INDEX "ClubMembership_coachNotesUpdatedByUserId_idx" ON "ClubMembership"("coachNotesUpdatedByUserId");

ALTER TABLE "ClubMembership"
ADD CONSTRAINT "ClubMembership_coachNotesUpdatedByUserId_fkey"
FOREIGN KEY ("coachNotesUpdatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

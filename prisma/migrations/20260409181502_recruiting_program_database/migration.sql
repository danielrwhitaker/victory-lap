-- AlterEnum
ALTER TYPE "ReportTargetType" ADD VALUE 'program_review';

-- AlterTable
ALTER TABLE "CollegeProgram" ADD COLUMN     "admissionsContactEmail" TEXT,
ADD COLUMN     "coachContactEmail" TEXT,
ADD COLUMN     "coachContactName" TEXT,
ADD COLUMN     "website" TEXT;

-- CreateTable
CREATE TABLE "ProgramReview" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "authorUserId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgramMemberProfile" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "classYear" TEXT,
    "hometown" TEXT,
    "eventFocus" TEXT NOT NULL,
    "objectiveSummary" TEXT NOT NULL,
    "isCurrentMember" BOOLEAN NOT NULL DEFAULT true,
    "claimedByUserId" TEXT,
    "favoriteMovie" TEXT,
    "favoriteAthlete" TEXT,
    "personalNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramMemberProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgramMemberMark" (
    "id" TEXT NOT NULL,
    "memberProfileId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "mark" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramMemberMark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProgramReview_programId_createdAt_idx" ON "ProgramReview"("programId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProgramReview_programId_authorUserId_key" ON "ProgramReview"("programId", "authorUserId");

-- CreateIndex
CREATE INDEX "ProgramMemberProfile_programId_isCurrentMember_idx" ON "ProgramMemberProfile"("programId", "isCurrentMember");

-- CreateIndex
CREATE INDEX "ProgramMemberProfile_claimedByUserId_idx" ON "ProgramMemberProfile"("claimedByUserId");

-- CreateIndex
CREATE INDEX "ProgramMemberMark_memberProfileId_eventName_idx" ON "ProgramMemberMark"("memberProfileId", "eventName");

-- CreateIndex
CREATE UNIQUE INDEX "ProgramMemberMark_memberProfileId_eventName_key" ON "ProgramMemberMark"("memberProfileId", "eventName");

-- AddForeignKey
ALTER TABLE "ProgramReview" ADD CONSTRAINT "ProgramReview_programId_fkey" FOREIGN KEY ("programId") REFERENCES "CollegeProgram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramReview" ADD CONSTRAINT "ProgramReview_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramMemberProfile" ADD CONSTRAINT "ProgramMemberProfile_programId_fkey" FOREIGN KEY ("programId") REFERENCES "CollegeProgram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramMemberProfile" ADD CONSTRAINT "ProgramMemberProfile_claimedByUserId_fkey" FOREIGN KEY ("claimedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramMemberMark" ADD CONSTRAINT "ProgramMemberMark_memberProfileId_fkey" FOREIGN KEY ("memberProfileId") REFERENCES "ProgramMemberProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

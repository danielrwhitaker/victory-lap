-- CreateEnum
CREATE TYPE "StressLevel" AS ENUM ('low', 'moderate', 'high');

-- CreateEnum
CREATE TYPE "InjuryStatus" AS ENUM ('healthy', 'monitoring', 'rehab');

-- CreateEnum
CREATE TYPE "AssignmentType" AS ENUM ('easy_run', 'tempo', 'track_session', 'long_run', 'strength', 'race_prep', 'recovery');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('assigned', 'in_progress', 'submitted', 'reviewed');

-- CreateEnum
CREATE TYPE "UploadKind" AS ENUM ('video', 'image', 'document', 'gps', 'spreadsheet');

-- CreateEnum
CREATE TYPE "UploadStatus" AS ENUM ('uploaded', 'processing', 'reviewed');

-- CreateEnum
CREATE TYPE "SocialVisibility" AS ENUM ('team', 'public', 'coaches');

-- CreateEnum
CREATE TYPE "RecruitingDivision" AS ENUM ('ncaa_d1', 'ncaa_d2', 'ncaa_d3', 'naia', 'njcaa');

-- CreateEnum
CREATE TYPE "RecruitingCategory" AS ENUM ('target', 'development', 'walk_on');

-- CreateTable
CREATE TABLE "AthleteVitals" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "restingHeartRate" INTEGER,
    "maxHeartRate" INTEGER,
    "sleepHours" DOUBLE PRECISION,
    "hydrationLiters" DOUBLE PRECISION,
    "sorenessLevel" INTEGER NOT NULL DEFAULT 3,
    "stressLevel" "StressLevel" NOT NULL DEFAULT 'moderate',
    "injuryStatus" "InjuryStatus" NOT NULL DEFAULT 'healthy',
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AthleteVitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAssignment" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "type" "AssignmentType" NOT NULL,
    "coachName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentSubmission" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "athleteId" TEXT NOT NULL,
    "notes" TEXT,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'assigned',
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssignmentSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentUpload" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "athleteId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "kind" "UploadKind" NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'uploaded',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssignmentUpload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "clubId" TEXT,
    "content" TEXT NOT NULL,
    "highlightedResult" TEXT,
    "tags" TEXT[],
    "visibility" "SocialVisibility" NOT NULL DEFAULT 'team',
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "commentCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CollegeProgram" (
    "id" TEXT NOT NULL,
    "schoolName" TEXT NOT NULL,
    "division" "RecruitingDivision" NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "conference" TEXT NOT NULL,
    "crossCountryFocus" TEXT NOT NULL,
    "cultureNote" TEXT NOT NULL,
    "rosterSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CollegeProgram_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitingStandard" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "mark" TEXT NOT NULL,
    "category" "RecruitingCategory" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitingStandard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitingBookmark" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitingBookmark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AthleteVitals_userId_key" ON "AthleteVitals"("userId");

-- CreateIndex
CREATE INDEX "CoachAssignment_clubId_dueAt_idx" ON "CoachAssignment"("clubId", "dueAt");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_athleteId_status_idx" ON "AssignmentSubmission"("athleteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AssignmentSubmission_assignmentId_athleteId_key" ON "AssignmentSubmission"("assignmentId", "athleteId");

-- CreateIndex
CREATE INDEX "AssignmentUpload_athleteId_uploadedAt_idx" ON "AssignmentUpload"("athleteId", "uploadedAt");

-- CreateIndex
CREATE INDEX "SocialPost_clubId_createdAt_idx" ON "SocialPost"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "SocialPost_authorId_createdAt_idx" ON "SocialPost"("authorId", "createdAt");

-- CreateIndex
CREATE INDEX "RecruitingStandard_programId_eventName_idx" ON "RecruitingStandard"("programId", "eventName");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitingBookmark_userId_programId_key" ON "RecruitingBookmark"("userId", "programId");

-- AddForeignKey
ALTER TABLE "AthleteVitals" ADD CONSTRAINT "AthleteVitals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssignment" ADD CONSTRAINT "CoachAssignment_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CoachAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmission" ADD CONSTRAINT "AssignmentSubmission_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentUpload" ADD CONSTRAINT "AssignmentUpload_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentUpload" ADD CONSTRAINT "AssignmentUpload_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitingStandard" ADD CONSTRAINT "RecruitingStandard_programId_fkey" FOREIGN KEY ("programId") REFERENCES "CollegeProgram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitingBookmark" ADD CONSTRAINT "RecruitingBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitingBookmark" ADD CONSTRAINT "RecruitingBookmark_programId_fkey" FOREIGN KEY ("programId") REFERENCES "CollegeProgram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AssignmentKind') THEN
    CREATE TYPE "AssignmentKind" AS ENUM ('training', 'upload');
  END IF;
END
$$;

ALTER TABLE "CoachAssignment"
ADD COLUMN IF NOT EXISTS "kind" "AssignmentKind" NOT NULL DEFAULT 'upload',
ADD COLUMN IF NOT EXISTS "externalUrl" TEXT;

CREATE TABLE IF NOT EXISTS "AssignmentSubmissionActivity" (
  "id" TEXT NOT NULL,
  "submissionId" TEXT NOT NULL,
  "activityId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AssignmentSubmissionActivity_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AssignmentSubmissionActivity_submissionId_activityId_key"
ON "AssignmentSubmissionActivity"("submissionId", "activityId");

CREATE INDEX IF NOT EXISTS "AssignmentSubmissionActivity_activityId_idx"
ON "AssignmentSubmissionActivity"("activityId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'AssignmentSubmissionActivity_submissionId_fkey'
  ) THEN
    ALTER TABLE "AssignmentSubmissionActivity"
    ADD CONSTRAINT "AssignmentSubmissionActivity_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'AssignmentSubmissionActivity_activityId_fkey'
  ) THEN
    ALTER TABLE "AssignmentSubmissionActivity"
    ADD CONSTRAINT "AssignmentSubmissionActivity_activityId_fkey"
    FOREIGN KEY ("activityId") REFERENCES "Activity"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;

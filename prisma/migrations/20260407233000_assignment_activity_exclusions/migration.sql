-- CreateTable
CREATE TABLE "AssignmentSubmissionActivityExclusion" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AssignmentSubmissionActivityExclusion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AssignmentSubmissionActivityExclusion_submissionId_activityI_key" ON "AssignmentSubmissionActivityExclusion"("submissionId", "activityId");

-- CreateIndex
CREATE INDEX "AssignmentSubmissionActivityExclusion_activityId_idx" ON "AssignmentSubmissionActivityExclusion"("activityId");

-- AddForeignKey
ALTER TABLE "AssignmentSubmissionActivityExclusion" ADD CONSTRAINT "AssignmentSubmissionActivityExclusion_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "AssignmentSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentSubmissionActivityExclusion" ADD CONSTRAINT "AssignmentSubmissionActivityExclusion_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "Activity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

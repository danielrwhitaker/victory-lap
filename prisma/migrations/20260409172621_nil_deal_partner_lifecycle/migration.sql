-- CreateEnum
CREATE TYPE "NilComplianceStatus" AS ENUM ('pending', 'missing_disclosure', 'flagged', 'approved');

-- CreateEnum
CREATE TYPE "NilPaymentStatus" AS ENUM ('not_applicable', 'pending', 'scheduled', 'paid', 'disputed');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'accepted';
ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'delivering';
ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'proof_submitted';
ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'completed';
ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'paid';
ALTER TYPE "BrandDealApplicationStatus" ADD VALUE 'withdrawn';

-- AlterEnum
ALTER TYPE "BrandDealOpportunityStatus" ADD VALUE 'paused';

-- AlterTable
ALTER TABLE "BrandDealApplication" ADD COLUMN     "acceptedAt" TIMESTAMP(3),
ADD COLUMN     "athleteAcceptedTermsVersion" TEXT,
ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "complianceStatus" "NilComplianceStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "declinedAt" TIMESTAMP(3),
ADD COLUMN     "deliverableProofFileName" TEXT,
ADD COLUMN     "deliverableProofMimeType" TEXT,
ADD COLUMN     "deliverableProofNote" TEXT,
ADD COLUMN     "deliverableProofSizeBytes" INTEGER,
ADD COLUMN     "deliverableProofUrl" TEXT,
ADD COLUMN     "offerTermsVersion" TEXT,
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "paymentStatus" "NilPaymentStatus" NOT NULL DEFAULT 'not_applicable',
ADD COLUMN     "statusNotes" TEXT;

-- AlterTable
ALTER TABLE "BrandDealOpportunity" ADD COLUMN     "acceptedRoles" TEXT[],
ADD COLUMN     "complianceNotes" TEXT,
ADD COLUMN     "complianceStatus" "NilComplianceStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "disclosureRequired" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "flagReason" TEXT,
ADD COLUMN     "flagged" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "termsVersion" TEXT;

-- AlterTable
ALTER TABLE "ChatMessageAttachment" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- RenameIndex
ALTER INDEX "AssignmentSubmissionActivityExclusion_submissionId_activityI_ke" RENAME TO "AssignmentSubmissionActivityExclusion_submissionId_activity_key";

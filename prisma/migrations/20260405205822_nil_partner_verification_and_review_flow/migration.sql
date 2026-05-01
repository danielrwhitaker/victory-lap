-- AlterTable
ALTER TABLE "BrandDealOpportunity" ADD COLUMN     "createdById" TEXT;

-- CreateTable
CREATE TABLE "NilPartnerVerification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "website" TEXT,
    "status" "VerificationStatus" NOT NULL DEFAULT 'pending',
    "verifiedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NilPartnerVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NilPartnerVerification_userId_key" ON "NilPartnerVerification"("userId");

-- CreateIndex
CREATE INDEX "BrandDealOpportunity_createdById_status_idx" ON "BrandDealOpportunity"("createdById", "status");

-- AddForeignKey
ALTER TABLE "NilPartnerVerification" ADD CONSTRAINT "NilPartnerVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandDealOpportunity" ADD CONSTRAINT "BrandDealOpportunity_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

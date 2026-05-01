-- CreateEnum
CREATE TYPE "BrandDealOpportunityStatus" AS ENUM ('open', 'closed');

-- CreateEnum
CREATE TYPE "BrandDealApplicationStatus" AS ENUM ('submitted', 'in_review', 'offered', 'declined');

-- CreateTable
CREATE TABLE "BrandDealOpportunity" (
    "id" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "campaignTitle" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "compensation" TEXT NOT NULL,
    "deliverables" TEXT NOT NULL,
    "locationType" TEXT NOT NULL,
    "sportFocus" TEXT NOT NULL,
    "applicationDeadline" TIMESTAMP(3) NOT NULL,
    "status" "BrandDealOpportunityStatus" NOT NULL DEFAULT 'open',
    "verifiedOrganization" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandDealOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandDealApplication" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pitch" TEXT NOT NULL,
    "status" "BrandDealApplicationStatus" NOT NULL DEFAULT 'submitted',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandDealApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BrandDealOpportunity_status_applicationDeadline_idx" ON "BrandDealOpportunity"("status", "applicationDeadline");

-- CreateIndex
CREATE INDEX "BrandDealApplication_userId_status_idx" ON "BrandDealApplication"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BrandDealApplication_opportunityId_userId_key" ON "BrandDealApplication"("opportunityId", "userId");

-- AddForeignKey
ALTER TABLE "BrandDealApplication" ADD CONSTRAINT "BrandDealApplication_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "BrandDealOpportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandDealApplication" ADD CONSTRAINT "BrandDealApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

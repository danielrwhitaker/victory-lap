-- CreateEnum
CREATE TYPE "CoachDisciplineRole" AS ENUM ('mid_distance', 'long_distance', 'cross_country', 'sprinter');

-- AlterTable
ALTER TABLE "ClubMembership" ADD COLUMN     "disciplineRole" "CoachDisciplineRole" NOT NULL DEFAULT 'mid_distance';

-- AlterTable
ALTER TABLE "CoachAssignment" ADD COLUMN     "assignAllMembers" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "createdByUserId" TEXT;

-- CreateTable
CREATE TABLE "CoachGroup" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentGroupId" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachGroupMembership" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "clubMembershipId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachGroupMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachInvite" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "athleteName" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachInviteGroup" (
    "id" TEXT NOT NULL,
    "inviteId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,

    CONSTRAINT "CoachInviteGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAssignmentTargetGroup" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,

    CONSTRAINT "CoachAssignmentTargetGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAssignmentTargetMember" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "clubMembershipId" TEXT NOT NULL,

    CONSTRAINT "CoachAssignmentTargetMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoachGroup_clubId_idx" ON "CoachGroup"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachGroup_clubId_name_parentGroupId_key" ON "CoachGroup"("clubId", "name", "parentGroupId");

-- CreateIndex
CREATE INDEX "CoachGroupMembership_clubMembershipId_idx" ON "CoachGroupMembership"("clubMembershipId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachGroupMembership_groupId_clubMembershipId_key" ON "CoachGroupMembership"("groupId", "clubMembershipId");

-- CreateIndex
CREATE INDEX "CoachInvite_clubId_createdAt_idx" ON "CoachInvite"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "CoachInviteGroup_groupId_idx" ON "CoachInviteGroup"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachInviteGroup_inviteId_groupId_key" ON "CoachInviteGroup"("inviteId", "groupId");

-- CreateIndex
CREATE INDEX "CoachAssignmentTargetGroup_groupId_idx" ON "CoachAssignmentTargetGroup"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAssignmentTargetGroup_assignmentId_groupId_key" ON "CoachAssignmentTargetGroup"("assignmentId", "groupId");

-- CreateIndex
CREATE INDEX "CoachAssignmentTargetMember_clubMembershipId_idx" ON "CoachAssignmentTargetMember"("clubMembershipId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAssignmentTargetMember_assignmentId_clubMembershipId_key" ON "CoachAssignmentTargetMember"("assignmentId", "clubMembershipId");

-- AddForeignKey
ALTER TABLE "CoachGroup" ADD CONSTRAINT "CoachGroup_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachGroup" ADD CONSTRAINT "CoachGroup_parentGroupId_fkey" FOREIGN KEY ("parentGroupId") REFERENCES "CoachGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachGroupMembership" ADD CONSTRAINT "CoachGroupMembership_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "CoachGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachGroupMembership" ADD CONSTRAINT "CoachGroupMembership_clubMembershipId_fkey" FOREIGN KEY ("clubMembershipId") REFERENCES "ClubMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachInvite" ADD CONSTRAINT "CoachInvite_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachInviteGroup" ADD CONSTRAINT "CoachInviteGroup_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "CoachInvite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachInviteGroup" ADD CONSTRAINT "CoachInviteGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "CoachGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssignmentTargetGroup" ADD CONSTRAINT "CoachAssignmentTargetGroup_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CoachAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssignmentTargetGroup" ADD CONSTRAINT "CoachAssignmentTargetGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "CoachGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssignmentTargetMember" ADD CONSTRAINT "CoachAssignmentTargetMember_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "CoachAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAssignmentTargetMember" ADD CONSTRAINT "CoachAssignmentTargetMember_clubMembershipId_fkey" FOREIGN KEY ("clubMembershipId") REFERENCES "ClubMembership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

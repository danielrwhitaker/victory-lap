import "../env.js";
import { prisma } from "../db/client.js";
import { ProgramMemberReconciliationService } from "../services/program-member-reconciliation-service.js";

async function main(): Promise<void> {
  const [, , targetMemberId, sourceMemberId] = process.argv;

  if (!targetMemberId || !sourceMemberId) {
    throw new Error("Usage: npm run db:merge:program-members -- <targetMemberId> <sourceMemberId>");
  }

  const service = new ProgramMemberReconciliationService();
  await service.mergeMembers(targetMemberId, sourceMemberId);
  console.log(`Merged program member ${sourceMemberId} into ${targetMemberId}`);
}

void main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Program member merge failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

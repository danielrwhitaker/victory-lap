ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'program_member_reconciled';
ALTER TYPE "AdminAuditTargetType" ADD VALUE IF NOT EXISTS 'program_member';
ALTER TYPE "AdminAuditOutcome" ADD VALUE IF NOT EXISTS 'merged';

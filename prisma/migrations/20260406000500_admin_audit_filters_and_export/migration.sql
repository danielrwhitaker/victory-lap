CREATE TYPE "AdminAuditOutcome" AS ENUM (
  'granted',
  'removed',
  'verified',
  'rejected',
  'published',
  'reviewed',
  'dismissed',
  'actioned'
);

CREATE TYPE "AdminAuditAccessMode" AS ENUM (
  'account',
  'key'
);

ALTER TABLE "AdminAuditLog"
ADD COLUMN "accessMode" "AdminAuditAccessMode",
ADD COLUMN "outcome" "AdminAuditOutcome";

UPDATE "AdminAuditLog"
SET "accessMode" = CASE
  WHEN "actorLabel" = 'Admin review key' THEN 'key'::"AdminAuditAccessMode"
  ELSE 'account'::"AdminAuditAccessMode"
END;

UPDATE "AdminAuditLog"
SET "outcome" = CASE
  WHEN "action" = 'admin_role_granted' THEN 'granted'::"AdminAuditOutcome"
  WHEN "action" = 'admin_role_removed' THEN 'removed'::"AdminAuditOutcome"
  WHEN "action" = 'brand_deal_published' THEN 'published'::"AdminAuditOutcome"
  WHEN "action" = 'coach_verification_reviewed' AND COALESCE("details", '') ILIKE '%Status: rejected.%' THEN 'rejected'::"AdminAuditOutcome"
  WHEN "action" = 'coach_verification_reviewed' THEN 'verified'::"AdminAuditOutcome"
  WHEN "action" = 'nil_partner_verification_reviewed' AND COALESCE("details", '') ILIKE '%Status: rejected.%' THEN 'rejected'::"AdminAuditOutcome"
  WHEN "action" = 'nil_partner_verification_reviewed' THEN 'verified'::"AdminAuditOutcome"
  WHEN "action" = 'content_report_reviewed' AND COALESCE("details", '') ILIKE '%Status: dismissed.%' THEN 'dismissed'::"AdminAuditOutcome"
  WHEN "action" = 'content_report_reviewed' AND COALESCE("details", '') ILIKE '%Status: actioned.%' THEN 'actioned'::"AdminAuditOutcome"
  WHEN "action" = 'content_report_reviewed' THEN 'reviewed'::"AdminAuditOutcome"
  ELSE 'reviewed'::"AdminAuditOutcome"
END;

ALTER TABLE "AdminAuditLog"
ALTER COLUMN "accessMode" SET NOT NULL,
ALTER COLUMN "outcome" SET NOT NULL;

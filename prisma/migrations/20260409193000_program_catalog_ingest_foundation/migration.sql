-- Add external-catalog metadata in a backfillable way so existing seeded programs survive.
ALTER TABLE "CollegeProgram"
ADD COLUMN     "catalogSource" TEXT,
ADD COLUMN     "catalogSourceId" TEXT,
ADD COLUMN     "canonicalKey" TEXT,
ADD COLUMN     "searchDocument" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "lastImportedAt" TIMESTAMP(3),
ADD COLUMN     "lastSourceUpdatedAt" TIMESTAMP(3);

UPDATE "CollegeProgram"
SET
  "canonicalKey" = trim(both ':' from concat_ws(
    ':',
    regexp_replace(lower(replace("schoolName", '&', ' and ')), '[^a-z0-9]+', '-', 'g'),
    regexp_replace(lower("level"::text), '[^a-z0-9]+', '-', 'g'),
    regexp_replace(lower("division"::text), '[^a-z0-9]+', '-', 'g'),
    regexp_replace(lower("state"), '[^a-z0-9]+', '-', 'g')
  )),
  "searchDocument" = trim(concat_ws(
    ' ',
    "schoolName",
    "city",
    "state",
    "conference",
    "crossCountryFocus",
    "cultureNote",
    coalesce("coachContactName", ''),
    coalesce("sourceOrganization", '')
  )),
  "catalogSource" = coalesce("catalogSource", CASE
    WHEN "sourceCoachId" IS NOT NULL THEN 'coach_verified'
    WHEN "sourceOrganization" ILIKE '%public%' THEN 'public_roster'
    ELSE 'seed_catalog'
  END),
  "catalogSourceId" = coalesce("catalogSourceId", regexp_replace(lower("schoolName"), '[^a-z0-9]+', '-', 'g')),
  "lastImportedAt" = coalesce("lastImportedAt", now());

ALTER TABLE "CollegeProgram"
ALTER COLUMN "canonicalKey" SET NOT NULL;

CREATE UNIQUE INDEX "CollegeProgram_canonicalKey_key" ON "CollegeProgram"("canonicalKey");
CREATE INDEX "CollegeProgram_level_division_state_idx" ON "CollegeProgram"("level", "division", "state");
CREATE INDEX "CollegeProgram_catalogSource_catalogSourceId_idx" ON "CollegeProgram"("catalogSource", "catalogSourceId");

ALTER TABLE "CollegeProgram"
ADD COLUMN "clubId" TEXT;

CREATE UNIQUE INDEX "CollegeProgram_clubId_key"
ON "CollegeProgram"("clubId");

ALTER TABLE "CollegeProgram"
ADD CONSTRAINT "CollegeProgram_clubId_fkey"
FOREIGN KEY ("clubId") REFERENCES "Club"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

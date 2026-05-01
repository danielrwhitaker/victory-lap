CREATE TYPE "EventAttendanceStatusValue" AS ENUM ('confirmed', 'absent', 'excused');

CREATE TABLE "EventAttendanceStatus" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "EventAttendanceStatusValue" NOT NULL,
    "markedByUserId" TEXT,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventAttendanceStatus_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EventAttendanceStatus_eventId_userId_key" ON "EventAttendanceStatus"("eventId", "userId");
CREATE INDEX "EventAttendanceStatus_userId_idx" ON "EventAttendanceStatus"("userId");
CREATE INDEX "EventAttendanceStatus_markedByUserId_idx" ON "EventAttendanceStatus"("markedByUserId");

ALTER TABLE "EventAttendanceStatus" ADD CONSTRAINT "EventAttendanceStatus_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventAttendanceStatus" ADD CONSTRAINT "EventAttendanceStatus_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventAttendanceStatus" ADD CONSTRAINT "EventAttendanceStatus_markedByUserId_fkey" FOREIGN KEY ("markedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

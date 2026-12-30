-- CreateTable
CREATE TABLE "ExclusiveTracker" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "startDate" DATETIME NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#2563eb',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ExclusiveTrackerEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trackerId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExclusiveTrackerEntry_trackerId_fkey" FOREIGN KEY ("trackerId") REFERENCES "ExclusiveTracker" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ExclusiveTrackerEntry_trackerId_date_idx" ON "ExclusiveTrackerEntry"("trackerId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ExclusiveTrackerEntry_trackerId_date_key" ON "ExclusiveTrackerEntry"("trackerId", "date");

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Todo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "category" TEXT NOT NULL DEFAULT 'PERSONAL',
    "dueDate" TEXT,
    "dueTime" TEXT,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ("priority" IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CHECK ("status" IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
    CHECK ("category" IN ('PERSONAL', 'WORK', 'LEARNING', 'HEALTH', 'OTHER')),
    CHECK (("status" = 'COMPLETED') = ("completedAt" IS NOT NULL)),
    CHECK ("dueTime" IS NULL OR "dueDate" IS NOT NULL)
);
INSERT INTO "new_Todo" ("completedAt", "createdAt", "id", "title", "status", "updatedAt")
SELECT "completedAt", "createdAt", "id", "title",
       CASE WHEN "completedAt" IS NULL THEN 'PENDING' ELSE 'COMPLETED' END,
       "createdAt"
FROM "Todo";
DROP TABLE "Todo";
ALTER TABLE "new_Todo" RENAME TO "Todo";
CREATE INDEX "Todo_status_dueDate_idx" ON "Todo"("status", "dueDate");
CREATE INDEX "Todo_priority_idx" ON "Todo"("priority");
CREATE INDEX "Todo_category_idx" ON "Todo"("category");
CREATE INDEX "Todo_completedAt_idx" ON "Todo"("completedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

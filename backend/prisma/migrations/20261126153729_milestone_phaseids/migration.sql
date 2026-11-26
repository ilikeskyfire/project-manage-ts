/*
  Warnings:

  - You are about to drop the column `phaseId` on the `Milestone` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Milestone" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "doneAt" DATETIME,
    "doneCount" INTEGER,
    "totalCount" INTEGER,
    "order" INTEGER NOT NULL,
    "phaseIds" TEXT NOT NULL DEFAULT '[]',
    CONSTRAINT "Milestone_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Milestone" ("date", "doneAt", "doneCount", "id", "order", "projectId", "title", "totalCount") SELECT "date", "doneAt", "doneCount", "id", "order", "projectId", "title", "totalCount" FROM "Milestone";
DROP TABLE "Milestone";
ALTER TABLE "new_Milestone" RENAME TO "Milestone";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

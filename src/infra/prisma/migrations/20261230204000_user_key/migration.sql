-- AlterTable : d'abord sans obligation, pour remplir les utilisateurs déjà présents.
ALTER TABLE "User" ADD COLUMN "key" TEXT;

UPDATE "User" SET "key" = lower(trim("name"));

ALTER TABLE "User" ALTER COLUMN "key" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_key_key" ON "User"("key");

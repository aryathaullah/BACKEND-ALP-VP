-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "external_id" TEXT,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'MANUAL';

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_userId_external_id_key" ON "Transaction"("userId", "external_id");

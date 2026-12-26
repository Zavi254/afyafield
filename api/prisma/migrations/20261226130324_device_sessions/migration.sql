-- DropForeignKey
ALTER TABLE "Device" DROP CONSTRAINT "Device_chwId_fkey";

-- DropIndex
DROP INDEX "Device_chwId_idx";

-- DropIndex
DROP INDEX "Device_deviceId_key";

-- AlterTable
ALTER TABLE "Device" DROP COLUMN "chwId",
DROP COLUMN "deviceId",
DROP COLUMN "label",
DROP COLUMN "lastSeenAt",
DROP COLUMN "registeredAt",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "installId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "DeviceSession" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "chwId" TEXT NOT NULL,
    "label" TEXT,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3),

    CONSTRAINT "DeviceSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeviceSession_chwId_idx" ON "DeviceSession"("chwId");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceSession_deviceId_chwId_key" ON "DeviceSession"("deviceId", "chwId");

-- CreateIndex
CREATE UNIQUE INDEX "Device_installId_key" ON "Device"("installId");

-- AddForeignKey
ALTER TABLE "DeviceSession" ADD CONSTRAINT "DeviceSession_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceSession" ADD CONSTRAINT "DeviceSession_chwId_fkey" FOREIGN KEY ("chwId") REFERENCES "Chw"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


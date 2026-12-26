-- CreateEnum
CREATE TYPE "ClientType" AS ENUM ('mother', 'child');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('female', 'male');

-- CreateEnum
CREATE TYPE "DangerSign" AS ENUM ('none', 'severe_wasting', 'bilateral_edema', 'unable_to_feed', 'convulsions', 'fever');

-- CreateEnum
CREATE TYPE "OpStatus" AS ENUM ('applied', 'duplicate', 'conflict');

-- CreateEnum
CREATE TYPE "ConflictResolution" AS ENUM ('keep_server', 'keep_mine', 'merged');

-- CreateTable
CREATE TABLE "Chw" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Chw_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "chwId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "label" TEXT,
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3),

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Household" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deleted" BOOLEAN NOT NULL,
    "serverSeq" SERIAL NOT NULL,
    "chwId" TEXT NOT NULL,
    "headName" TEXT NOT NULL,
    "village" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "Household_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deleted" BOOLEAN NOT NULL,
    "serverSeq" SERIAL NOT NULL,
    "householdId" TEXT NOT NULL,
    "type" "ClientType" NOT NULL,
    "name" TEXT NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "sex" "Sex" NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deleted" BOOLEAN NOT NULL,
    "serverSeq" SERIAL NOT NULL,
    "clientId" TEXT NOT NULL,
    "visitedAt" TIMESTAMP(3) NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "muacCm" DOUBLE PRECISION,
    "dangerSigns" "DangerSign"[],
    "photoId" TEXT,
    "gpsLat" DOUBLE PRECISION,
    "gpsLng" DOUBLE PRECISION,
    "notes" TEXT,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessedOp" (
    "opId" TEXT NOT NULL,
    "chwId" TEXT NOT NULL,
    "status" "OpStatus" NOT NULL,
    "serverSeq" SERIAL NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedOp_pkey" PRIMARY KEY ("opId")
);

-- CreateTable
CREATE TABLE "Conflict" (
    "id" TEXT NOT NULL,
    "chwId" TEXT NOT NULL,
    "opId" TEXT NOT NULL,
    "clientEntity" JSONB NOT NULL,
    "serverEntity" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolution" "ConflictResolution",

    CONSTRAINT "Conflict_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Chw_email_key" ON "Chw"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Device_deviceId_key" ON "Device"("deviceId");

-- CreateIndex
CREATE INDEX "Device_chwId_idx" ON "Device"("chwId");

-- CreateIndex
CREATE INDEX "Household_serverSeq_idx" ON "Household"("serverSeq");

-- CreateIndex
CREATE INDEX "Household_chwId_idx" ON "Household"("chwId");

-- CreateIndex
CREATE INDEX "Client_serverSeq_idx" ON "Client"("serverSeq");

-- CreateIndex
CREATE INDEX "Client_householdId_idx" ON "Client"("householdId");

-- CreateIndex
CREATE INDEX "Visit_serverSeq_idx" ON "Visit"("serverSeq");

-- CreateIndex
CREATE INDEX "Visit_clientId_idx" ON "Visit"("clientId");

-- CreateIndex
CREATE INDEX "ProcessedOp_chwId_idx" ON "ProcessedOp"("chwId");

-- CreateIndex
CREATE INDEX "Conflict_chwId_idx" ON "Conflict"("chwId");

-- CreateIndex
CREATE INDEX "Conflict_opId_idx" ON "Conflict"("opId");

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_chwId_fkey" FOREIGN KEY ("chwId") REFERENCES "Chw"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Household" ADD CONSTRAINT "Household_chwId_fkey" FOREIGN KEY ("chwId") REFERENCES "Chw"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

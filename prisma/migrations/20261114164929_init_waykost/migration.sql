-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('UNREAD', 'READ', 'REPLIED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "TipeKost" AS ENUM ('PUTRA', 'PUTRI', 'CAMPUR');

-- CreateEnum
CREATE TYPE "StatusKost" AS ENUM ('DRAFT', 'TERBIT');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "institution" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ADMIN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kost" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "tipe" "TipeKost" NOT NULL,
    "hargaMin" INTEGER NOT NULL,
    "hargaMax" INTEGER,
    "jumlahKamar" INTEGER,
    "kamarTersedia" INTEGER,
    "fasilitas" TEXT[],
    "deskripsi" TEXT,
    "namaPemilik" TEXT,
    "kontak" TEXT,
    "tampilkanKontak" BOOLEAN NOT NULL DEFAULT false,
    "catatanInternal" TEXT,
    "status" "StatusKost" NOT NULL DEFAULT 'DRAFT',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,

    CONSTRAINT "Kost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KostPhoto" (
    "id" TEXT NOT NULL,
    "kostId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "url" TEXT,
    "originalName" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isUtama" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KostPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dataset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'BATIMETRI',
    "description" TEXT,
    "geojson" JSONB NOT NULL,
    "legend" JSONB,
    "bbox" JSONB,
    "featureCount" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dataset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DatasetPhoto" (
    "id" TEXT NOT NULL,
    "datasetId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DatasetPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Windrose" (
    "id" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "svgContent" TEXT NOT NULL,
    "dominantDirection" TEXT NOT NULL,
    "dominantFrequency" TEXT NOT NULL,
    "calm" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "waveHeight" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Windrose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "category" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "MessageStatus" NOT NULL DEFAULT 'UNREAD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Kost_slug_key" ON "Kost"("slug");

-- CreateIndex
CREATE INDEX "Kost_status_deletedAt_idx" ON "Kost"("status", "deletedAt");

-- CreateIndex
CREATE INDEX "Kost_tipe_idx" ON "Kost"("tipe");

-- CreateIndex
CREATE INDEX "KostPhoto_kostId_sortOrder_idx" ON "KostPhoto"("kostId", "sortOrder");

-- CreateIndex
CREATE INDEX "Dataset_isActive_idx" ON "Dataset"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "DatasetPhoto_objectKey_key" ON "DatasetPhoto"("objectKey");

-- CreateIndex
CREATE INDEX "DatasetPhoto_datasetId_sortOrder_idx" ON "DatasetPhoto"("datasetId", "sortOrder");

-- CreateIndex
CREATE INDEX "Windrose_month_idx" ON "Windrose"("month");

-- CreateIndex
CREATE UNIQUE INDEX "Windrose_month_key" ON "Windrose"("month");

-- CreateIndex
CREATE INDEX "Message_status_createdAt_idx" ON "Message"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX "ActivityLog_actorId_createdAt_idx" ON "ActivityLog"("actorId", "createdAt");

-- AddForeignKey
ALTER TABLE "Kost" ADD CONSTRAINT "Kost_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KostPhoto" ADD CONSTRAINT "KostPhoto_kostId_fkey" FOREIGN KEY ("kostId") REFERENCES "Kost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dataset" ADD CONSTRAINT "Dataset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DatasetPhoto" ADD CONSTRAINT "DatasetPhoto_datasetId_fkey" FOREIGN KEY ("datasetId") REFERENCES "Dataset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Windrose" ADD CONSTRAINT "Windrose_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

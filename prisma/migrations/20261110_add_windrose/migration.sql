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

CREATE UNIQUE INDEX "Windrose_month_key" ON "Windrose"("month");
CREATE INDEX "Windrose_month_idx" ON "Windrose"("month");

ALTER TABLE "Windrose" ADD CONSTRAINT "Windrose_uploadedById_fkey"
    FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

import DashboardClient from "@/components/DashboardClient";
import { prisma } from "@/lib/prisma";
import type { DatasetMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

function depthStatsOf(value: unknown) {
  const features = Array.isArray((value as { features?: unknown[] } | null)?.features)
    ? (value as { features: unknown[] }).features : [];
  const values = features.flatMap((feature) => {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties ?? {};
    return [Number(props.depth_min), Number(props.depth_max)].filter(Number.isFinite);
  });
  const unique = [...new Set(values)].sort((a, b) => a - b);
  return unique.length ? { min: unique[0], max: unique[unique.length - 1], contours: unique.length, values: unique } : null;
}

export default async function DashboardPage() {
  const datasetQuery = prisma.dataset.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, name: true, category: true, description: true,
      featureCount: true, bbox: true, legend: true, geojson: true,
      photos: { select: { id: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  let rows: Awaited<typeof datasetQuery> = [];
  try {
    rows = await datasetQuery;
  } catch (error) {
    console.error("Dashboard database query failed:", error);
  }

  const datasets: DatasetMeta[] = rows.map((r) => ({
    ...r,
    description: null,
    bbox: (r.bbox as DatasetMeta["bbox"]) ?? null,
    legend: (r.legend as DatasetMeta["legend"]) ?? [],
    depthStats: depthStatsOf(r.geojson),
    photos: r.photos.map((photo) => `/api/datasets/${r.id}/photos/${photo.id}`),
  }));

  return (
    <DashboardClient datasets={datasets} />
  );
}

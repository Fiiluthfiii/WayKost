import AdminClient from "@/components/AdminClient";
import WindroseAdminPanel from "@/components/WindroseAdminPanel";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { kindsOf, type LegendItem } from "@/lib/types";

export const dynamic = "force-dynamic";

function depthRangeOf(geojson: unknown) {
  const features = (geojson && typeof geojson === "object" && "features" in geojson && Array.isArray((geojson as { features?: unknown[] }).features))
    ? (geojson as { features: unknown[] }).features : [];
  const values: number[] = [];
  for (const feature of features) {
    const props = feature && typeof feature === "object" && "properties" in feature ? (feature as { properties?: unknown }).properties : null;
    if (!props || typeof props !== "object") continue;
    for (const key of ["depth_min", "depth_max"]) {
      const value = Number((props as Record<string, unknown>)[key]);
      if (Number.isFinite(value)) values.push(value);
    }
  }
  return values.length ? { min: Math.min(...values), max: Math.max(...values) } : { min: null, max: null };
}

export default async function AdminPage() {
  const user = await getCurrentUser();
  const rows = await prisma.dataset.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, category: true, description: true, featureCount: true,
      isActive: true, createdAt: true, legend: true, geojson: true,
      photos: { select: { id: true, originalName: true, size: true, contentType: true, createdAt: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  const datasets = rows.map(({ legend, geojson, photos, createdAt, ...r }) => ({
    ...r,
    createdAt: createdAt.toISOString(),
    photos: photos.map((photo) => ({ ...photo, createdAt: photo.createdAt.toISOString() })),
    kinds: kindsOf(legend as unknown as LegendItem[] | null),
    depthMin: depthRangeOf(geojson).min,
    depthMax: depthRangeOf(geojson).max,
  }));
  return (
    <>
      <AdminClient datasets={datasets} superAdmin={user?.role === "SUPER_ADMIN"} user={user!} />
      <WindroseAdminPanel />
    </>
  );
}

"use client";

import MapView from "@/components/MapView";
import type { DatasetMeta } from "@/lib/types";

export default function LandingMap({ datasets }: { datasets: DatasetMeta[] }) {
  const visible = Object.fromEntries(datasets.map((dataset) => [dataset.id, true]));

  return (
    <div className="landing-map-wrap">
      <MapView datasets={datasets} visible={visible} focus={null} basemap="street" />
    </div>
  );
}

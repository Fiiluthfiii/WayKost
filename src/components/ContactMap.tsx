"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import MapView from "@/components/MapView";

const BALAI_DESA_MAPS_URL = "https://www.google.com/maps/place/Balai+Desa+Batumenyan/data=!4m2!3m1!1s0x0:0xef2f97195dd9b7cc?sa=X&ved=1t:2428&ictx=111";

export default function ContactMap() {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setTarget(document.querySelector<HTMLElement>(".location-map"));
  }, []);

  if (!target) return null;
  return createPortal(<a className="contact-map-link" href={BALAI_DESA_MAPS_URL} target="_blank" rel="noreferrer" aria-label="Buka lokasi Balai Desa Batu Menyan di Google Maps"><div className="contact-map-portal"><MapView datasets={[]} visible={{}} focus={null} basemap="street" center={[105.1943, -5.5677]} /></div></a>, target);
}

"use client";

import { useEffect, useState } from "react";
import MapaTerritorial from "./MapaTerritorial";
import { HITOS_ANGOSTURA_MOCK, type HitoGeoJSON } from "@/data/hitosAngostura";

export default function MapaConDatos() {
  const [hitos, setHitos] = useState<HitoGeoJSON>(HITOS_ANGOSTURA_MOCK);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    fetch("/api/angostura/geojson", { cache: "no-store" })
      .then((res) => {
        if (!activo) return;
        if (!res.ok) throw new Error("No se pudo cargar la BD");
        return res.json();
      })
      .then((data) => {
        if (activo && data?.features?.length > 0) {
          setHitos(data);
        }
      })
      .catch(() => {
        // Fallback al mock si falla la API
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  if (cargando) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a111a] text-[#00B2E6] text-xs uppercase tracking-[0.25em]">
        Cargando hitos desde BD...
      </div>
    );
  }

  return <MapaTerritorial hitos={hitos} />;
}
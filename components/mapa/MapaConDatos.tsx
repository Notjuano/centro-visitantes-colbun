"use client";

import { useEffect, useRef, useState } from "react";
import MapaTerritorial from "./MapaTerritorial";
import { HITOS_ANGOSTURA_MOCK, type HitoGeoJSON } from "@/data/hitosAngostura";
import type { CategoriaItem } from "@/lib/hitosStore";

const INTERVALO_POLLING_MS = 5000; // 5 segundos

export default function MapaConDatos() {
  const [hitos, setHitos] = useState<HitoGeoJSON>(HITOS_ANGOSTURA_MOCK);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const ultimaFirmaHitosRef = useRef<string>("");
  const ultimaFirmaCategoriasRef = useRef<string>("");

  useEffect(() => {
    let activo = true;

    const cargarDatos = async (esInicial = false) => {
      // No consulta si la pestaña está en segundo plano
      if (!esInicial && document.hidden) return;

      try {
        const [resHitos, resCategorias] = await Promise.allSettled([
          fetch("/api/angostura/geojson", { cache: "no-store" }),
          fetch("/api/angostura/categorias", { cache: "no-store" }),
        ]);

        if (!activo) return;

        if (resHitos.status === "fulfilled" && resHitos.value.ok) {
          const data: HitoGeoJSON = await resHitos.value.json();
          if (activo && data?.features?.length > 0) {
            const nuevaFirma = JSON.stringify(data);
            if (nuevaFirma !== ultimaFirmaHitosRef.current) {
              ultimaFirmaHitosRef.current = nuevaFirma;
              setHitos(data);
            }
          }
        }

        if (resCategorias.status === "fulfilled" && resCategorias.value.ok) {
          const catsData: CategoriaItem[] = await resCategorias.value.json();
          if (activo && Array.isArray(catsData)) {
            const nuevaFirmaCats = JSON.stringify(catsData);
            if (nuevaFirmaCats !== ultimaFirmaCategoriasRef.current) {
              ultimaFirmaCategoriasRef.current = nuevaFirmaCats;
              setCategorias(catsData);
            }
          }
        }
      } catch {
        // Fallback al mock en la carga inicial o mantiene los datos actuales si se corta la red
      } finally {
        if (activo && esInicial) {
          setCargando(false);
        }
      }
    };

    cargarDatos(true);

    const intervalo = setInterval(() => {
      cargarDatos(false);
    }, INTERVALO_POLLING_MS);

    const handleVisibility = () => {
      if (!document.hidden) cargarDatos(false);
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      activo = false;
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  if (cargando) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a111a] text-[#00B2E6] text-xs uppercase tracking-[0.25em]">
        Cargando hitos desde BD...
      </div>
    );
  }

  // Cuando MapaTerritorial declare la prop `categorias`, pásala aquí:
  // return <MapaTerritorial hitos={hitos} categorias={categorias} />;
  return <MapaTerritorial hitos={hitos} />;
}
"use client";

import { useEffect, useRef, useState } from "react";
import MapaTerritorial from "./MapaTerritorial";
import { HITOS_ANGOSTURA_MOCK, type HitoGeoJSON } from "@/data/hitosAngostura";
import type { CategoriaItem } from "@/lib/hitosStore";
import {
  PORTADA_DEFAULT,
  type ConfiguracionPortada,
  type EtiquetaMapa,
} from "@/types/mapaConfig";

const INTERVALO_POLLING_MS = 5000;

export default function MapaConDatos() {
  const [hitos, setHitos] = useState<HitoGeoJSON>(HITOS_ANGOSTURA_MOCK);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [portada, setPortada] = useState<ConfiguracionPortada>(PORTADA_DEFAULT);
  const [etiquetas, setEtiquetas] = useState<EtiquetaMapa[]>([]);
  const [cargando, setCargando] = useState(true);

  const ultimaFirmaHitosRef = useRef<string>("");
  const ultimaFirmaCategoriasRef = useRef<string>("");
  const ultimaFirmaPortadaRef = useRef<string>("");
  const ultimaFirmaEtiquetasRef = useRef<string>("");

  useEffect(() => {
    let activo = true;

    const cargarDatos = async (esInicial = false) => {
      if (!esInicial && document.hidden) return;

      try {
        const [resHitos, resCategorias, resPortada, resEtiquetas] =
          await Promise.allSettled([
            fetch("/api/angostura/geojson", { cache: "no-store" }),
            fetch("/api/angostura/categorias", { cache: "no-store" }),
            fetch("/api/angostura/portada", { cache: "no-store" }),
            fetch("/api/angostura/etiquetas", { cache: "no-store" }),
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

        if (resPortada.status === "fulfilled" && resPortada.value.ok) {
          const portadaData: ConfiguracionPortada = await resPortada.value.json();
          if (activo && portadaData?.titulo_principal) {
            const nuevaFirmaPortada = JSON.stringify(portadaData);
            if (nuevaFirmaPortada !== ultimaFirmaPortadaRef.current) {
              ultimaFirmaPortadaRef.current = nuevaFirmaPortada;
              setPortada(portadaData);
            }
          }
        }

        if (resEtiquetas.status === "fulfilled" && resEtiquetas.value.ok) {
          const etiqData: EtiquetaMapa[] = await resEtiquetas.value.json();
          if (activo && Array.isArray(etiqData)) {
            const nuevaFirmaEtiq = JSON.stringify(etiqData);
            if (nuevaFirmaEtiq !== ultimaFirmaEtiquetasRef.current) {
              ultimaFirmaEtiquetasRef.current = nuevaFirmaEtiq;
              setEtiquetas(etiqData);
            }
          }
        }
      } catch {
        // Mantiene los datos actuales si falla la red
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

  return (
    <MapaTerritorial
      hitos={hitos}
      portada={portada}
      etiquetas={etiquetas}
    />
  );
}
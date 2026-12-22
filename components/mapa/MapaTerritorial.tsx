"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COLORES_CATEGORIA_COLBUN,
  HITOS_ANGOSTURA_MOCK,
  type CategoriaHito,
  type HitoFeature,
  type HitoGeoJSON,
} from "@/data/hitosAngostura";
import { INACTIVITY_LIMIT_MS } from "@/lib/mapaTerreno";
import type { ConfiguracionPortada, EtiquetaMapa } from "@/types/mapaConfig";
import LienzoMapa3D, { type LienzoMapa3DHandle } from "./LienzoMapa3D";
import PortadaAngostura from "./PortadaAngostura";
import ControlesMapa from "./ControlesMapa";
import PanelHito, { obtenerDestacadosPorHito } from "./PanelHito";
import GaleriaHitoModal from "./GaleriaHitoModal";

export { projectGeoToCanvas } from "@/lib/mapaTerreno";

type MapaTerritorialProps = {
  /** Catálogo de hitos; admite alimentación desde la API de sala. */
  hitos?: HitoGeoJSON;
  /** Configuración editable de la portada desde PostgreSQL. */
  portada?: ConfiguracionPortada | null;
  /** Etiquetas geográficas editables del mapa (ríos, cerros, comunas, sectores). */
  etiquetas?: EtiquetaMapa[];
  /** Ruta opcional para compatibilidad con el contenedor de sala. */
  rutaQR?: string;
  /** Oculta portada, controles y paneles cuando se usa como fondo del login. */
  modoFondo?: boolean;
};

export default function MapaTerritorial({
  hitos = HITOS_ANGOSTURA_MOCK,
  portada = null,
  etiquetas = [],
  modoFondo = false,
}: MapaTerritorialProps) {
  const lienzoRef = useRef<LienzoMapa3DHandle | null>(null);
  const lastInteractionRef = useRef<number>(0);

  const [modoReposo, setModoReposo] = useState<boolean>(true);
  const [categoriaActiva, setCategoriaActiva] = useState<
    CategoriaHito | "Todas"
  >("Todas");
  const [hitoSeleccionado, setHitoSeleccionado] = useState<
    HitoFeature["properties"] | null
  >(null);
  const [vista3DActiva, setVista3DActiva] = useState<boolean>(true);
  const [moviendoMapa, setMoviendoMapa] = useState<boolean>(false);

  const [galeriaAbierta, setGaleriaAbierta] = useState<boolean>(false);
  const [indiceDestacado, setIndiceDestacado] = useState<number>(0);
  const [imagenExpandida, setImagenExpandida] = useState<boolean>(false);

  // Asegura la paleta corporativa Colbún en pines, ficha y galería incluso con registros previos en BD
  const hitosNormalizados = useMemo(
    () =>
      hitos.features.map((feature) => ({
        ...feature,
        properties: {
          ...feature.properties,
          color_hex:
            COLORES_CATEGORIA_COLBUN[feature.properties.categoria] ||
            feature.properties.color_hex,
        },
      })),
    [hitos.features]
  );

  const registrarActividad = useCallback(() => {
    lastInteractionRef.current = Date.now();
  }, []);

  const activarModoReposo = useCallback(() => {
    setModoReposo(true);
    setHitoSeleccionado(null);
    setGaleriaAbierta(false);
    setImagenExpandida(false);
    setMoviendoMapa(false);
    setCategoriaActiva("Todas");
    setVista3DActiva(true);
    lienzoRef.current?.resetCamera(true);
  }, []);

  const iniciarExploracion = useCallback(() => {
    registrarActividad();
    setModoReposo(false);
    lienzoRef.current?.resetCamera(false);
  }, [registrarActividad]);

  // Cierra la ficha sin mover la cámara: mantiene el giro, zoom y modo 2D/3D del usuario
  const cerrarFichaHito = useCallback(() => {
    registrarActividad();
    setHitoSeleccionado(null);
    setGaleriaAbierta(false);
    setImagenExpandida(false);
    setMoviendoMapa(false);
  }, [registrarActividad]);

  // Solo este botón (y el retorno por inactividad) devuelven la cámara a la vista general
  const restablecerVista = useCallback(() => {
    registrarActividad();
    setHitoSeleccionado(null);
    setGaleriaAbierta(false);
    setImagenExpandida(false);
    setMoviendoMapa(false);
    setCategoriaActiva("Todas");
    setVista3DActiva(true);
    lienzoRef.current?.resetCamera(false);
  }, [registrarActividad]);

  const alternarPantallaCompleta = useCallback(() => {
    registrarActividad();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, [registrarActividad]);

  const alternarPerspectiva3D = useCallback(() => {
    setVista3DActiva((prev) => {
      const nuevoEstado = !prev;
      lienzoRef.current?.setPerspective3D(nuevoEstado);
      return nuevoEstado;
    });
  }, []);

  const handleSelectHito = useCallback(
    (hito: HitoFeature["properties"]) => {
      registrarActividad();

      // Si el usuario vuelve a tocar el mismo hito ya abierto, abre directo la galería en grande
      if (hitoSeleccionado?.id_hito === hito.id_hito) {
        setIndiceDestacado(0);
        setImagenExpandida(false);
        setGaleriaAbierta(true);
        return;
      }

      setHitoSeleccionado(hito);
      setIndiceDestacado(0);
      setGaleriaAbierta(false);
      setImagenExpandida(false);
    },
    [hitoSeleccionado, registrarActividad]
  );

  const handleAbrirGaleria = useCallback(
    (indice: number) => {
      registrarActividad();
      setIndiceDestacado(indice);
      setImagenExpandida(false);
      setGaleriaAbierta(true);
    },
    [registrarActividad]
  );

  const handleCerrarGaleria = useCallback(() => {
    registrarActividad();
    setGaleriaAbierta(false);
    setImagenExpandida(false);
  }, [registrarActividad]);

  useEffect(() => {
    lastInteractionRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (modoFondo) return;
    const interval = setInterval(() => {
      if (
        !modoReposo &&
        lastInteractionRef.current > 0 &&
        Date.now() - lastInteractionRef.current >= INACTIVITY_LIMIT_MS
      ) {
        activarModoReposo();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [modoFondo, modoReposo, activarModoReposo]);

  useEffect(() => {
    if (modoFondo) return;
    window.dispatchEvent(
      new CustomEvent("angostura:panel-hito", {
        detail: Boolean(hitoSeleccionado),
      })
    );
  }, [hitoSeleccionado, modoFondo]);

  const destacadosActuales = hitoSeleccionado
    ? obtenerDestacadosPorHito(hitoSeleccionado)
    : [];

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      style={{ fontFamily: "var(--font-body)" }}
      className="relative w-screen h-[100dvh] overflow-hidden bg-[#132d21] text-[#706F6F] select-none"
    >
      <LienzoMapa3D
        ref={lienzoRef}
        hitos={hitosNormalizados}
        etiquetas={etiquetas}
        modoReposo={modoReposo}
        categoriaActiva={categoriaActiva}
        hitoSeleccionado={hitoSeleccionado}
        onSelectHito={handleSelectHito}
        onEmptyClick={cerrarFichaHito}
        onActividad={registrarActividad}
        onMoviendoMapa={setMoviendoMapa}
      />

      {!modoFondo && modoReposo && (
        <PortadaAngostura
          onIniciar={iniciarExploracion}
          totalHitos={hitosNormalizados.length}
          portada={portada}
        />
      )}

      {!modoFondo && !modoReposo && (
        <>
          <ControlesMapa
            totalHitos={hitosNormalizados.length}
            categoriaActiva={categoriaActiva}
            onSelectCategoria={(cat) => {
              registrarActividad();
              setCategoriaActiva(cat);
            }}
            vista3DActiva={vista3DActiva}
            hitoAbierto={Boolean(hitoSeleccionado)}
            onZoomIn={() => lienzoRef.current?.zoomIn()}
            onZoomOut={() => lienzoRef.current?.zoomOut()}
            onRotateLeft={() => lienzoRef.current?.rotateLeft()}
            onRotateRight={() => lienzoRef.current?.rotateRight()}
            onToggle3D={alternarPerspectiva3D}
            onRestablecerVista={restablecerVista}
            onPantallaCompleta={alternarPantallaCompleta}
            onModoReposo={activarModoReposo}
            onCerrarFicha={cerrarFichaHito}
          />

          {hitoSeleccionado && (
            <PanelHito
              hito={hitoSeleccionado}
              destacados={destacadosActuales}
              transparente={moviendoMapa}
              onCerrar={cerrarFichaHito}
              onAbrirGaleria={handleAbrirGaleria}
              onActividad={registrarActividad}
            />
          )}

          {hitoSeleccionado && galeriaAbierta && (
            <GaleriaHitoModal
              hito={hitoSeleccionado}
              destacados={destacadosActuales}
              indiceDestacado={indiceDestacado}
              imagenExpandida={imagenExpandida}
              onChangeIndice={setIndiceDestacado}
              onToggleExpandir={() => setImagenExpandida((prev) => !prev)}
              onCerrar={handleCerrarGaleria}
              onActividad={registrarActividad}
            />
          )}
        </>
      )}
    </div>
  );
}
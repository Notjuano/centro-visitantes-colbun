"use client";

import { useEffect, useRef, useState } from "react";
import { HitoFeature } from "@/data/hitosAngostura";
import { TOUCH_SHORT_LABELS } from "@/lib/mapaTerreno";

export interface DestacadoItem {
  numero: string;
  titulo: string;
  subtitulo: string;
  relato: string;
  gradient: string;
  accent: string;
  imageUrl?: string;
  audioUrl?: string;
}

interface ImagenHitoAPI {
  url?: string;
  titulo?: string;
  descripcion?: string;
  audio_url?: string;
}

const GRADIENTES_DESTACADOS = [
  "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
  "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 100%)",
  "linear-gradient(45deg, #FF8031 0%, #FFCD00 100%)",
];

const ACENTOS_DESTACADOS = ["#00B2E6", "#8ABB2F", "#FF8031"];

export function obtenerDestacadosPorHito(
  hito: HitoFeature["properties"]
): DestacadoItem[] {
  const hitoExt = hito as HitoFeature["properties"] & {
    imagen_url?: string;
    imagenes?: Array<ImagenHitoAPI | string>;
  };

  const imagenes = Array.isArray(hitoExt.imagenes) ? hitoExt.imagenes : [];

  if (imagenes.length > 0) {
    const total = String(imagenes.length).padStart(2, "0");
    return imagenes.map((img, idx) => {
      const esString = typeof img === "string";
      const url = esString ? img : img?.url || undefined;
      const titulo = esString
        ? `Fotografía ${String(idx + 1).padStart(2, "0")}`
        : img?.titulo?.trim() || `Fotografía ${String(idx + 1).padStart(2, "0")}`;
      const relato = esString
        ? hito.contenido_didactico
        : img?.descripcion?.trim() || hito.contenido_didactico;
      const audioUrl = esString ? undefined : img?.audio_url?.trim() || undefined;

      return {
        numero: `${String(idx + 1).padStart(2, "0")} / ${total}`,
        titulo,
        subtitulo: `${hito.categoria.toUpperCase()} • ${hito.sector.toUpperCase()}`,
        relato,
        gradient: GRADIENTES_DESTACADOS[idx % GRADIENTES_DESTACADOS.length],
        accent: ACENTOS_DESTACADOS[idx % ACENTOS_DESTACADOS.length],
        imageUrl: url,
        audioUrl,
      };
    });
  }

  return [
    {
      numero: "01 / 03",
      titulo: "ARQUITECTURA Y ENTORNO",
      subtitulo: `INFRAESTRUCTURA • ${hito.sector.toUpperCase()}`,
      relato: `${hito.contenido_didactico} Este punto forma parte de la red de infraestructura diseñada para integrarse armónicamente con el relieve montañoso de la precordillera del Biobío, permitiendo recibir visitantes y delegaciones durante todo el año.`,
      gradient: GRADIENTES_DESTACADOS[0],
      accent: ACENTOS_DESTACADOS[0],
      imageUrl: hitoExt.imagen_url,
    },
    {
      numero: "02 / 03",
      titulo: "ECOSISTEMA DEL BIOBÍO",
      subtitulo: `BIODIVERSIDAD • CUENCA FLUVIAL`,
      relato: `El entorno inmediato de ${hito.titulo} alberga corredores biológicos de bosque nativo con presencia de coigües, robles, notros, peumos y araucarias en las cotas altas, además de avifauna acuática que habita las riberas de los ríos Biobío y Huequecura.`,
      gradient: GRADIENTES_DESTACADOS[1],
      accent: ACENTOS_DESTACADOS[1],
    },
    {
      numero: "03 / 03",
      titulo: "IDENTIDAD Y PATRIMONIO",
      subtitulo: `HISTORIA LOCAL • ${hito.categoria.toUpperCase()}`,
      relato: `La confluencia entre las comunas de Quilaco y Santa Bárbara reúne décadas de tradición energética, turismo comunitario y cultura pewenche. Horario de visita recomendado: ${hito.horario_acceso}.`,
      gradient: GRADIENTES_DESTACADOS[2],
      accent: ACENTOS_DESTACADOS[2],
    },
  ];
}

interface PanelHitoProps {
  hito: HitoFeature["properties"];
  destacados: DestacadoItem[];
  transparente?: boolean;
  onCerrar: () => void;
  onAbrirGaleria: (indice: number) => void;
  onActividad: () => void;
}

export default function PanelHito({
  hito,
  destacados,
  transparente = false,
  onCerrar,
  onAbrirGaleria,
  onActividad,
}: PanelHitoProps) {
  const hitoExt = hito as HitoFeature["properties"] & {
    audio_url?: string;
    audio_titulo?: string;
    estado_ruta?: string;
  };

  const audioUrl = hitoExt.audio_url?.trim() || "";
  const audioTitulo = hitoExt.audio_titulo?.trim() || "Audioguía de Sala";
  const estadoRuta = hitoExt.estado_ruta?.trim() || "Habilitado Todo el Año";

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const listaScrollRef = useRef<HTMLDivElement | null>(null);
  const [reproduciendo, setReproduciendo] = useState(false);

  // Detiene/reinicia el audio y vuelve el scroll de tarjetas arriba al cambiar de hito
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setReproduciendo(false);

    if (listaScrollRef.current) {
      listaScrollRef.current.scrollTop = 0;
    }

    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, [hito.id_hito, audioUrl]);

  const toggleAudioHito = () => {
    onActividad();
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    if (reproduciendo) {
      audio.pause();
      setReproduciendo(false);
    } else {
      if (audio.ended) {
        audio.currentTime = 0;
      }
      audio
        .play()
        .then(() => setReproduciendo(true))
        .catch(() => setReproduciendo(false));
    }
  };

  return (
    <aside
      className={`fixed md:absolute bottom-0 md:top-0 right-0 left-0 md:left-auto w-full md:w-[420px] h-[68dvh] md:h-full bg-white/95 backdrop-blur-xl border-t-2 md:border-t-0 md:border-l border-[#00B2E6]/35 text-[#706F6F] shadow-[-18px_0_45px_rgba(54,98,178,0.18)] z-20 flex flex-col animate-in slide-in-from-bottom md:slide-in-from-right duration-300 transition-opacity ${
        transparente ? "opacity-20 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Animaciones suaves de invitación táctil en Azul Colbún */}
      <style>{`
        @keyframes destacadoSheen {
          0% {
            transform: translateX(-140%) skewX(-22deg);
            opacity: 0;
          }
          8% {
            opacity: 0.9;
          }
          26% {
            transform: translateX(300%) skewX(-22deg);
            opacity: 0;
          }
          100% {
            transform: translateX(300%) skewX(-22deg);
            opacity: 0;
          }
        }

        @keyframes destacadoGlow {
          0%, 100% {
            box-shadow: 0 6px 18px rgba(54, 98, 178, 0.08), 0 0 0 1px rgba(0, 178, 230, 0.25);
          }
          14% {
            box-shadow: 0 10px 24px rgba(0, 178, 230, 0.2), 0 0 16px rgba(0, 178, 230, 0.18), 0 0 0 1.5px rgba(0, 178, 230, 0.85);
          }
          32% {
            box-shadow: 0 6px 18px rgba(54, 98, 178, 0.08), 0 0 0 1px rgba(0, 178, 230, 0.25);
          }
        }
      `}</style>

      {/* Audio real oculto del hito */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onEnded={() => setReproduciendo(false)}
          onPause={() => setReproduciendo(false)}
          onPlay={() => setReproduciendo(true)}
        />
      )}

      {/* Botón rombo ("◆ ❯") centrado a media altura */}
      <button
        type="button"
        onClick={onCerrar}
        title="Cerrar panel lateral"
        className="hidden md:flex absolute -left-[22px] top-1/2 -translate-y-1/2 z-30 w-11 h-11 rotate-45 bg-white hover:bg-[#00B2E6] border-2 border-[#00B2E6] items-center justify-center shadow-[0_8px_22px_rgba(54,98,178,0.25)] cursor-pointer group transition-all active:scale-90"
      >
        <span className="-rotate-45 text-[#3662B2] group-hover:text-white text-sm font-extrabold pointer-events-none transition-colors">
          ❯
        </span>
      </button>

      {/* Contenedor principal sin scroll global: arriba fijo, abajo scrollean solo las imágenes */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Tirador móvil */}
        <div className="shrink-0 w-12 h-1.5 bg-[#706F6F]/30 rounded-full mx-auto mt-3 md:hidden" />

        {/* CABECERA HERO (FIJA) */}
        <div
          className="shrink-0 relative py-5 px-6 border-b border-[#00B2E6]/25 overflow-hidden"
          style={{
            backgroundImage: "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
          }}
        >
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />

          <button
            type="button"
            onClick={onCerrar}
            className="md:hidden absolute top-3 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 border border-white/50 text-white flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>

          <div className="relative flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full shrink-0 flex items-center justify-center border-2 border-white bg-white shadow-[0_8px_20px_rgba(54,98,178,0.28)] text-2xl"
              style={{
                boxShadow: `0 0 0 3px rgba(255,255,255,0.35), 0 8px 20px rgba(54,98,178,0.3)`,
              }}
            >
              {hito.icono}
            </div>

            <div>
              <h2 className="text-xl md:text-2xl font-extrabold uppercase tracking-[0.04em] text-white leading-tight">
                {hito.titulo}
              </h2>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/90 font-medium mt-1">
                {hito.categoria} • SECTOR {hito.sector}
              </p>
            </div>
          </div>
        </div>

        {/* METADATOS + RELATO EDITORIAL (con scroll propio si el texto es largo) */}
        <div className="shrink-0 max-h-[38%] overflow-y-auto [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#00B2E6]/40 [&::-webkit-scrollbar-thumb]:rounded-full">
          {/* CUADRÍCULA 2x2 DE METADATOS TÉCNICOS */}
          <div className="px-6 py-3">
            <div className="flex items-center">
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
              <div className="h-[1px] flex-1 bg-[#00B2E6]/35" />
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
            </div>

            <div className="grid grid-cols-2 gap-y-3 gap-x-4 py-3">
              <div>
                <span className="text-[11px] font-medium text-[#706F6F] block">
                  Sector Territorial:
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                  {hito.sector}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-medium text-[#706F6F] block">
                  Categoría de Hito:
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: hito.color_hex }}
                  />
                  <span>{hito.categoria}</span>
                </span>
              </div>

              <div>
                <span className="text-[11px] font-medium text-[#706F6F] block">
                  Horario de Acceso:
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#3662B2]">
                  {hito.horario_acceso}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-medium text-[#706F6F] block">
                  Estado de Ruta:
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#8ABB2F]">
                  {estadoRuta}
                </span>
              </div>
            </div>

            <div className="flex items-center">
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
              <div className="h-[1px] flex-1 bg-[#00B2E6]/35" />
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
            </div>
          </div>

          {/* RELATO EDITORIAL PRINCIPAL + BOTÓN DE GALERÍA */}
          <div className="px-6 pb-3">
            <p className="text-xs uppercase tracking-[0.12em] text-[#00B2E6] font-semibold mb-1.5">
              {hito.descripcion_corta}
            </p>

            <p className="text-sm font-normal text-[#706F6F] leading-relaxed mb-3">
              {hito.contenido_didactico}
            </p>

            <button
              type="button"
              onClick={() => onAbrirGaleria(0)}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#00B2E6] hover:text-[#3662B2] transition cursor-pointer"
            >
              <span>Explorar galería e historia de este hito</span>
              <span>↗</span>
            </button>
          </div>
        </div>

        {/* BARRA DE AUDIOGUÍA (SIEMPRE VISIBLE, JUSTO ARRIBA DE LA GALERÍA) */}
        {audioUrl && (
          <div className="shrink-0 px-6 pt-2 pb-1">
            <div className="bg-[#f4f8fb] border border-[#00B2E6]/35 rounded-xl p-2.5 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={toggleAudioHito}
                  title={
                    reproduciendo ? "Pausar audioguía" : "Reproducir audioguía"
                  }
                  style={{
                    backgroundImage: reproduciendo
                      ? "linear-gradient(45deg, #FF8031 0%, #FFCD00 100%)"
                      : "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
                  }}
                  className="w-9 h-9 shrink-0 rounded-lg hover:brightness-110 text-white flex items-center justify-center font-bold shadow-sm cursor-pointer active:scale-95 transition"
                >
                  {reproduciendo ? "⏸" : "▶"}
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#3662B2] truncate">
                    {audioTitulo}
                  </p>
                  <p className="text-[11px] font-medium text-[#706F6F]">
                    {reproduciendo
                      ? "Reproduciendo... toca para pausar"
                      : "Relato inmersivo • Español"}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-[#00B2E6] bg-white border border-[#00B2E6]/40 px-2 py-0.5 rounded-md">
                {reproduciendo ? "ON" : "MP3"}
              </span>
            </div>
          </div>
        )}

        {/* SECCIÓN: CONTENIDO DESTACADO (TÍTULO FIJO + SCROLL SOLO EN LAS TARJETAS) */}
        <div className="flex-1 min-h-0 flex flex-col px-6 pb-3">
          {/* Separador y encabezado fijos */}
          <div className="shrink-0">
            <div className="flex items-center my-3">
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
              <div className="h-[1px] flex-1 bg-[#00B2E6]/35" />
              <div className="w-1.5 h-1.5 rotate-45 bg-[#00B2E6]" />
            </div>

            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#3662B2]">
                CONTENIDO DESTACADO EN{" "}
                {TOUCH_SHORT_LABELS[hito.id_hito]?.toUpperCase() || "ESTE HITO"}
              </h3>

              <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FF8031]/12 border border-[#FF8031]/40 text-[9px] font-bold uppercase tracking-wider text-[#FF8031]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF8031] animate-ping" />
                Toca para abrir
              </span>
            </div>
          </div>

          {/* Lista de imágenes con scroll independiente */}
          <div
            ref={listaScrollRef}
            onScroll={onActividad}
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-1.5 pb-2 flex flex-col gap-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#f1f5f9] [&::-webkit-scrollbar-thumb]:bg-[#00B2E6]/50 [&::-webkit-scrollbar-thumb]:rounded-full"
          >
            {destacados.map((item, idx) => {
              const delay = `${0.4 + idx * 0.7}s`;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (audioRef.current) {
                      audioRef.current.pause();
                      setReproduciendo(false);
                    }
                    onAbrirGaleria(idx);
                  }}
                  className="shrink-0 group relative min-h-[104px] w-full rounded-xl overflow-hidden text-left py-3.5 pr-4 pl-5 bg-white hover:bg-[#f7fbfe] flex flex-col justify-between transition-all duration-300 cursor-pointer active:scale-[0.97]"
                  style={{
                    animation: `destacadoGlow 5.8s ease-in-out ${delay} infinite`,
                  }}
                >
                  {/* Franja vertical izquierda */}
                  <span
                    className="absolute left-0 top-0 bottom-0 w-1.5 transition-all duration-300 group-hover:w-2"
                    style={{
                      backgroundImage: item.gradient,
                    }}
                  />

                  {/* Barrido diagonal de luz */}
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 0%, rgba(0, 178, 230, 0.14) 50%, transparent 100%)",
                      animation: `destacadoSheen 5.8s ease-in-out ${delay} infinite`,
                    }}
                  />

                  {/* Miniatura real o ícono ambiental */}
                  {item.imageUrl ? (
                    <div className="absolute right-2.5 bottom-2.5 w-14 h-14 rounded-lg overflow-hidden border border-[#00B2E6]/25 shadow-sm pointer-events-none">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.titulo}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="absolute right-3 bottom-1 text-5xl opacity-15 group-hover:opacity-30 group-hover:scale-110 transition-all duration-300 pointer-events-none">
                      {idx === 0 ? hito.icono : idx === 1 ? "🌲" : "🏔️"}
                    </div>
                  )}

                  {/* Fila superior */}
                  <div className="relative z-10 flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-[0.22em]"
                        style={{ color: item.accent }}
                      >
                        {item.numero}
                      </span>
                      {item.audioUrl && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#00B2E6]/10 text-[9px] font-bold text-[#00B2E6]">
                          🔊 Audio
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00B2E6]/10 border border-[#00B2E6]/45 group-hover:border-[#00B2E6] group-hover:bg-[#00B2E6] group-hover:text-white text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#3662B2] shadow-sm transition-all">
                      <span>Ver lámina</span>
                      <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                        ↗
                      </span>
                    </span>
                  </div>

                  {/* Textos principales */}
                  <div className="relative z-10 pr-16">
                    <p className="text-sm font-extrabold uppercase tracking-[0.06em] text-[#3662B2] group-hover:text-[#00B2E6] transition-colors">
                      {item.titulo}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#706F6F] mt-0.5">
                      {item.subtitulo}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pie fijo abajo */}
      <div className="shrink-0 p-4 border-t border-[#00B2E6]/25 bg-white/95">
        <button
          type="button"
          onClick={onCerrar}
          className="w-full py-3 rounded-xl bg-[#f4f8fb] hover:bg-[#FF8031] border border-[#00B2E6]/35 hover:border-[#FF8031] text-[#3662B2] hover:text-white text-xs font-extrabold uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
        >
          <span>✕</span>
          <span>Cerrar Ficha y Volver al Mapa</span>
        </button>
      </div>
    </aside>
  );
}
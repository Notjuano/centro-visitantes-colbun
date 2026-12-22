"use client";

import { useEffect, useRef, useState } from "react";
import { HitoFeature } from "@/data/hitosAngostura";
import type { DestacadoItem } from "./PanelHito";

interface GaleriaHitoModalProps {
  hito: HitoFeature["properties"];
  destacados: DestacadoItem[];
  indiceDestacado: number;
  imagenExpandida: boolean;
  onChangeIndice: (indice: number) => void;
  onToggleExpandir: () => void;
  onCerrar: () => void;
  onActividad: () => void;
}

const GRADIENTES_COLBUN = [
  "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
  "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 100%)",
  "linear-gradient(45deg, #FF8031 0%, #FFCD00 100%)",
];

export default function GaleriaHitoModal({
  hito,
  destacados,
  indiceDestacado,
  imagenExpandida,
  onChangeIndice,
  onToggleExpandir,
  onCerrar,
  onActividad,
}: GaleriaHitoModalProps) {
  const textoScrollRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [imgError, setImgError] = useState(false);
  const [reproduciendo, setReproduciendo] = useState(false);

  const actual = destacados[indiceDestacado];
  const imagenUrl =
    actual?.imageUrl || (hito as { imagen_url?: string }).imagen_url;
  const audioUrl = actual?.audioUrl || "";
  const mostrarFotoReal = Boolean(imagenUrl) && !imgError;

  const fondoLamina =
    GRADIENTES_COLBUN[indiceDestacado % GRADIENTES_COLBUN.length];

  // Vuelve el scroll arriba y reinicia estado de imagen al cambiar de lámina o hito
  useEffect(() => {
    if (textoScrollRef.current) {
      textoScrollRef.current.scrollTop = 0;
    }
    setImgError(false);
  }, [indiceDestacado, hito.id_hito]);

  // Centra automáticamente la lámina activa en la barra inferior
  useEffect(() => {
    const tabActivo = tabRefs.current[indiceDestacado];
    if (tabActivo) {
      tabActivo.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [indiceDestacado, hito.id_hito]);

  // Reproduce automáticamente el audio de la lámina al abrirla o cambiar de imagen
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      setReproduciendo(false);
      return;
    }

    audio.pause();
    audio.currentTime = 0;

    if (!audioUrl) {
      setReproduciendo(false);
      return;
    }

    audio.load();
    audio
      .play()
      .then(() => setReproduciendo(true))
      .catch(() => {
        // Si el navegador bloquea autoplay, queda listo para reproducir con el botón
        setReproduciendo(false);
      });

    return () => {
      audio.pause();
    };
  }, [audioUrl, indiceDestacado, hito.id_hito]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("angostura:galeria-abierta", { detail: true })
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent("angostura:galeria-abierta", { detail: false })
      );
    };
  }, []);

  const toggleAudioLamina = () => {
    onActividad();
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    if (reproduciendo) {
      audio.pause();
      setReproduciendo(false);
    } else {
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setReproduciendo(true))
        .catch(() => setReproduciendo(false));
    }
  };

  const usarScrollHorizontal = destacados.length > 3;

  return (
    <div
      onClick={onCerrar}
      className="fixed inset-0 z-40 bg-[#3662B2]/25 backdrop-blur-md flex flex-col px-4 sm:px-6 md:px-8 pt-4 sm:pt-6 pb-40 md:pb-44 overflow-y-auto animate-in fade-in duration-300"
    >
      {/* Elemento de audio real para la lámina actual */}
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        preload="auto"
        onEnded={() => setReproduciendo(false)}
        onPause={() => setReproduciendo(false)}
        onPlay={() => setReproduciendo(true)}
      />

      {/* Contenido principal */}
      <div className="w-full max-w-[1380px] mx-auto my-auto flex flex-col gap-3.5 md:gap-4 pointer-events-none">
        {/* Barra superior informativa */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto relative overflow-hidden flex items-center justify-between gap-4 bg-white/95 backdrop-blur-xl border border-white/90 rounded-2xl pl-6 pr-5 py-3.5 shadow-[0_14px_34px_rgba(16,38,84,0.2)]"
        >
          <span
            className="absolute left-0 top-0 bottom-0 w-1.5"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #3662B2 0%, #00B2E6 55%, #8ABB2F 100%)",
            }}
          />

          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center border-2 border-[#00B2E6]/40 bg-[#f1f6fb] text-2xl"
              style={{
                boxShadow: `0 0 14px ${hito.color_hex}33`,
              }}
            >
              {hito.icono}
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#00B2E6] font-bold">
                ARCHIVO TERRITORIAL • {hito.sector}
              </p>
              <h2 className="text-base sm:text-lg md:text-xl font-extrabold uppercase tracking-[0.04em] text-[#3662B2]">
                {hito.titulo}
              </h2>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f1f6fb] border border-[#00B2E6]/25">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: hito.color_hex }}
            />
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#3662B2]">
              {hito.categoria}
            </span>
          </div>
        </div>

        {/* TARJETA VITRINA UNIFICADA */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto grid grid-cols-1 lg:grid-cols-12 w-full bg-white border border-white/90 rounded-2xl shadow-[0_24px_60px_rgba(16,38,84,0.26)] overflow-hidden lg:h-[60vh] xl:h-[64vh] lg:min-h-[420px] lg:max-h-[680px] transition-all duration-300"
        >
          {/* Columna Izquierda: Fotografía */}
          <div
            className={`${
              imagenExpandida ? "lg:col-span-12" : "lg:col-span-7 xl:col-span-8"
            } relative h-[300px] sm:h-[380px] lg:h-full flex flex-col justify-between p-5 md:p-7 overflow-hidden border-b lg:border-b-0 ${
              imagenExpandida ? "" : "lg:border-r border-[#00B2E6]/25"
            } transition-all duration-300`}
            style={{
              backgroundImage: fondoLamina,
            }}
          >
            {mostrarFotoReal && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagenUrl}
                  alt={actual?.titulo || hito.titulo}
                  onError={() => setImgError(true)}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/20 pointer-events-none" />
              </>
            )}

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="px-3.5 py-1.5 rounded-lg bg-white/95 border border-white text-[11px] uppercase tracking-[0.2em] text-[#3662B2] font-extrabold shadow-sm">
                LÁMINA {actual?.numero}
              </span>
              <span className="text-xs text-[#3662B2] font-bold bg-white/95 px-3 py-1.5 rounded-lg shadow-sm">
                {hito.id_hito.toUpperCase()} • PARQUE ANGOSTURA
              </span>
            </div>

            {!mostrarFotoReal && (
              <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center py-4 px-4">
                <div className="bg-white/95 backdrop-blur-md border border-white rounded-3xl px-8 py-7 shadow-[0_20px_45px_rgba(16,38,84,0.24)] flex flex-col items-center max-w-md w-full">
                  <div
                    className={`${
                      imagenExpandida
                        ? "w-24 h-24 text-5xl"
                        : "w-20 h-20 text-4xl"
                    } rounded-full border-2 border-[#00B2E6]/40 bg-[#f1f6fb] flex items-center justify-center mb-4 shadow-inner transition-all`}
                  >
                    {indiceDestacado === 0
                      ? hito.icono
                      : indiceDestacado === 1
                      ? "🌲"
                      : "🏔️"}
                  </div>
                  <p className="text-lg md:text-2xl font-extrabold uppercase tracking-[0.04em] text-[#3662B2] leading-tight">
                    {actual?.titulo}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#00B2E6]/10 border border-[#00B2E6]/30 text-[11px] uppercase tracking-[0.14em] text-[#3662B2] font-bold">
                    <span className="w-2 h-2 rounded-full bg-[#00B2E6]" />
                    Fotografía HD gestionada vía Backoffice
                  </span>
                </div>
              </div>
            )}

            <div className="h-2" />
          </div>

          {/* Columna Derecha: Lectura y estado de audio */}
          {!imagenExpandida && (
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col h-[300px] lg:h-full min-h-0 p-6 md:p-8 bg-white">
              <div className="shrink-0">
                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#00B2E6] block mb-2">
                  {actual?.numero}
                </span>

                <h3 className="text-2xl xl:text-3xl font-extrabold uppercase tracking-[0.03em] text-[#3662B2] leading-tight">
                  {actual?.titulo}
                </h3>

                <p className="text-xs uppercase tracking-[0.16em] text-[#8ABB2F] font-bold mt-1.5">
                  {actual?.subtitulo}
                </p>

                {audioUrl && (
                  <button
                    type="button"
                    onClick={toggleAudioLamina}
                    className={`mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 transition ${
                      reproduciendo
                        ? "bg-[#FF8031]/12 border-[#FF8031] text-[#FF8031]"
                        : "bg-[#00B2E6]/10 border-[#00B2E6]/50 text-[#3662B2] hover:bg-[#00B2E6] hover:text-white"
                    }`}
                  >
                    <span>{reproduciendo ? "⏸" : "🔊"}</span>
                    <span>
                      {reproduciendo ? "Pausar relato" : "Reproducir relato"}
                    </span>
                  </button>
                )}

                <div
                  className="h-1 w-16 mt-4 mb-5 rounded-full"
                  style={{
                    backgroundImage:
                      "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
                  }}
                />
              </div>

              <div
                ref={textoScrollRef}
                onScroll={onActividad}
                className="flex-1 min-h-0 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-[#f1f5f9] [&::-webkit-scrollbar-thumb]:bg-[#00B2E6]/60 [&::-webkit-scrollbar-thumb]:rounded-full"
              >
                <p className="text-sm md:text-base font-normal text-[#706F6F] leading-relaxed">
                  {actual?.relato}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DOCK FIJO ABAJO AL CENTRO */}
      <div className="fixed bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 w-full max-w-[96vw] pointer-events-none">
        {/* Fila 1: Navegación, Audio, Zoom y Cierre */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-white/95 backdrop-blur-xl border border-white/90 px-2.5 py-2 rounded-full shadow-[0_14px_34px_rgba(16,38,84,0.22),0_0_0_1px_rgba(0,178,230,0.22)]"
        >
          <button
            type="button"
            onClick={() => {
              onActividad();
              onChangeIndice(
                (indiceDestacado - 1 + destacados.length) % destacados.length
              );
            }}
            className="px-4 sm:px-5 py-2.5 rounded-full bg-[#f1f6fb] hover:bg-[#00B2E6]/15 text-[#3662B2] text-xs md:text-sm font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
          >
            ← Anterior
          </button>

          {audioUrl && (
            <button
              type="button"
              onClick={toggleAudioLamina}
              style={{
                backgroundImage: reproduciendo
                  ? "linear-gradient(45deg, #FF8031 0%, #FFCD00 100%)"
                  : "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 100%)",
              }}
              className="px-4 sm:px-5 py-2.5 rounded-full text-white text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-[0_6px_16px_rgba(0,178,230,0.3)] hover:brightness-110 cursor-pointer active:scale-95 transition flex items-center gap-1.5"
            >
              <span>{reproduciendo ? "⏸" : "▶"}</span>
              <span>{reproduciendo ? "Pausar audio" : "Reproducir audio"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onActividad();
              onToggleExpandir();
            }}
            style={{
              backgroundImage: imagenExpandida
                ? "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 100%)"
                : "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
            }}
            className="px-5 sm:px-6 py-2.5 rounded-full text-white text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-[0_6px_16px_rgba(0,178,230,0.35)] hover:brightness-110 cursor-pointer active:scale-95 transition flex items-center gap-2"
          >
            <span>{imagenExpandida ? "🗗" : "⛶"}</span>
            <span>{imagenExpandida ? "Ver con texto" : "Ampliar foto"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onActividad();
              onChangeIndice((indiceDestacado + 1) % destacados.length);
            }}
            className="px-4 sm:px-5 py-2.5 rounded-full bg-[#f1f6fb] hover:bg-[#00B2E6]/15 text-[#3662B2] text-xs md:text-sm font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
          >
            Siguiente →
          </button>

          <div className="hidden sm:block h-6 w-[1px] bg-[#3662B2]/15 mx-1" />

          <button
            type="button"
            onClick={onCerrar}
            className="px-5 sm:px-6 py-2.5 rounded-full bg-[#FF8031] hover:bg-[#e56d22] text-white text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-md cursor-pointer active:scale-95 transition flex items-center gap-1.5"
          >
            <span>✕</span>
            <span>Cerrar Galería</span>
          </button>
        </div>

        {/* Fila 2: Selector directo de láminas (siempre 1 fila con scroll horizontal) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto w-full max-w-3xl bg-white/95 backdrop-blur-xl border border-white/90 rounded-2xl p-1.5 shadow-[0_16px_38px_rgba(16,38,84,0.26),0_0_0_1px_rgba(0,178,230,0.22)]"
        >
          <div
            onScroll={onActividad}
            className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto scroll-smooth pb-0.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-[#f1f5f9] [&::-webkit-scrollbar-thumb]:bg-[#00B2E6]/50 [&::-webkit-scrollbar-thumb]:rounded-full"
          >
            {destacados.map((item, idx) => {
              const activo = indiceDestacado === idx;
              return (
                <button
                  key={idx}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    onActividad();
                    onChangeIndice(idx);
                  }}
                  className={`${
                    usarScrollHorizontal
                      ? "shrink-0 min-w-[170px] max-w-[215px]"
                      : "flex-1 min-w-0"
                  } px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer active:scale-[0.98] ${
                    activo
                      ? "bg-[#00B2E6]/15 border-[#00B2E6] shadow-sm"
                      : "bg-transparent hover:bg-[#f1f6fb] border-transparent"
                  }`}
                >
                  <span
                    className={`text-[10px] font-extrabold block ${
                      activo ? "text-[#00B2E6]" : "text-[#706F6F]"
                    }`}
                  >
                    {item.numero}
                  </span>
                  <span
                    className={`text-xs md:text-sm uppercase line-clamp-1 ${
                      activo
                        ? "font-extrabold text-[#3662B2]"
                        : "font-bold text-[#706F6F]"
                    }`}
                  >
                    {item.titulo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
"use client";

import { useEffect, useRef } from "react";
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
  const actual = destacados[indiceDestacado];
  const imagenUrl = (hito as { imagen_url?: string }).imagen_url;

  // Vuelve el scroll del texto arriba cada vez que cambias de lámina
  useEffect(() => {
    if (textoScrollRef.current) {
      textoScrollRef.current.scrollTop = 0;
    }
  }, [indiceDestacado]);

  return (
    <div
      onClick={onCerrar}
      className="fixed inset-0 z-40 bg-[#050a10]/60 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 md:p-8 lg:p-10 overflow-y-auto animate-in fade-in duration-300"
    >
      <div className="w-full max-w-[1440px] mx-auto flex-1 flex flex-col justify-between gap-4 md:gap-6 pointer-events-none">
        {/* Barra superior flotante */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto flex items-center justify-between bg-[#090f18]/88 backdrop-blur-xl border border-[#c8aa6e]/35 rounded-2xl px-5 py-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        >
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center border border-[#c8aa6e]/70 bg-[#0a111a] text-2xl"
              style={{
                boxShadow: `0 0 18px ${hito.color_hex}44`,
              }}
            >
              {hito.icono}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#c8aa6e] font-semibold">
                ARCHIVO TERRITORIAL • {hito.sector}
              </p>
              <h2 className="font-serif text-base sm:text-lg md:text-xl font-bold uppercase tracking-[0.1em] text-[#f0e6d2]">
                {hito.titulo}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="w-11 h-11 rounded-xl bg-[#0a111a] hover:bg-[#162231] border border-[#c8aa6e]/70 text-[#c8aa6e] hover:text-white flex items-center justify-center text-lg font-bold cursor-pointer active:scale-95 transition"
            title="Volver al mapa"
          >
            ✕
          </button>
        </div>

        {/* TARJETA VITRINA UNIFICADA (Altura fija en escritorio para que nada salte) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto my-auto grid grid-cols-1 lg:grid-cols-12 w-full bg-[#090f18]/90 backdrop-blur-xl border border-[#c8aa6e]/40 rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden lg:h-[62vh] lg:min-h-[480px] lg:max-h-[680px] transition-all duration-300"
        >
          {/* Columna Izquierda: Lienzo de Fotografía */}
          <div
            className={`${
              imagenExpandida ? "lg:col-span-12" : "lg:col-span-7 xl:col-span-8"
            } relative h-[320px] sm:h-[380px] lg:h-full flex flex-col justify-between p-5 md:p-7 overflow-hidden border-b lg:border-b-0 ${
              imagenExpandida ? "" : "lg:border-r border-[#c8aa6e]/25"
            } transition-all duration-300`}
            style={{
              backgroundImage: actual?.gradient,
            }}
          >
            {/* Cabecera de la foto */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="px-3.5 py-1.5 rounded-lg bg-black/65 border border-[#c8aa6e]/45 text-[11px] uppercase tracking-[0.22em] text-[#c8aa6e] font-bold">
                LÁMINA {actual?.numero}
              </span>
              <span className="text-xs text-slate-300/85 font-mono bg-black/40 px-2.5 py-1 rounded">
                {hito.id_hito.toUpperCase()} • PARQUE ANGOSTURA
              </span>
            </div>

            {/* Centro visual preparado para fotografía HD */}
            <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center py-6 px-4">
              <div
                className={`${
                  imagenExpandida
                    ? "w-32 h-32 text-6xl"
                    : "w-24 h-24 md:w-28 md:h-28 text-5xl"
                } rounded-full border-2 border-[#c8aa6e]/70 bg-[#0a111a]/85 flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(200,170,110,0.3)] transition-all`}
              >
                {indiceDestacado === 0
                  ? hito.icono
                  : indiceDestacado === 1
                  ? "🌲"
                  : "🏔️"}
              </div>
              <p className="font-serif text-lg md:text-2xl font-bold uppercase tracking-[0.14em] text-[#fffdf7]">
                {actual?.titulo}
              </p>
              <p className="text-xs uppercase tracking-[0.18em] text-[#c8aa6e]/90 mt-1.5">
                Espacio preparado para fotografía HD (
                {imagenUrl || "sin ruta configurada"})
              </p>
            </div>

            {/* Pie de la foto: Puntos indicadores + Botón Lightbox */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 bg-black/45 px-3 py-2 rounded-full border border-white/10">
                {destacados.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onActividad();
                      onChangeIndice(idx);
                    }}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      indiceDestacado === idx
                        ? "w-9 bg-[#c8aa6e]"
                        : "w-2.5 bg-slate-500 hover:bg-slate-300"
                    }`}
                    title={`Ir a lámina ${idx + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onActividad();
                  onToggleExpandir();
                }}
                className="px-4 py-2.5 rounded-xl bg-black/75 hover:bg-[#162231] border border-[#c8aa6e]/55 text-[#f0e6d2] flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition"
                title={
                  imagenExpandida
                    ? "Mostrar columna de texto"
                    : "Ampliar fotografía sin texto"
                }
              >
                <span>{imagenExpandida ? "🗗" : "⛶"}</span>
                <span>
                  {imagenExpandida ? "Ver con texto" : "Ampliar foto"}
                </span>
              </button>
            </div>
          </div>

          {/* Columna Derecha: Encabezado fijo + Texto con scroll interno + Botones anclados abajo */}
          {!imagenExpandida && (
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col h-[340px] lg:h-full min-h-0 p-6 md:p-8 bg-[#0b121c]/80">
              {/* 1. Encabezado fijo arriba */}
              <div className="shrink-0">
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#c8aa6e] block mb-2">
                  {actual?.numero}
                </span>

                <h3 className="font-serif text-2xl xl:text-3xl font-bold uppercase tracking-[0.06em] text-white leading-tight">
                  {actual?.titulo}
                </h3>

                <p className="text-[11px] uppercase tracking-[0.2em] text-[#c8aa6e] font-semibold mt-1.5">
                  {actual?.subtitulo}
                </p>

                <div className="h-[1px] w-16 bg-[#c8aa6e]/55 mt-4 mb-4" />
              </div>

              {/* 2. Área de relato en posición fija con scroll interno si el texto es largo */}
              <div
                ref={textoScrollRef}
                onScroll={onActividad}
                className="flex-1 min-h-0 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-slate-900/50 [&::-webkit-scrollbar-thumb]:bg-[#c8aa6e]/50 [&::-webkit-scrollbar-thumb]:rounded-full"
              >
                <p className="text-sm md:text-base text-slate-200 leading-relaxed">
                  {actual?.relato}
                </p>
              </div>

              {/* 3. Botones siempre clavados en el borde inferior */}
              <div className="shrink-0 pt-5 mt-4 border-t border-[#c8aa6e]/20 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onActividad();
                    onChangeIndice(
                      (indiceDestacado - 1 + destacados.length) %
                        destacados.length
                    );
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#0a111a] hover:bg-[#162231] border border-[#c8aa6e]/50 text-xs md:text-sm font-bold uppercase tracking-widest text-[#f0e6d2] cursor-pointer active:scale-95 transition"
                >
                  ← Anterior
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onActividad();
                    onChangeIndice((indiceDestacado + 1) % destacados.length);
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#c8aa6e] hover:bg-[#d8bc82] text-xs md:text-sm font-bold uppercase tracking-widest text-[#090e16] cursor-pointer active:scale-95 transition"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Barra inferior flotante: Selector de láminas + Cierre cómodo */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto max-w-5xl mx-auto w-full bg-[#090f18]/88 backdrop-blur-xl border border-[#c8aa6e]/35 rounded-2xl p-2.5 flex flex-col sm:flex-row items-center gap-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        >
          <div className="grid grid-cols-3 gap-2.5 flex-1 w-full">
            {destacados.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onActividad();
                  onChangeIndice(idx);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer active:scale-[0.98] ${
                  indiceDestacado === idx
                    ? "bg-[#162231] border-[#c8aa6e] shadow-md"
                    : "bg-[#0a111a]/70 border-slate-800/90 opacity-65 hover:opacity-100"
                }`}
              >
                <span className="text-[10px] font-bold text-[#c8aa6e] block">
                  {item.numero}
                </span>
                <span className="font-serif text-xs md:text-sm font-bold uppercase text-white line-clamp-1">
                  {item.titulo}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="shrink-0 w-full sm:w-auto px-6 py-4 rounded-xl bg-[#c8aa6e] hover:bg-[#d8bc82] text-[#090e16] text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] cursor-pointer active:scale-95 transition"
          >
            ✕ Cerrar Galería
          </button>
        </div>
      </div>
    </div>
  );
}
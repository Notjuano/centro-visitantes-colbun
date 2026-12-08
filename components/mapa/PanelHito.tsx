"use client";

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
}

export function obtenerDestacadosPorHito(
  hito: HitoFeature["properties"]
): DestacadoItem[] {
  const imagenUrl = (hito as { imagen_url?: string }).imagen_url;

  return [
    {
      numero: "01 / 03",
      titulo: "ARQUITECTURA Y ENTORNO",
      subtitulo: `INFRAESTRUCTURA • ${hito.sector.toUpperCase()}`,
      relato: `${hito.contenido_didactico} Este punto forma parte de la red de infraestructura diseñada para integrarse armónicamente con el relieve montañoso de la precordillera del Biobío, permitiendo recibir visitantes y delegaciones durante todo el año.`,
      gradient:
        "linear-gradient(135deg, rgba(15,23,42,0.15) 0%, rgba(10,17,26,0.92) 100%), radial-gradient(circle at 30% 35%, rgba(200,170,110,0.42), rgba(15,23,42,0.95) 75%)",
      accent: "#c8aa6e",
      imageUrl: imagenUrl,
    },
    {
      numero: "02 / 03",
      titulo: "ECOSISTEMA DEL BIOBÍO",
      subtitulo: `BIODIVERSIDAD • CUENCA FLUVIAL`,
      relato: `El entorno inmediato de ${hito.titulo} alberga corredores biológicos de bosque nativo con presencia de coigües, robles, notros, peumos y araucarias en las cotas altas, además de avifauna acuática que habita las riberas de los ríos Biobío y Huequecura.`,
      gradient:
        "linear-gradient(135deg, rgba(6,78,59,0.35) 0%, rgba(10,17,26,0.95) 100%), radial-gradient(circle at 70% 30%, rgba(16,185,129,0.38), rgba(9,19,34,0.96) 75%)",
      accent: "#10b981",
    },
    {
      numero: "03 / 03",
      titulo: "IDENTIDAD Y PATRIMONIO",
      subtitulo: `HISTORIA LOCAL • ${hito.categoria.toUpperCase()}`,
      relato: `La confluencia entre las comunas de Quilaco y Santa Bárbara reúne décadas de tradición energética, turismo comunitario y cultura pewenche. Horario de visita recomendado: ${hito.horario_acceso}.`,
      gradient:
        "linear-gradient(135deg, rgba(30,58,138,0.38) 0%, rgba(10,17,26,0.95) 100%), radial-gradient(circle at 40% 60%, rgba(56,189,248,0.35), rgba(9,19,34,0.96) 75%)",
      accent: "#38bdf8",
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
  return (
    <aside
      className={`fixed md:absolute bottom-0 md:top-0 right-0 left-0 md:left-auto w-full md:w-[420px] h-[68dvh] md:h-full bg-[#090e16]/95 backdrop-blur-xl border-t-2 md:border-t-0 md:border-l border-[#c8aa6e]/40 text-[#f0e6d2] shadow-[-20px_0_50px_rgba(0,0,0,0.85)] z-20 flex flex-col animate-in slide-in-from-bottom md:slide-in-from-right duration-300 transition-opacity ${
        transparente ? "opacity-20 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Animaciones suaves de invitación táctil para las tarjetas destacadas */}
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
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(200, 170, 110, 0.35);
          }
          14% {
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6), 0 0 18px rgba(200, 170, 110, 0.32), 0 0 0 1px rgba(254, 240, 138, 0.85);
          }
          32% {
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(200, 170, 110, 0.35);
          }
        }
      `}</style>

      {/* Botón rombo ("◆ ❯") centrado a media altura para alcance cómodo en pantalla táctil */}
      <button
        type="button"
        onClick={onCerrar}
        title="Cerrar panel lateral"
        className="hidden md:flex absolute -left-[22px] top-1/2 -translate-y-1/2 z-30 w-11 h-11 rotate-45 bg-[#0a111a] hover:bg-[#162231] border-2 border-[#c8aa6e] items-center justify-center shadow-[0_0_22px_rgba(0,0,0,0.95)] cursor-pointer group transition-transform active:scale-90"
      >
        <span className="-rotate-45 text-[#c8aa6e] group-hover:text-white text-sm font-bold pointer-events-none">
          ❯
        </span>
      </button>

      {/* Contenedor con scroll interno */}
      <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden">
        {/* Tirador móvil */}
        <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto mt-3 md:hidden" />

        {/* CABECERA HERO CON ARTE DE FONDO Y EMBLEMA */}
        <div
          className="relative py-6 px-6 border-b border-[#c8aa6e]/20 overflow-hidden"
          style={{
            backgroundImage: destacados[0]?.gradient,
          }}
        >
          <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#c8aa6e_1px,transparent_1px)] [background-size:16px_16px]" />

          <button
            type="button"
            onClick={onCerrar}
            className="md:hidden absolute top-3 right-4 w-8 h-8 rounded-full bg-slate-900/80 border border-[#c8aa6e]/40 text-[#c8aa6e] flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>

          <div className="relative flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full shrink-0 flex items-center justify-center border-2 border-[#c8aa6e] bg-[#0a111a] shadow-[0_0_20px_rgba(200,170,110,0.35)] text-2xl"
              style={{
                boxShadow: `0 0 22px ${hito.color_hex}55`,
              }}
            >
              {hito.icono}
            </div>

            <div>
              <h2 className="font-serif text-xl md:text-2xl font-bold uppercase tracking-[0.08em] text-[#fffdf7] leading-tight">
                {hito.titulo}
              </h2>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#c8aa6e] font-semibold mt-1">
                {hito.categoria} • SECTOR {hito.sector}
              </p>
            </div>
          </div>
        </div>

        {/* CUADRÍCULA 2x2 DE METADATOS TÉCNICOS */}
        <div className="px-6 py-5">
          <div className="flex items-center">
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
            <div className="h-[1px] flex-1 bg-[#c8aa6e]/25" />
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
          </div>

          <div className="grid grid-cols-2 gap-y-4 gap-x-4 py-4">
            <div>
              <span className="text-[11px] text-slate-400 block">
                Sector Territorial:
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#f0e6d2]">
                {hito.sector}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block">
                Categoría de Hito:
              </span>
              <span
                className="text-xs font-bold uppercase tracking-wider block"
                style={{ color: hito.color_hex }}
              >
                {hito.categoria}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block">
                Horario de Acceso:
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#f0e6d2]">
                {hito.horario_acceso}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block">
                Estado de Ruta:
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Habilitado Todo el Año
              </span>
            </div>
          </div>

          <div className="flex items-center">
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
            <div className="h-[1px] flex-1 bg-[#c8aa6e]/25" />
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
          </div>
        </div>

        {/* RELATO EDITORIAL PRINCIPAL + BOTÓN DE GALERÍA */}
        <div className="px-6 pb-5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#c8aa6e] font-semibold mb-2">
            {hito.descripcion_corta}
          </p>

          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            {hito.contenido_didactico}
          </p>

          <div className="bg-[#0f1724] border border-[#c8aa6e]/30 rounded-lg p-3 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onActividad}
                className="w-9 h-9 rounded bg-[#c8aa6e] hover:bg-[#d8bc82] text-[#090e16] flex items-center justify-center font-bold cursor-pointer transition"
              >
                ▶
              </button>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#f0e6d2]">
                  Audioguía de Sala
                </p>
                <p className="text-[11px] text-slate-400">
                  Relato inmersivo • Español
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#c8aa6e] border border-[#c8aa6e]/40 px-2 py-0.5 rounded">
              MP3
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAbrirGaleria(0)}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-sky-400 hover:text-sky-300 transition cursor-pointer"
          >
            <span>Explorar galería e historia de este hito</span>
            <span>↗</span>
          </button>
        </div>

        {/* SECCIÓN: CONTENIDO DESTACADO EN EL HITO */}
        <div className="px-6 pb-6">
          <div className="flex items-center mb-4">
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
            <div className="h-[1px] flex-1 bg-[#c8aa6e]/25" />
            <div className="w-1.5 h-1.5 rotate-45 border border-[#c8aa6e]/60" />
          </div>

          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h3 className="font-serif text-xs font-bold uppercase tracking-[0.18em] text-[#f0e6d2]">
              CONTENIDO DESTACADO EN{" "}
              {TOUCH_SHORT_LABELS[hito.id_hito]?.toUpperCase() || "ESTE HITO"}
            </h3>

            <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#c8aa6e]/15 border border-[#c8aa6e]/40 text-[9px] font-bold uppercase tracking-wider text-[#fef08a]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#fef08a] animate-ping" />
              Toca para abrir
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {destacados.map((item, idx) => {
              const delay = `${0.4 + idx * 0.7}s`;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onAbrirGaleria(idx)}
                  className="group relative min-h-[104px] w-full rounded-lg overflow-hidden text-left py-3.5 pr-4 pl-5 flex flex-col justify-between transition-all duration-300 cursor-pointer active:scale-[0.97]"
                  style={{
                    backgroundImage: item.gradient,
                    animation: `destacadoGlow 5.8s ease-in-out ${delay} infinite`,
                  }}
                >
                  {/* Franja luminosa vertical izquierda con el acento de cada temática */}
                  <span
                    className="absolute left-0 top-0 bottom-0 w-1 transition-all duration-300 group-hover:w-1.5"
                    style={{
                      backgroundColor: item.accent,
                      boxShadow: `0 0 12px ${item.accent}`,
                    }}
                  />

                  {/* Barrido diagonal de luz que invita a presionar */}
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 0%, rgba(254, 240, 138, 0.24) 50%, transparent 100%)",
                      animation: `destacadoSheen 5.8s ease-in-out ${delay} infinite`,
                    }}
                  />

                  {/* Ícono ambiental de fondo en la parte inferior derecha */}
                  <div className="absolute right-3 bottom-1 text-5xl opacity-25 group-hover:opacity-40 group-hover:scale-110 transition-all duration-300 pointer-events-none">
                    {idx === 0 ? hito.icono : idx === 1 ? "🌲" : "🏔️"}
                  </div>

                  {/* Fila superior: numeración + pastilla explícita de acción */}
                  <div className="relative z-10 flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className="text-[10px] font-bold uppercase tracking-[0.25em]"
                      style={{ color: item.accent }}
                    >
                      {item.numero}
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#090f18]/85 border border-[#c8aa6e]/60 group-hover:border-[#fef08a] group-hover:bg-[#c8aa6e] group-hover:text-[#090e16] text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#fef08a] shadow-sm transition-all">
                      <span>Ver lámina</span>
                      <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                        ↗
                      </span>
                    </span>
                  </div>

                  {/* Textos principales */}
                  <div className="relative z-10 pr-12">
                    <p className="font-serif text-sm font-bold uppercase tracking-[0.1em] text-white group-hover:text-[#fef08a] transition">
                      {item.titulo}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-slate-300 mt-0.5">
                      {item.subtitulo}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pie fijo abajo para cerrar la ficha con un toque cómodo */}
      <div className="shrink-0 p-4 border-t border-[#c8aa6e]/25 bg-[#0a111a]/95">
        <button
          type="button"
          onClick={onCerrar}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#c8aa6e]/50 text-[#f0e6d2] text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
        >
          <span>✕</span>
          <span>Cerrar Ficha y Volver al Mapa</span>
        </button>
      </div>
    </aside>
  );
}
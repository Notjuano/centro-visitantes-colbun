"use client";

import {
  PORTADA_DEFAULT,
  type ConfiguracionPortada,
} from "@/types/mapaConfig";

interface PortadaAngosturaProps {
  onIniciar: () => void;
  totalHitos?: number;
  portada?: ConfiguracionPortada | null;
}

export default function PortadaAngostura({
  onIniciar,
  totalHitos,
  portada,
}: PortadaAngosturaProps) {
  const cfg: ConfiguracionPortada = portada
    ? { ...PORTADA_DEFAULT, ...portada }
    : PORTADA_DEFAULT;

  const sufijoHitos = cfg.chip_central_sufijo || "Hitos Territoriales";
  const textoCantidadHitos =
    typeof totalHitos === "number"
      ? `${totalHitos} ${
          totalHitos === 1 && sufijoHitos.toLowerCase() === "hitos territoriales"
            ? "Hito Territorial"
            : sufijoHitos
        }`
      : sufijoHitos;

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-between py-10 md:py-14 px-4 md:px-6 pointer-events-auto animate-in fade-in duration-500">
      {/* Animaciones suaves de invitación táctil */}
      <style>{`
        @keyframes portadaPulso {
          0%, 100% {
            box-shadow: 0 14px 36px rgba(255, 128, 49, 0.45), 0 0 0 0 rgba(255, 128, 49, 0.5);
          }
          50% {
            box-shadow: 0 18px 44px rgba(255, 128, 49, 0.58), 0 0 0 14px rgba(255, 128, 49, 0);
          }
        }

        @keyframes botonBrillo {
          0% {
            transform: translateX(-140%) skewX(-22deg);
          }
          35%, 100% {
            transform: translateX(280%) skewX(-22deg);
          }
        }
      `}</style>

      {/* Píldora institucional superior limpia */}
      <div className="bg-white/95 backdrop-blur-xl border border-[#00B2E6]/40 px-5 py-2.5 rounded-full shadow-[0_10px_28px_rgba(24,52,110,0.22)] flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#00B2E6]" />
          <span className="w-2 h-2 rounded-full bg-[#8ABB2F]" />
          <span className="w-2 h-2 rounded-full bg-[#FF8031]" />
        </span>
        <span className="text-[10px] md:text-xs uppercase tracking-[0.24em] text-[#3662B2] font-extrabold">
          {cfg.badge_superior}
        </span>
      </div>

      {/* Hero flotante sin caja: foco radial sutil azul Colbún solo detrás del texto */}
      <div className="relative my-auto flex flex-col items-center text-center px-4 py-8 max-w-5xl">
        <div
          className="pointer-events-none absolute -inset-x-16 -inset-y-10 -z-10 rounded-full"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(22, 54, 112, 0.62) 0%, rgba(22, 54, 112, 0.28) 46%, rgba(22, 54, 112, 0) 74%)",
          }}
        />

        {/* Eyebrow en Azul Primario Colbún */}
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 text-[#00B2E6] text-[10px] md:text-xs font-extrabold uppercase tracking-[0.26em] shadow-[0_6px_20px_rgba(22,54,112,0.28)] mb-4">
          {cfg.eyebrow}
        </span>

        {/* Título monumental en Montserrat ExtraBold */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold uppercase tracking-[0.04em] text-white leading-[1.02] drop-shadow-[0_8px_28px_rgba(16,38,84,0.75)]">
          {cfg.titulo_principal}
          <span className="block text-2xl sm:text-4xl md:text-5xl lg:text-6xl tracking-[0.14em] text-[#E6F8FE] mt-1">
            {cfg.subtitulo}
          </span>
        </h1>

        {/* Cinta de identidad cromática Colbún (degradado 45°) */}
        <div className="flex items-center justify-center w-56 sm:w-80 md:w-[420px] mt-5 md:mt-6">
          <div
            className="h-1.5 flex-1 rounded-full shadow-[0_4px_16px_rgba(0,178,230,0.45)]"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 50%, #FFCD00 78%, #FF8031 100%)",
            }}
          />
        </div>

        {/* Bajada informativa limpia en cristal azul traslúcido */}
        <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-5 py-2 rounded-full bg-[#3662B2]/75 backdrop-blur-md border border-white/30 text-[11px] md:text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-[0_8px_24px_rgba(16,38,84,0.3)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00B2E6]" />
            {cfg.chip_izquierdo}
          </span>
          <span className="text-white/40">•</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#8ABB2F]" />
            {textoCantidadHitos}
          </span>
          <span className="text-white/40 hidden sm:inline">•</span>
          <span className="hidden sm:flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FFCD00]" />
            {cfg.chip_derecho}
          </span>
        </div>
      </div>

      {/* Botón principal de inicio en Naranja Corporativo + destello */}
      <div className="mb-2 md:mb-4 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onIniciar}
          style={{
            backgroundImage:
              "linear-gradient(45deg, #FF8031 0%, #FF9E2C 100%)",
            animation: "portadaPulso 2.6s ease-in-out infinite",
          }}
          className="group relative overflow-hidden px-10 md:px-14 py-4 md:py-5 border-2 border-white/90 text-white text-xs sm:text-sm md:text-base font-extrabold uppercase tracking-[0.18em] rounded-full transition-all duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer flex items-center gap-3"
        >
          <span
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              animation: "botonBrillo 3.6s ease-in-out infinite",
            }}
          />
          <span className="relative z-10">{cfg.texto_boton}</span>
          <span className="relative z-10 text-lg leading-none transition-transform duration-300 group-hover:translate-x-1.5">
            →
          </span>
        </button>

        <span className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.22em] text-white/90 drop-shadow-[0_2px_6px_rgba(16,38,84,0.85)]">
          {cfg.texto_ayuda_boton}
        </span>
      </div>
    </div>
  );
}
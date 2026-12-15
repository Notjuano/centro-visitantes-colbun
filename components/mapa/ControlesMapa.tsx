"use client";

import { CategoriaHito } from "@/data/hitosAngostura";

interface ControlesMapaProps {
  totalHitos?: number;
  categoriaActiva: CategoriaHito | "Todas";
  onSelectCategoria: (categoria: CategoriaHito | "Todas") => void;
  vista3DActiva: boolean;
  hitoAbierto: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onToggle3D: () => void;
  onRestablecerVista: () => void;
  onPantallaCompleta: () => void;
  onModoReposo: () => void;
  onCerrarFicha?: () => void;
}

const CATEGORIAS: Array<{
  label: CategoriaHito | "Todas";
  icono: string;
  color: string;
  rgb: string;
  fondoActivo: string;
  textoActivo: string;
}> = [
  {
    label: "Todas",
    icono: "✨",
    color: "#00B2E6",
    rgb: "0, 178, 230",
    fondoActivo: "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)",
    textoActivo: "#ffffff",
  },
  {
    label: "Energética",
    icono: "⚡",
    color: "#3662B2",
    rgb: "54, 98, 178",
    fondoActivo: "linear-gradient(45deg, #274C91 0%, #3662B2 100%)",
    textoActivo: "#ffffff",
  },
  {
    label: "Turística",
    icono: "🏕️",
    color: "#FF8031",
    rgb: "255, 128, 49",
    fondoActivo: "linear-gradient(45deg, #F06D1F 0%, #FF8031 100%)",
    textoActivo: "#ffffff",
  },
  {
    label: "Ecológica",
    icono: "🌿",
    color: "#8ABB2F",
    rgb: "138, 187, 47",
    fondoActivo: "linear-gradient(45deg, #74A222 0%, #8ABB2F 100%)",
    textoActivo: "#ffffff",
  },
  {
    label: "Histórica",
    icono: "🏛️",
    color: "#FFCD00",
    rgb: "255, 205, 0",
    fondoActivo: "linear-gradient(45deg, #F5BE00 0%, #FFCD00 100%)",
    textoActivo: "#3662B2",
  },
];

export default function ControlesMapa({
  totalHitos = 12,
  categoriaActiva,
  onSelectCategoria,
  vista3DActiva,
  hitoAbierto,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  onToggle3D,
  onRestablecerVista,
  onPantallaCompleta,
  onModoReposo,
}: ControlesMapaProps) {
  return (
    <>
      <style>{`
        @keyframes iconPop {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-2px) scale(1.1);
          }
        }

        @keyframes glassGlint {
          0% {
            transform: translateX(-160%) skewX(-20deg);
            opacity: 0;
          }
          12% {
            opacity: 0.65;
          }
          30% {
            transform: translateX(300%) skewX(-20deg);
            opacity: 0;
          }
          100% {
            transform: translateX(300%) skewX(-20deg);
            opacity: 0;
          }
        }
      `}</style>

      {/* Cabecera institucional limpia arriba a la izquierda */}
      <header className="absolute top-4 md:top-6 left-4 md:left-6 pointer-events-none z-10">
        <div className="relative overflow-hidden bg-white/95 backdrop-blur-xl border border-white/90 pl-5 pr-3.5 py-2.5 md:pl-6 md:pr-4 md:py-3 rounded-2xl shadow-[0_14px_34px_rgba(16,38,84,0.22)] pointer-events-auto flex items-center gap-4">
          {/* Franja lateral con degradado corporativo Colbún 45° */}
          <span
            className="absolute left-0 top-0 bottom-0 w-1.5"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #3662B2 0%, #00B2E6 55%, #8ABB2F 100%)",
            }}
          />

          <div>
            <p className="text-[9px] md:text-[10px] uppercase tracking-[0.22em] text-[#00B2E6] font-bold">
              Colbún S.A. • Destino Biobío
            </p>
            <h1 className="text-sm sm:text-base md:text-lg font-extrabold text-[#3662B2] tracking-[0.03em] uppercase leading-tight">
              Parque Angostura ({totalHitos} Hitos)
            </h1>
          </div>

          <button
            type="button"
            onClick={onPantallaCompleta}
            title="Alternar pantalla completa (uso de sala)"
            className="hidden sm:flex w-9 h-9 rounded-xl bg-[#f1f6fb] hover:bg-[#00B2E6] text-[#3662B2] hover:text-white items-center justify-center text-sm font-bold cursor-pointer active:scale-90 transition-colors"
          >
            ⛶
          </button>
        </div>
      </header>

      {/* DOCK TÁCTIL UNIFICADO COLBÚN ABAJO AL CENTRO */}
      <div
        className={`fixed bottom-4 md:bottom-6 z-10 flex flex-col items-center gap-2 max-w-[96vw] pointer-events-none transition-all duration-300 ${
          hitoAbierto
            ? "hidden md:flex md:left-[calc(50%-210px)] -translate-x-1/2"
            : "flex left-1/2 -translate-x-1/2"
        }`}
      >
        {/* Fila superior: Barra compacta de cámara (botones planos sobre cristal blanco limpio) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 bg-white/95 backdrop-blur-xl border border-white/90 px-2 py-1.5 rounded-full shadow-[0_12px_32px_rgba(16,38,84,0.22),0_0_0_1px_rgba(0,178,230,0.22)]">
          {/* Grupo Zoom en cápsula suave */}
          <div className="flex items-center bg-[#f1f6fb] rounded-full p-0.5">
            <button
              type="button"
              onClick={onZoomOut}
              title="Alejar"
              className="w-9 h-9 rounded-full hover:bg-white text-[#3662B2] hover:shadow-sm text-lg font-bold flex items-center justify-center cursor-pointer active:scale-90 transition-all"
            >
              −
            </button>
            <div className="w-[1px] h-4 bg-[#3662B2]/15" />
            <button
              type="button"
              onClick={onZoomIn}
              title="Acercar"
              className="w-9 h-9 rounded-full hover:bg-white text-[#3662B2] hover:shadow-sm text-lg font-bold flex items-center justify-center cursor-pointer active:scale-90 transition-all"
            >
              +
            </button>
          </div>

          <div className="h-5 w-[1px] bg-[#3662B2]/15 mx-1" />

          {/* Rotación + Toggle central 3D / 2D */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRotateLeft}
              className="px-3.5 py-2 rounded-full bg-transparent hover:bg-[#00B2E6]/15 text-[#3662B2] text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
            >
              ⟲ Girar
            </button>

            <button
              type="button"
              onClick={onToggle3D}
              className="relative overflow-hidden px-4 py-2 rounded-full text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer active:scale-95 hover:brightness-110 transition-all shadow-[0_6px_16px_rgba(0,178,230,0.35)]"
              style={{
                backgroundImage: vista3DActiva
                  ? "linear-gradient(45deg, #3662B2 0%, #00B2E6 100%)"
                  : "linear-gradient(45deg, #00B2E6 0%, #8ABB2F 100%)",
              }}
            >
              <span
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)",
                  animation: "glassGlint 6s ease-in-out 1s infinite",
                }}
              />
              <span className="relative z-10 flex items-center gap-1.5">
                <span>{vista3DActiva ? "🧊" : "🗺️"}</span>
                <span>{vista3DActiva ? "3D" : "2D"}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onRotateRight}
              className="px-3.5 py-2 rounded-full bg-transparent hover:bg-[#00B2E6]/15 text-[#3662B2] text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
            >
              Girar ⟳
            </button>
          </div>

          <div className="hidden sm:block h-5 w-[1px] bg-[#3662B2]/15 mx-1" />

          {/* Acciones rápidas */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRestablecerVista}
              className="px-3.5 py-2 rounded-full bg-transparent hover:bg-[#00B2E6]/15 text-[#3662B2] text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
            >
              ↺ Vista General
            </button>

            <button
              type="button"
              onClick={onModoReposo}
              className="px-3.5 py-2 rounded-full bg-[#f5f7fa] hover:bg-[#FF8031] text-[#706F6F] hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-colors"
            >
              🌙 Portada
            </button>
          </div>
        </div>

        {/* Fila inferior: Barra segmentada de categorías con punto identificador por color */}
        <nav className="pointer-events-auto flex items-center gap-1 bg-white/95 backdrop-blur-xl border border-white/90 p-1.5 rounded-full shadow-[0_16px_38px_rgba(16,38,84,0.26),0_0_0_1px_rgba(0,178,230,0.22)] overflow-x-auto max-w-full">
          {CATEGORIAS.map((cat) => {
            const activo = categoriaActiva === cat.label;

            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => onSelectCategoria(cat.label)}
                className={`group relative overflow-hidden shrink-0 px-4 md:px-5 py-2.5 rounded-full text-xs md:text-sm uppercase tracking-wider transition-all duration-200 cursor-pointer active:scale-95 ${
                  activo
                    ? "font-extrabold"
                    : "font-bold text-[#706F6F] hover:text-[#3662B2] bg-transparent hover:bg-[#f1f6fb]"
                }`}
                style={
                  activo
                    ? {
                        background: cat.fondoActivo,
                        color: cat.textoActivo,
                        boxShadow: `0 6px 18px rgba(${cat.rgb}, 0.38)`,
                      }
                    : undefined
                }
              >
                <span className="relative z-10 flex items-center gap-2">
                  {!activo && cat.label !== "Todas" && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                  )}
                  <span
                    className="text-sm md:text-base leading-none inline-block transition-transform duration-200 group-hover:scale-110"
                    style={
                      activo
                        ? { animation: "iconPop 2.4s ease-in-out infinite" }
                        : undefined
                    }
                  >
                    {cat.icono}
                  </span>
                  <span>{cat.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
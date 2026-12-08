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
}> = [
  { label: "Todas", icono: "✨", color: "#f3dca2", rgb: "200, 170, 110" },
  { label: "Energética", icono: "⚡", color: "#60a5fa", rgb: "59, 130, 246" },
  { label: "Turística", icono: "🏕️", color: "#fbbf24", rgb: "245, 158, 11" },
  { label: "Ecológica", icono: "🌿", color: "#34d399", rgb: "16, 185, 129" },
  { label: "Histórica", icono: "🏛️", color: "#c084fc", rgb: "168, 85, 247" },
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
      {/* Micro-animaciones suaves: flotación sutil para íconos activos y brillo cristalino */}
      <style>{`
        @keyframes iconPop {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-2.5px) scale(1.12);
          }
        }

        @keyframes glassGlint {
          0% {
            transform: translateX(-160%) skewX(-20deg);
            opacity: 0;
          }
          12% {
            opacity: 0.7;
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

      {/* Título en vidrio esmerilado sobrio arriba a la izquierda */}
      <header className="absolute top-4 md:top-6 left-4 md:left-6 pointer-events-none z-10">
        <div className="bg-slate-950/45 backdrop-blur-xl border border-white/20 px-4 py-2.5 md:px-5 md:py-3 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.18)] pointer-events-auto flex items-center gap-4">
          <div className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            <p className="text-[9px] md:text-[10px] uppercase tracking-[0.26em] text-[#f3dca2] font-semibold">
              Colbún S.A. • Destino Biobío
            </p>
            <h1 className="font-serif text-sm sm:text-base md:text-lg font-bold text-white tracking-wider uppercase">
              Parque Angostura ({totalHitos} Hitos)
            </h1>
          </div>

          <button
            type="button"
            onClick={onPantallaCompleta}
            title="Alternar pantalla completa (uso de sala)"
            className="hidden sm:flex w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/75 hover:text-white items-center justify-center text-sm cursor-pointer active:scale-90 transition"
          >
            ⛶
          </button>
        </div>
      </header>

      {/* DOCK TÁCTIL DE CRISTAL ABAJO AL CENTRO */}
      <div
        className={`fixed bottom-4 md:bottom-7 z-10 flex flex-col items-center gap-2.5 max-w-[95vw] pointer-events-none transition-all duration-300 ${
          hitoAbierto
            ? "hidden md:flex md:left-[calc(50%-210px)] -translate-x-1/2"
            : "flex left-1/2 -translate-x-1/2"
        }`}
      >
        {/* Fila superior: Controles de cámara en cápsula translúcida */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-slate-950/45 backdrop-blur-xl border border-white/20 px-2.5 py-2 rounded-full shadow-[0_14px_38px_rgba(0,0,0,0.48),inset_0_1px_1px_rgba(255,255,255,0.2)]">
          {/* Zoom */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onZoomOut}
              title="Alejar"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xl font-bold flex items-center justify-center cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
            >
              −
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              title="Acercar"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xl font-bold flex items-center justify-center cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
            >
              +
            </button>
          </div>

          <div className="h-6 w-[1px] bg-white/20 mx-0.5" />

          {/* Rotación y botón 3D / 2D */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRotateLeft}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs md:text-sm font-bold uppercase tracking-wider cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            >
              ⟲ Girar
            </button>

            <button
              type="button"
              onClick={onToggle3D}
              className="relative overflow-hidden px-5 py-2.5 rounded-full text-white border border-[#f3dca2]/60 hover:border-[#fef08a] text-xs md:text-sm font-extrabold uppercase tracking-wider cursor-pointer active:scale-90 transition-all shadow-[0_0_18px_rgba(243,220,162,0.28),inset_0_1px_1px_rgba(255,255,255,0.3)]"
              style={{
                backgroundColor: vista3DActiva
                  ? "rgba(200, 170, 110, 0.34)"
                  : "rgba(56, 189, 248, 0.34)",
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
              <span className="relative z-10 flex items-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                <span>{vista3DActiva ? "🧊" : "🗺️"}</span>
                <span>{vista3DActiva ? "3D" : "2D"}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={onRotateRight}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs md:text-sm font-bold uppercase tracking-wider cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            >
              Girar ⟳
            </button>
          </div>

          <div className="hidden sm:block h-6 w-[1px] bg-white/20 mx-0.5" />

          {/* Acciones rápidas */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestablecerVista}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs md:text-sm font-bold uppercase tracking-wider cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            >
              ↺ Vista General
            </button>

            <button
              type="button"
              onClick={onModoReposo}
              className="px-4 py-2.5 rounded-full bg-slate-950/35 hover:bg-white/15 text-white/85 hover:text-white border border-white/15 text-xs md:text-sm font-bold uppercase tracking-wider cursor-pointer active:scale-90 transition-all drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            >
              🌙 Portada
            </button>
          </div>
        </div>

        {/* Fila inferior: Categorías translúcidas con íconos amigables */}
        <nav className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-slate-950/45 backdrop-blur-xl border border-white/20 px-2.5 py-2 rounded-full shadow-[0_14px_38px_rgba(0,0,0,0.48),inset_0_1px_1px_rgba(255,255,255,0.2)] overflow-x-auto max-w-full">
          {CATEGORIAS.map((cat) => {
            const activo = categoriaActiva === cat.label;

            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => onSelectCategoria(cat.label)}
                className={`group relative overflow-hidden shrink-0 px-4 md:px-5 py-2.5 rounded-full text-xs md:text-sm font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer active:scale-90 ${
                  activo
                    ? "text-white scale-[1.04]"
                    : "text-white/90 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15"
                }`}
                style={
                  activo
                    ? {
                        backgroundColor: `rgba(${cat.rgb}, 0.42)`,
                        border: `1.5px solid ${cat.color}`,
                        boxShadow: `0 0 22px rgba(${cat.rgb}, 0.45), inset 0 1px 1px rgba(255,255,255,0.35)`,
                      }
                    : undefined
                }
              >
                <span className="relative z-10 flex items-center gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  <span
                    className="text-base leading-none inline-block transition-transform duration-300 group-hover:scale-125"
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
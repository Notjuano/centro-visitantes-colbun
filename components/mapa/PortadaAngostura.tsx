"use client";

interface PortadaAngosturaProps {
  onIniciar: () => void;
}

export default function PortadaAngostura({
  onIniciar,
}: PortadaAngosturaProps) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-between py-12 md:py-16 px-4 md:px-6 pointer-events-auto animate-in fade-in duration-500">
      <div className="text-center opacity-85">
        <span className="text-[10px] md:text-[11px] uppercase tracking-[0.3em] text-[#c8aa6e] font-semibold">
          COLBÚN S.A. • CENTRO DE VISITANTES
        </span>
      </div>

      <div className="flex flex-col items-center text-center my-auto px-2">
        <p className="text-[11px] md:text-sm uppercase tracking-[0.34em] text-[#cdbe91] font-semibold mb-2.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          EXPLORA Y DESCUBRE
        </p>

        <h1 className="font-serif text-3xl sm:text-5xl md:text-7xl font-bold uppercase tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#fffdf7] via-[#f0e6d2] to-[#c8aa6e] drop-shadow-[0_10px_28px_rgba(0,0,0,0.95)] leading-tight">
          ANGOSTURA DEL BIOBÍO
        </h1>

        <div className="flex items-center justify-center w-52 sm:w-72 md:w-96 mt-4 md:mt-5">
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#c8aa6e]/80 to-[#c8aa6e]" />
          <div className="w-2.5 h-2.5 rotate-45 border border-[#c8aa6e] bg-[#091322] mx-3 shadow-[0_0_10px_#c8aa6e]" />
          <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#c8aa6e]/80 to-[#c8aa6e]" />
        </div>
      </div>

      <div className="mb-2 md:mb-4">
        <button
          type="button"
          onClick={onIniciar}
          className="group relative px-8 md:px-10 py-3.5 md:py-4 bg-[#0a111a]/95 hover:bg-[#162231] border-2 border-[#c8aa6e] text-[#f0e6d2] text-xs md:text-base font-bold uppercase tracking-[0.2em] shadow-[0_0_35px_rgba(0,0,0,0.95)] transition-all duration-300 active:scale-95 cursor-pointer rounded-lg"
        >
          COMIENZA A EXPLORAR
        </button>
      </div>
    </div>
  );
}
"use client";

import { useEffect, useRef, useState } from "react";
import {
  BAKE_MIN_X,
  BAKE_MIN_Y,
  BAKE_SCALE,
  MOUNTAINS_3D,
  SORTED_TREES_3D,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  buildStaticGroundCanvas,
  projectGeoToCanvas,
} from "@/lib/mapaTerreno";
import type { EtiquetaMapa } from "@/types/mapaConfig";

interface MiniMapaEtiquetaProps {
  lat: string;
  lng: string;
  texto: string;
  tipo: string;
  rotacion: number;
  colorHex: string;
  tamano: string;
  activa?: boolean;
  etiquetasExistentes?: EtiquetaMapa[];
  idEtiquetaActual?: number | null;
  onChangeCoordenadas: (lat: string, lng: string) => void;
}

const GEO_BOUNDS = {
  minLon: -72.0,
  maxLon: -71.95,
  minLat: -37.772,
  maxLat: -37.74,
};

function clamp(val: number, min: number, max: number) {
  return Math.min(Math.max(val, min), max);
}

// Inversa exacta de projectGeoToCanvas (sin recortar para permitir cerros en los bordes)
function canvasWorldToGeo(worldX: number, worldY: number) {
  const normX = (worldX - WORLD_WIDTH * 0.175) / (WORLD_WIDTH * 0.65);
  const normY = (worldY - WORLD_HEIGHT * 0.175) / (WORLD_HEIGHT * 0.65);

  const lon =
    GEO_BOUNDS.minLon + normX * (GEO_BOUNDS.maxLon - GEO_BOUNDS.minLon);
  const lat =
    GEO_BOUNDS.maxLat - normY * (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat);

  return {
    lat: lat.toFixed(4),
    lng: lon.toFixed(4),
  };
}

export default function MiniMapaEtiqueta({
  lat,
  lng,
  texto,
  tipo,
  rotacion,
  colorHex,
  tamano,
  activa = true,
  etiquetasExistentes = [],
  idEtiquetaActual,
  onChangeCoordenadas,
}: MiniMapaEtiquetaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const groundRef = useRef<HTMLCanvasElement | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  useEffect(() => {
    groundRef.current = buildStaticGroundCanvas();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!groundRef.current) {
      groundRef.current = buildStaticGroundCanvas();
    }

    const W = canvas.width;
    const H = canvas.height;
    const scaleX = W / WORLD_WIDTH;
    const scaleY = H / WORLD_HEIGHT;

    ctx.clearRect(0, 0, W, H);

    // 1. Terreno base
    const sx = (0 - BAKE_MIN_X) * BAKE_SCALE;
    const sy = (0 - BAKE_MIN_Y) * BAKE_SCALE;
    const sw = WORLD_WIDTH * BAKE_SCALE;
    const sh = WORLD_HEIGHT * BAKE_SCALE;
    ctx.drawImage(groundRef.current, sx, sy, sw, sh, 0, 0, W, H);

    // 2. Relieve de cerros
    for (const m of MOUNTAINS_3D) {
      if (
        m.x < -100 ||
        m.x > WORLD_WIDTH + 100 ||
        m.y < -100 ||
        m.y > WORLD_HEIGHT + 100
      ) {
        continue;
      }
      const mx = m.x * scaleX;
      const my = m.y * scaleY;
      const mr = m.r * scaleX * 0.72;
      const grad = ctx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr);
      grad.addColorStop(0, "rgba(52, 110, 82, 0.45)");
      grad.addColorStop(1, "rgba(19, 45, 33, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Vegetación en baja opacidad
    for (let i = 0; i < SORTED_TREES_3D.length; i += 2) {
      const t = SORTED_TREES_3D[i];
      if (t.x < 0 || t.x > WORLD_WIDTH || t.y < 0 || t.y > WORLD_HEIGHT)
        continue;
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.beginPath();
      ctx.arc(t.x * scaleX, t.y * scaleY, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Etiquetas existentes (solo visibles/activas)
    for (const et of etiquetasExistentes) {
      if (et.id_etiqueta === idEtiquetaActual || !et.activa) continue;
      const pos = projectGeoToCanvas(Number(et.lng), Number(et.lat));
      const ex = pos.x * scaleX;
      const ey = pos.y * scaleY;

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(((Number(et.rotacion) || 0) * Math.PI) / 180);
      ctx.font = "600 9px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      const label =
        et.tipo === "montana" && !et.texto.startsWith("▲")
          ? `▲ ${et.texto}`
          : et.texto;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // 5. Etiqueta activa (en edición o nueva)
    const lonNum = parseFloat(lng);
    const latNum = parseFloat(lat);
    const validLon = Number.isNaN(lonNum) ? -71.975 : lonNum;
    const validLat = Number.isNaN(latNum) ? -37.756 : latNum;

    const worldPos = projectGeoToCanvas(validLon, validLat);
    const px = clamp(worldPos.x * scaleX, 14, W - 14);
    const py = clamp(worldPos.y * scaleY, 14, H - 14);

    if (!activa) {
      // Si está oculta, solo muestra un marcador punteado sutil para indicar su posición
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Punto guía de anclaje
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 178, 230, 0.22)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#00B2E6";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Vista previa del texto rotado con tamaño y color reales
    const textoLimpio = texto.trim() || "Nueva Etiqueta";
    const textoFinal =
      tipo === "montana" && !textoLimpio.startsWith("▲")
        ? `▲ ${textoLimpio}`
        : textoLimpio;

    const fontSize = tamano === "lg" ? 15 : tamano === "sm" ? 10 : 12;

    ctx.save();
    ctx.translate(px, py - 14);
    ctx.rotate(((Number(rotacion) || 0) * Math.PI) / 180);
    ctx.font = `700 ${fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Halo oscuro para asegurar legibilidad
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(11, 26, 20, 0.88)";
    ctx.strokeText(textoFinal, 0, 0);

    ctx.fillStyle = colorHex || "#ffffff";
    ctx.fillText(textoFinal, 0, 0);
    ctx.restore();
  }, [
    lat,
    lng,
    texto,
    tipo,
    rotacion,
    colorHex,
    tamano,
    activa,
    etiquetasExistentes,
    idEtiquetaActual,
  ]);

  const actualizarDesdeEvento = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = clamp((clientX - rect.left) / rect.width, 0, 1);
    const relY = clamp((clientY - rect.top) / rect.height, 0, 1);

    const worldX = relX * WORLD_WIDTH;
    const worldY = relY * WORLD_HEIGHT;
    const coords = canvasWorldToGeo(worldX, worldY);
    onChangeCoordenadas(coords.lat, coords.lng);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          {activa
            ? "Haz clic o arrastra sobre el mapa para posicionar la etiqueta"
            : "Etiqueta oculta en el mapa 3D (arrastra para reubicarla)"}
        </span>
        <span className="inline-flex items-center gap-2 font-mono text-[#3662B2]">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              activa ? "bg-[#00B2E6]" : "bg-slate-400"
            }`}
          />
          Posición activa ({lat}, {lng})
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-[#132d21] shadow-inner">
        <canvas
          ref={canvasRef}
          width={660}
          height={440}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setArrastrando(true);
            actualizarDesdeEvento(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!arrastrando) return;
            actualizarDesdeEvento(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (arrastrando) {
              e.currentTarget.releasePointerCapture(e.pointerId);
              setArrastrando(false);
            }
          }}
          className={`block aspect-[3/2] w-full touch-none ${
            arrastrando ? "cursor-grabbing" : "cursor-crosshair"
          }`}
        />
      </div>
    </div>
  );
}
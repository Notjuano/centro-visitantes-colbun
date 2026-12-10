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
import type { HitoExtendido } from "@/lib/hitosStore";

interface MiniMapaSelectorProps {
  latitud: string;
  longitud: string;
  titulo?: string;
  colorHex?: string;
  icono?: string;
  hitosExistentes?: HitoExtendido[];
  idHitoActual?: string;
  onChangeCoordenadas: (lat: string, lon: string) => void;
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

// Conversión inversa exacta de projectGeoToCanvas
function canvasWorldToGeo(worldX: number, worldY: number) {
  const normX = (worldX - WORLD_WIDTH * 0.175) / (WORLD_WIDTH * 0.65);
  const normY = (worldY - WORLD_HEIGHT * 0.175) / (WORLD_HEIGHT * 0.65);

  const lon = clamp(
    GEO_BOUNDS.minLon + normX * (GEO_BOUNDS.maxLon - GEO_BOUNDS.minLon),
    GEO_BOUNDS.minLon,
    GEO_BOUNDS.maxLon
  );
  const lat = clamp(
    GEO_BOUNDS.maxLat - normY * (GEO_BOUNDS.maxLat - GEO_BOUNDS.minLat),
    GEO_BOUNDS.minLat,
    GEO_BOUNDS.maxLat
  );

  return {
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
  };
}

export default function MiniMapaSelector({
  latitud,
  longitud,
  titulo = "Nuevo Hito",
  colorHex = "#c8aa6e",
  icono = "📍",
  hitosExistentes = [],
  idHitoActual,
  onChangeCoordenadas,
}: MiniMapaSelectorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const groundRef = useRef<HTMLCanvasElement | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  // Generar el terreno base de Angostura una sola vez
  useEffect(() => {
    groundRef.current = buildStaticGroundCanvas();
  }, []);

  // Dibujar vista previa del mapa + hitos existentes + pin activo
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

    // 1. Terreno base pre-renderizado del Parque Angostura
    const sx = (0 - BAKE_MIN_X) * BAKE_SCALE;
    const sy = (0 - BAKE_MIN_Y) * BAKE_SCALE;
    const sw = WORLD_WIDTH * BAKE_SCALE;
    const sh = WORLD_HEIGHT * BAKE_SCALE;
    ctx.drawImage(groundRef.current, sx, sy, sw, sh, 0, 0, W, H);

    // 2. Relieve de cerros (referencia visual)
    for (const m of MOUNTAINS_3D) {
      if (m.x < -100 || m.x > WORLD_WIDTH + 100 || m.y < -100 || m.y > WORLD_HEIGHT + 100) {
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

    // 3. Vegetación nativa en baja opacidad
    for (let i = 0; i < SORTED_TREES_3D.length; i += 2) {
      const t = SORTED_TREES_3D[i];
      if (t.x < 0 || t.x > WORLD_WIDTH || t.y < 0 || t.y > WORLD_HEIGHT) continue;
      ctx.fillStyle = "rgba(34, 197, 94, 0.32)";
      ctx.beginPath();
      ctx.arc(t.x * scaleX, t.y * scaleY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Recuadro de zona válida para hitos
    const areaX = WORLD_WIDTH * 0.175 * scaleX;
    const areaY = WORLD_HEIGHT * 0.175 * scaleY;
    const areaW = WORLD_WIDTH * 0.65 * scaleX;
    const areaH = WORLD_HEIGHT * 0.65 * scaleY;
    ctx.save();
    ctx.strokeStyle = "rgba(200, 170, 110, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(areaX, areaY, areaW, areaH);
    ctx.restore();

    // 5. Hitos existentes (referencia tenue para no encimar)
    for (const h of hitosExistentes) {
      if (h.properties.id_hito === idHitoActual) continue;
      const [hLon, hLat] = h.geometry.coordinates;
      const pos = projectGeoToCanvas(hLon, hLat);
      const hx = pos.x * scaleX;
      const hy = pos.y * scaleY;

      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fillStyle = h.properties.color_hex || "#94a3b8";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(15, 23, 36, 0.9)";
      ctx.stroke();
    }

    // 6. Pin del hito que se está creando/editando
    const lonNum = parseFloat(longitud);
    const latNum = parseFloat(latitud);
    const validLon = Number.isNaN(lonNum) ? -71.975 : lonNum;
    const validLat = Number.isNaN(latNum) ? -37.756 : latNum;

    const pinWorld = projectGeoToCanvas(validLon, validLat);
    const px = pinWorld.x * scaleX;
    const py = pinWorld.y * scaleY;

    // Halo exterior pulsante
    ctx.beginPath();
    ctx.arc(px, py, 20, 0, Math.PI * 2);
    ctx.fillStyle = `${colorHex}33`;
    ctx.fill();

    // Círculo principal del pin
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.fillStyle = colorHex;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Ícono centrado
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(icono || "📍", px, py + 0.5);

    // Etiqueta flotante con el nombre del hito
    const textoEtiqueta = titulo.trim() || "Nuevo Hito";
    ctx.font = "600 11px sans-serif";
    const textWidth = ctx.measureText(textoEtiqueta).width;
    const pillW = Math.min(textWidth + 16, 180);
    const pillH = 20;
    const pillX = clamp(px - pillW / 2, 8, W - pillW - 8);
    const pillY = py - 34 < 8 ? py + 18 : py - 34;

    ctx.fillStyle = "rgba(9, 14, 22, 0.9)";
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 6);
    ctx.fill();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#f0e6d2";
    ctx.fillText(textoEtiqueta, pillX + pillW / 2, pillY + pillH / 2 + 0.5, pillW - 10);
  }, [latitud, longitud, titulo, colorHex, icono, hitosExistentes, idHitoActual]);

  const actualizarDesdeEvento = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    const worldX = relX * WORLD_WIDTH;
    const worldY = relY * WORLD_HEIGHT;
    const { lat, lon } = canvasWorldToGeo(worldX, worldY);
    onChangeCoordenadas(lat, lon);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Haz clic o arrastra el pin sobre el mapa para ubicar el hito
        </span>
        <span className="inline-flex items-center gap-2 font-mono text-[#c8aa6e]">
          <span className="inline-block h-2 w-2 rounded-full bg-slate-400" /> Hitos actuales
          <span className="inline-block h-2 w-2 rounded-full border border-white" style={{ backgroundColor: colorHex }} /> Tu hito
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-[#c8aa6e]/45 bg-[#132d21] shadow-inner">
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
import { NextResponse } from "next/server";
import { consultar } from "@/lib/conexion";

export const runtime = "nodejs";

interface HitoAngosturaRow {
  id_hito: string;
  titulo: string;
  sector: string;
  categoria: "Energética" | "Turística" | "Ecológica" | "Histórica";
  color_hex: string;
  icono: string;
  descripcion_corta: string;
  contenido_didactico: string;
  horario_acceso: string;
  estado_ruta: string;
  longitud: number;
  latitud: number;
  modelo_3d: string | null;
  audio_url: string | null;
  audio_titulo: string | null;
  visible: boolean;
}

interface HitoAngosturaImagenRow {
  id_hito: string;
  url: string;
  titulo: string;
  descripcion: string;
  audio_url: string;
  orden: number;
}

export async function GET() {
  try {
    const hitos = await consultar<HitoAngosturaRow>(
      `SELECT id_hito, titulo, sector, categoria, color_hex, icono,
              descripcion_corta, contenido_didactico, horario_acceso, estado_ruta,
              longitud, latitud, modelo_3d, audio_url, audio_titulo, visible
       FROM hito_angostura
       WHERE visible = TRUE
       ORDER BY id_hito`
    );

    if (hitos.length === 0) {
      return NextResponse.json(
        { type: "FeatureCollection", features: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Obtener imágenes de galería para cada hito
    const imagenes = await consultar<HitoAngosturaImagenRow>(
      `SELECT id_hito, url, titulo, descripcion, audio_url, orden
       FROM hito_angostura_imagen
       ORDER BY id_hito, orden`
    );

    // Agrupar imágenes por hito
    const imagenesPorHito = new Map<string, HitoAngosturaImagenRow[]>();
    for (const img of imagenes) {
      const arr = imagenesPorHito.get(img.id_hito) || [];
      arr.push(img);
      imagenesPorHito.set(img.id_hito, arr);
    }

    // Construir FeatureCollection en formato HitoGeoJSON
    const features = hitos.map((hito) => {
      const imgs = imagenesPorHito.get(hito.id_hito) || [];
      return {
        type: "Feature" as const,
        properties: {
          id_hito: hito.id_hito,
          titulo: hito.titulo,
          sector: hito.sector,
          categoria: hito.categoria,
          color_hex: hito.color_hex,
          icono: hito.icono,
          descripcion_corta: hito.descripcion_corta,
          contenido_didactico: hito.contenido_didactico,
          horario_acceso: hito.horario_acceso,
          estado_ruta: hito.estado_ruta,
          modelo_3d: hito.modelo_3d || undefined,
          audio_url: hito.audio_url || undefined,
          audio_titulo: hito.audio_titulo || undefined,
          imagenes: imgs.map((img) => ({
            url: img.url,
            titulo: img.titulo,
            descripcion: img.descripcion,
            audio_url: img.audio_url,
          })),
        },
        geometry: {
          type: "Point" as const,
          coordinates: [Number(hito.longitud), Number(hito.latitud)] as [number, number],
        },
      };
    });

    return NextResponse.json(
      { type: "FeatureCollection", features },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error fetching Angostura hitos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
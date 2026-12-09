/**
 * Persistencia de hitos del mapa 3D de Angostura sobre PostgreSQL.
 * Opera sobre hito_angostura + hito_angostura_imagen, que guardan
 * exactamente el formato HitoFeature sin transformaciones.
 */

import { consultar, enTransaccion, filas } from "@/lib/conexion";
import type { HitoFeature, HitoGeoJSON } from "@/data/hitosAngostura";

// ---- Tipos de fila plana que devuelve la BD ----
interface FilaHito {
  id_hito: string;
  titulo: string;
  sector: string;
  categoria: string;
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
}

interface FilaImagen {
  id_hito: string;
  url: string;
  titulo: string;
  descripcion: string;
  audio_url: string;
  orden: number;
}

// ---- Lectura ----

export async function listarHitosAngostura(): Promise<HitoGeoJSON> {
  const hitos = await consultar<FilaHito>(
    `SELECT id_hito, titulo, sector, categoria, color_hex, icono,
            descripcion_corta, contenido_didactico, horario_acceso, estado_ruta,
            longitud::DOUBLE PRECISION AS longitud,
            latitud::DOUBLE PRECISION  AS latitud,
            modelo_3d, audio_url, audio_titulo
     FROM hito_angostura
     WHERE visible = TRUE
     ORDER BY id_hito`
  );

  if (hitos.length === 0) return { type: "FeatureCollection", features: [] };

  const imagenes = await consultar<FilaImagen>(
    `SELECT id_hito, url, titulo, descripcion, audio_url, orden
     FROM hito_angostura_imagen
     WHERE id_hito = ANY($1)
     ORDER BY id_hito, orden`,
    [hitos.map((h) => h.id_hito)]
  );

  const imagenesPorHito = new Map<string, FilaImagen[]>();
  for (const img of imagenes) {
    const lista = imagenesPorHito.get(img.id_hito) ?? [];
    lista.push(img);
    imagenesPorHito.set(img.id_hito, lista);
  }

  const features: HitoFeature[] = hitos.map((h) => ({
    type: "Feature",
    properties: {
      id_hito: h.id_hito,
      titulo: h.titulo,
      sector: h.sector as HitoFeature["properties"]["sector"],
      categoria: h.categoria as HitoFeature["properties"]["categoria"],
      color_hex: h.color_hex,
      icono: h.icono,
      descripcion_corta: h.descripcion_corta,
      contenido_didactico: h.contenido_didactico,
      horario_acceso: h.horario_acceso,
      estado_ruta: h.estado_ruta,
      ...(h.modelo_3d ? { modelo_3d: h.modelo_3d } : {}),
      ...(h.audio_url ? { audio_url: h.audio_url } : {}),
      ...(h.audio_titulo ? { audio_titulo: h.audio_titulo } : {}),
      imagenes: (imagenesPorHito.get(h.id_hito) ?? []).map((img) => ({
        url: img.url,
        titulo: img.titulo,
        descripcion: img.descripcion,
        audio_url: img.audio_url,
      })),
    },
    geometry: {
      type: "Point",
      coordinates: [h.longitud, h.latitud],
    },
  }));

  return { type: "FeatureCollection", features };
}

// ---- Escritura (upsert) ----

export async function upsertHitoAngostura(feature: HitoFeature): Promise<void> {
  const p = feature.properties;
  const [lon, lat] = feature.geometry.coordinates;

  await enTransaccion(async (cliente) => {
    await filas(
      cliente,
      `INSERT INTO hito_angostura (
         id_hito, titulo, sector, categoria, color_hex, icono,
         descripcion_corta, contenido_didactico, horario_acceso, estado_ruta,
         longitud, latitud, modelo_3d, audio_url, audio_titulo,
         visible, fecha_actualizacion
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,TRUE,NOW())
       ON CONFLICT (id_hito) DO UPDATE SET
         titulo               = EXCLUDED.titulo,
         sector               = EXCLUDED.sector,
         categoria            = EXCLUDED.categoria,
         color_hex            = EXCLUDED.color_hex,
         icono                = EXCLUDED.icono,
         descripcion_corta    = EXCLUDED.descripcion_corta,
         contenido_didactico  = EXCLUDED.contenido_didactico,
         horario_acceso       = EXCLUDED.horario_acceso,
         estado_ruta          = EXCLUDED.estado_ruta,
         longitud             = EXCLUDED.longitud,
         latitud              = EXCLUDED.latitud,
         modelo_3d            = EXCLUDED.modelo_3d,
         audio_url            = EXCLUDED.audio_url,
         audio_titulo         = EXCLUDED.audio_titulo,
         visible              = TRUE,
         fecha_actualizacion  = NOW()`,
      [
        p.id_hito, p.titulo, p.sector, p.categoria, p.color_hex, p.icono,
        p.descripcion_corta, p.contenido_didactico, p.horario_acceso,
        (p as any).estado_ruta ?? "Habilitado Todo el Año",
        lon, lat,
        p.modelo_3d ?? null,
        (p as any).audio_url ?? null,
        (p as any).audio_titulo ?? null,
      ]
    );

    // Reemplaza las imágenes completas
    await cliente.query(
      `DELETE FROM hito_angostura_imagen WHERE id_hito = $1`,
      [p.id_hito]
    );

    const imgs: Array<{ url: string; titulo: string; descripcion: string; audio_url: string }> =
      (p as any).imagenes ?? [];

    for (const [orden, img] of imgs.entries()) {
      await cliente.query(
        `INSERT INTO hito_angostura_imagen (id_hito, url, titulo, descripcion, audio_url, orden)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [p.id_hito, img.url, img.titulo ?? "", img.descripcion ?? "", img.audio_url ?? "", orden]
      );
    }
  });
}

// ---- Borrado suave ----

export async function deshabilitarHitoAngostura(id: string): Promise<boolean> {
  const filas = await consultar<{ id_hito: string }>(
    `UPDATE hito_angostura SET visible = FALSE, fecha_actualizacion = NOW()
     WHERE id_hito = $1 RETURNING id_hito`,
    [id]
  );
  return filas.length > 0;
}

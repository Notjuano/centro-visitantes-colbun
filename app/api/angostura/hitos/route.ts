import { NextResponse } from "next/server";
import { consultar, enTransaccion, filas } from "@/lib/conexion";
import { leerBearer, verificarJwt } from "@/lib/auth";
import { eliminarArchivoUpload } from "@/lib/archivosUpload";

export const runtime = "nodejs";

async function exigirAdmin(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token) return null;
  return verificarJwt(token);
}

export async function POST(request: Request) {
  const sesion = await exigirAdmin(request);
  if (!sesion) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await request.json();
    const {
      id_hito,
      titulo,
      sector,
      categoria,
      color_hex,
      icono,
      descripcion_corta,
      contenido_didactico,
      horario_acceso,
      estado_ruta,
      longitud,
      latitud,
      modelo_3d,
      audio_url,
      audio_titulo,
      imagenes,
    } = body;

    if (!id_hito || !titulo || !sector || !categoria) {
      return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
    }

    let urlsPrevias: string[] = [];

    await enTransaccion(async (cliente) => {
      // 1. Obtener rutas de archivos actuales antes de sobrescribir el hito
      const hitoPrevioRes = await cliente.query(
        "SELECT audio_url FROM hito_angostura WHERE id_hito = $1",
        [id_hito]
      );
      const imgsPreviasRes = await cliente.query(
        "SELECT url, audio_url FROM hito_angostura_imagen WHERE id_hito = $1",
        [id_hito]
      );

      urlsPrevias = [
        hitoPrevioRes.rows[0]?.audio_url,
        ...imgsPreviasRes.rows.flatMap((row) => [row.url, row.audio_url]),
      ].filter((u): u is string => Boolean(u && u.startsWith("/uploads/")));

      // 2. Upsert en hito_angostura
      await cliente.query(
        `INSERT INTO hito_angostura (
           id_hito, titulo, sector, categoria, color_hex, icono,
           descripcion_corta, contenido_didactico, horario_acceso, estado_ruta,
           longitud, latitud, modelo_3d, audio_url, audio_titulo, visible
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, TRUE)
         ON CONFLICT (id_hito) DO UPDATE SET
           titulo = EXCLUDED.titulo,
           sector = EXCLUDED.sector,
           categoria = EXCLUDED.categoria,
           color_hex = EXCLUDED.color_hex,
           icono = EXCLUDED.icono,
           descripcion_corta = EXCLUDED.descripcion_corta,
           contenido_didactico = EXCLUDED.contenido_didactico,
           horario_acceso = EXCLUDED.horario_acceso,
           estado_ruta = EXCLUDED.estado_ruta,
           longitud = EXCLUDED.longitud,
           latitud = EXCLUDED.latitud,
           modelo_3d = EXCLUDED.modelo_3d,
           audio_url = EXCLUDED.audio_url,
           audio_titulo = EXCLUDED.audio_titulo,
           visible = TRUE,
           fecha_actualizacion = NOW()`,
        [
          id_hito,
          titulo,
          sector,
          categoria,
          color_hex || "#F59E0B",
          icono || "📍",
          descripcion_corta,
          contenido_didactico,
          horario_acceso || "Acceso Libre",
          estado_ruta || "Habilitado Todo el Año",
          longitud,
          latitud,
          modelo_3d || null,
          audio_url || null,
          audio_titulo || null,
        ]
      );

      // 3. Eliminar imágenes anteriores y volver a insertar
      await cliente.query("DELETE FROM hito_angostura_imagen WHERE id_hito = $1", [id_hito]);

      if (Array.isArray(imagenes) && imagenes.length > 0) {
        for (let i = 0; i < imagenes.length; i++) {
          const img = imagenes[i];
          await cliente.query(
            `INSERT INTO hito_angostura_imagen (id_hito, url, titulo, descripcion, audio_url, orden)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              id_hito,
              img.url,
              img.titulo || "",
              img.descripcion || "",
              img.audio_url || "",
              i,
            ]
          );
        }
      }
    });

    // 4. Una vez confirmada la transacción, borrar solo los archivos que ya no se usan
    const urlsNuevas = new Set<string>(
      [
        audio_url,
        ...(Array.isArray(imagenes)
          ? imagenes.flatMap((img) =>
              typeof img === "string" ? [img] : [img?.url, img?.audio_url]
            )
          : []),
      ].filter((u): u is string => Boolean(u && u.startsWith("/uploads/")))
    );

    const urlsHuerfanas = urlsPrevias.filter((u) => !urlsNuevas.has(u));
    await Promise.all(urlsHuerfanas.map((u) => eliminarArchivoUpload(u)));

    return NextResponse.json({ success: true, id_hito }, { status: 201 });
  } catch (error) {
    console.error("Error guardando hito Angostura:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
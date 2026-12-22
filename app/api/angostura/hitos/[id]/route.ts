import { NextResponse } from "next/server";
import { enTransaccion } from "@/lib/conexion";
import { leerBearer, verificarJwt } from "@/lib/auth";
import { eliminarArchivoUpload } from "@/lib/archivosUpload";

export const runtime = "nodejs";

async function exigirAdmin(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token) return null;
  return verificarJwt(token);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const sesion = await exigirAdmin(request);
  if (!sesion) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const { id } = await params;
    let urlsABorrar: Array<string | null | undefined> = [];

    await enTransaccion(async (cliente) => {
      // 1. Obtener rutas de archivos antes de borrar los registros
      const hitoRes = await cliente.query(
        "SELECT audio_url FROM hito_angostura WHERE id_hito = $1",
        [id]
      );
      const imgsRes = await cliente.query(
        "SELECT url, audio_url FROM hito_angostura_imagen WHERE id_hito = $1",
        [id]
      );

      urlsABorrar = [
        hitoRes.rows[0]?.audio_url,
        ...imgsRes.rows.flatMap((row) => [row.url, row.audio_url]),
      ];

      // 2. Borrar registros en PostgreSQL
      await cliente.query(
        "DELETE FROM hito_angostura_imagen WHERE id_hito = $1",
        [id]
      );
      await cliente.query(
        "DELETE FROM hito_angostura WHERE id_hito = $1",
        [id]
      );
    });

    // 3. Una vez confirmada la transacción, limpiar los archivos físicos en disco
    await Promise.all(urlsABorrar.map((u) => eliminarArchivoUpload(u)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error eliminando hito Angostura:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
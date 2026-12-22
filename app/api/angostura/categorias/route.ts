import { NextResponse } from "next/server";
import { enTransaccion, obtenerPool } from "@/lib/conexion";
import { leerBearer, verificarJwt } from "@/lib/auth";

export const runtime = "nodejs";

async function autorizado(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token) return null;
  return verificarJwt(token);
}

// GET /api/angostura/categorias
export async function GET() {
  try {
    const pool = obtenerPool();
    const res = await pool.query<{
      codigo_identificador: string;
      nombre_capa: string;
      color_hex: string;
      icono: string;
    }>(
      `SELECT codigo_identificador, nombre_capa, color_hex, icono
       FROM capa_tematica
       WHERE activa = TRUE
       ORDER BY orden_visualizacion ASC, id_capa ASC`
    );

    const categorias = res.rows.map((r) => ({
      id: r.codigo_identificador,
      nombre: r.nombre_capa,
      color_hex: r.color_hex,
      icono: r.icono || "📍",
    }));

    return NextResponse.json(categorias);
  } catch (error) {
    console.error("Error GET /api/angostura/categorias:", error);
    return NextResponse.json({ error: "Error leyendo categorías." }, { status: 500 });
  }
}

// POST /api/angostura/categorias
export async function POST(request: Request) {
  const sesion = await autorizado(request);
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    nombre?: string;
    color_hex?: string;
    icono?: string;
  } | null;

  const nombre = body?.nombre?.trim() ?? "";
  const id = (body?.id?.trim() || `cat-${Date.now()}`).slice(0, 30);
  const color_hex = body?.color_hex?.trim() || "#FF8031";
  const icono = body?.icono?.trim() || "📍";

  if (!nombre) {
    return NextResponse.json({ error: "El nombre es obligatorio." }, { status: 400 });
  }

  try {
    await enTransaccion(async (cliente) => {
      // 1. Leer nombre anterior (si existe) antes de actualizar
      const previaRes = await cliente.query<{ nombre_capa: string }>(
        `SELECT nombre_capa FROM capa_tematica WHERE codigo_identificador = $1`,
        [id]
      );
      const nombreAnterior = previaRes.rows[0]?.nombre_capa;

      // 2. Crear o actualizar la categoría
      await cliente.query(
        `INSERT INTO capa_tematica (nombre_capa, codigo_identificador, color_hex, icono, activa)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (codigo_identificador) DO UPDATE SET
           nombre_capa = EXCLUDED.nombre_capa,
           color_hex   = EXCLUDED.color_hex,
           icono       = EXCLUDED.icono,
           activa      = TRUE`,
        [nombre, id, color_hex, icono]
      );

      // 3. Propagar el nuevo nombre, color e ícono a los hitos que usaban la categoría anterior
      if (nombreAnterior) {
        await cliente.query(
          `UPDATE hito_angostura
           SET categoria = $1,
               color_hex = $2,
               icono = $3,
               fecha_actualizacion = NOW()
           WHERE categoria = $4`,
          [nombre, color_hex, icono, nombreAnterior]
        );
      }
    });

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("Error POST /api/angostura/categorias:", error);
    return NextResponse.json({ error: "Error guardando categoría." }, { status: 500 });
  }
}

// DELETE /api/angostura/categorias?id=cat-...
export async function DELETE(request: Request) {
  const sesion = await autorizado(request);
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  if (!id) {
    return NextResponse.json({ error: "Falta el id de la categoría." }, { status: 400 });
  }

  try {
    const pool = obtenerPool();
    await pool.query(
      `UPDATE capa_tematica SET activa = FALSE WHERE codigo_identificador = $1`,
      [id]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/angostura/categorias:", error);
    return NextResponse.json({ error: "Error eliminando categoría." }, { status: 500 });
  }
}
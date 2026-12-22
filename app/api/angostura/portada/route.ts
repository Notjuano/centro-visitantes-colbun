import { NextResponse } from "next/server";
import { obtenerPool } from "@/lib/conexion";
import { leerBearer, verificarJwt } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function autorizado(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token) return null;
  return verificarJwt(token);
}

export async function GET() {
  try {
    const pool = obtenerPool();
    const res = await pool.query(
      `SELECT id, badge_superior, eyebrow, titulo_principal, subtitulo,
              chip_izquierdo, chip_central_sufijo, chip_derecho,
              texto_boton, texto_ayuda_boton, actualizado_en
       FROM configuracion_portada
       WHERE id = 1
       LIMIT 1`
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Configuración de portada no encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json(res.rows[0]);
  } catch (error) {
    console.error("Error GET /api/angostura/portada:", error);
    return NextResponse.json(
      { error: "Error leyendo configuración de portada." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const sesion = await autorizado(request);
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Cuerpo inválido." }, { status: 400 });
  }

  try {
    const pool = obtenerPool();
    const res = await pool.query(
      `UPDATE configuracion_portada
       SET badge_superior = $1,
           eyebrow = $2,
           titulo_principal = $3,
           subtitulo = $4,
           chip_izquierdo = $5,
           chip_central_sufijo = $6,
           chip_derecho = $7,
           texto_boton = $8,
           texto_ayuda_boton = $9,
           actualizado_en = NOW()
       WHERE id = 1
       RETURNING *`,
      [
        String(body.badge_superior ?? "").trim(),
        String(body.eyebrow ?? "").trim(),
        String(body.titulo_principal ?? "").trim(),
        String(body.subtitulo ?? "").trim(),
        String(body.chip_izquierdo ?? "").trim(),
        String(body.chip_central_sufijo ?? "").trim(),
        String(body.chip_derecho ?? "").trim(),
        String(body.texto_boton ?? "").trim(),
        String(body.texto_ayuda_boton ?? "").trim(),
      ]
    );

    return NextResponse.json({ ok: true, portada: res.rows[0] });
  } catch (error) {
    console.error("Error PUT /api/angostura/portada:", error);
    return NextResponse.json(
      { error: "Error guardando configuración de portada." },
      { status: 500 }
    );
  }
}
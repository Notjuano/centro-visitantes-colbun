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
      `SELECT * FROM etiqueta_mapa ORDER BY orden ASC, id_etiqueta ASC`
    );
    return NextResponse.json(res.rows);
  } catch (error) {
    console.error("Error GET /api/angostura/etiquetas:", error);
    return NextResponse.json(
      { error: "Error leyendo etiquetas del mapa." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const sesion = await autorizado(request);
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id_etiqueta?: number;
    codigo?: string;
    texto?: string;
    tipo?: string;
    lat?: number;
    lng?: number;
    rotacion?: number;
    color_hex?: string;
    tamano?: string;
    activa?: boolean;
    orden?: number;
  } | null;

  const texto = body?.texto?.trim() ?? "";
  if (!texto) {
    return NextResponse.json(
      { error: "El texto de la etiqueta es obligatorio." },
      { status: 400 }
    );
  }

  const tipo = body?.tipo?.trim() || "otro";
  const lat = Number(body?.lat ?? -37.756);
  const lng = Number(body?.lng ?? -71.975);
  const rotacion = Number(body?.rotacion ?? 0);
  const color_hex = body?.color_hex?.trim() || "#e2e8f0";
  const tamano = body?.tamano?.trim() || "md";
  const activa = body?.activa !== false;
  const orden = Number(body?.orden ?? 0);

  try {
    const pool = obtenerPool();

    if (body?.id_etiqueta) {
      const res = await pool.query(
        `UPDATE etiqueta_mapa
         SET texto = $1,
             tipo = $2,
             lat = $3,
             lng = $4,
             rotacion = $5,
             color_hex = $6,
             tamano = $7,
             activa = $8,
             orden = $9
         WHERE id_etiqueta = $10
         RETURNING *`,
        [texto, tipo, lat, lng, rotacion, color_hex, tamano, activa, orden, Number(body.id_etiqueta)]
      );

      if (res.rows.length === 0) {
        return NextResponse.json({ error: "Etiqueta no encontrada." }, { status: 404 });
      }

      return NextResponse.json({ ok: true, etiqueta: res.rows[0] });
    }

    const codigoBase = String(body?.codigo || texto)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const codigo = `${codigoBase || "etiqueta"}-${Date.now().toString(36).slice(-4)}`.slice(0, 80);

    const res = await pool.query(
      `INSERT INTO etiqueta_mapa
        (codigo, texto, tipo, lat, lng, rotacion, color_hex, tamano, activa, orden)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [codigo, texto, tipo, lat, lng, rotacion, color_hex, tamano, activa, orden]
    );

    return NextResponse.json({ ok: true, etiqueta: res.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Error POST /api/angostura/etiquetas:", error);
    return NextResponse.json(
      { error: "Error guardando etiqueta en PostgreSQL." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const sesion = await autorizado(request);
  if (!sesion) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));

  if (!id || Number.isNaN(id)) {
    return NextResponse.json({ error: "Falta el id de la etiqueta." }, { status: 400 });
  }

  try {
    const pool = obtenerPool();
    await pool.query(`DELETE FROM etiqueta_mapa WHERE id_etiqueta = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error DELETE /api/angostura/etiquetas:", error);
    return NextResponse.json({ error: "Error eliminando etiqueta." }, { status: 500 });
  }
}
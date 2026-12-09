/**
 * GET  /api/angostura  → devuelve HitoGeoJSON desde la BD (sin auth)
 * POST /api/angostura  → crea o edita un HitoFeature (requiere JWT)
 */
import { NextResponse } from "next/server";
import { leerBearer, verificarJwt } from "@/lib/auth";
import {
  listarHitosAngostura,
  upsertHitoAngostura,
} from "@/lib/persistenciaAngostura";
import { HITOS_ANGOSTURA_MOCK } from "@/data/hitosAngostura";
import type { HitoFeature } from "@/data/hitosAngostura";

export const runtime = "nodejs";

export async function GET() {
  try {
    const coleccion = await listarHitosAngostura();
    // Si la BD está vacía, devuelve el mock para que el mapa nunca quede en blanco
    if (coleccion.features.length === 0) {
      return NextResponse.json(HITOS_ANGOSTURA_MOCK, {
        headers: { "Cache-Control": "no-store" },
      });
    }
    return NextResponse.json(coleccion, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    // BD no disponible: fallback al mock
    return NextResponse.json(HITOS_ANGOSTURA_MOCK, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function POST(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token || !(await verificarJwt(token))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const feature = (await request.json()) as HitoFeature;
  if (!feature?.properties?.id_hito || !feature?.properties?.titulo) {
    return NextResponse.json({ error: "Faltan campos obligatorios." }, { status: 400 });
  }

  await upsertHitoAngostura(feature);
  return NextResponse.json({ ok: true }, { status: 201 });
}

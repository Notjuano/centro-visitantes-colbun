/**
 * DELETE /api/angostura/[id]  → deshabilita un hito (requiere JWT)
 */
import { NextResponse } from "next/server";
import { leerBearer, verificarJwt } from "@/lib/auth";
import { deshabilitarHitoAngostura } from "@/lib/persistenciaAngostura";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token || !(await verificarJwt(token))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ok = await deshabilitarHitoAngostura(params.id);
  if (!ok) {
    return NextResponse.json({ error: "Hito no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

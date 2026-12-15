import { NextResponse } from "next/server";
import { consultar } from "@/lib/conexion";
import { leerBearer, verificarJwt } from "@/lib/auth";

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

    // Soft delete: marcar visible = FALSE
    await consultar(
      `UPDATE hito_angostura SET visible = FALSE, fecha_actualizacion = NOW() WHERE id_hito = $1`,
      [id]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error eliminando hito Angostura:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
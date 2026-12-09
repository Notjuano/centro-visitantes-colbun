/**
 * CU-04: POST /api/auth/login
 * Verifica correo/contraseña, emite JWT en cookie httpOnly y deja trazabilidad.
 */
import { NextResponse } from "next/server";
import { credencialesValidas, emitirJwt } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const cuerpo = (await request.json().catch(() => null)) as {
    correo?: string;
    password?: string;
  } | null;

  const correo = cuerpo?.correo?.trim() ?? "";
  const password = cuerpo?.password ?? "";

  if (!correo || !password) {
    return NextResponse.json(
      { error: "Ingresa tu correo institucional y contraseña." },
      { status: 400 }
    );
  }

  if (!credencialesValidas(correo, password)) {
    return NextResponse.json(
      { error: "Credenciales incorrectas o cuenta desactivada." },
      { status: 401 }
    );
  }

  const sesion = {
    sub: "admin-local",
    correo: correo.toLowerCase(),
    rol: "ADMIN" as const,
    nombre: "Administrador Angostura",
  };

  const token = await emitirJwt(sesion);
  const expira = new Date(Date.now() + 8 * 60 * 60 * 1000);

  const respuesta = NextResponse.json({
    token,
    correo: sesion.correo,
    nombre: sesion.nombre,
    rol: sesion.rol,
    fecha_expiracion: expira.toISOString(),
    ip_origen: request.headers.get("x-forwarded-for") || "lan",
  });

  respuesta.cookies.set("angostura_token", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
    secure: process.env.NODE_ENV === "production",
  });

  return respuesta;
}
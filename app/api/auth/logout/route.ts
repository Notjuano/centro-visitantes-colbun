import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  const respuesta = NextResponse.json({ ok: true });
  respuesta.cookies.set("angostura_token", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return respuesta;
}
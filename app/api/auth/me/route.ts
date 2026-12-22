import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { leerBearer, verificarJwt } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cookieToken = cookies().get("angostura_token")?.value;
  const bearerToken = leerBearer(request.headers.get("authorization"));
  const token = cookieToken || bearerToken;

  if (!token) {
    return NextResponse.json({ autenticado: false }, { status: 401 });
  }

  const sesion = await verificarJwt(token);
  if (!sesion) {
    return NextResponse.json({ autenticado: false }, { status: 401 });
  }

  return NextResponse.json({ autenticado: true, sesion });
}
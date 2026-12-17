/**
 * CU-04: POST /api/auth/login
 * Verifica correo/contraseña contra PostgreSQL (usuario + rol),
 * emite JWT en cookie httpOnly y registra trazabilidad en sesion_auditoria.
 */
import { NextResponse } from "next/server";
import { emitirJwt } from "@/lib/auth";
import { obtenerPool } from "@/lib/conexion";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const cuerpo = (await request.json().catch(() => null)) as {
    correo?: string;
    password?: string;
  } | null;

  const correo = cuerpo?.correo?.trim().toLowerCase() ?? "";
  const password = cuerpo?.password ?? "";

  if (!correo || !password) {
    return NextResponse.json(
      { error: "Ingresa tu correo institucional y contraseña." },
      { status: 400 }
    );
  }

try {
    const pool = obtenerPool();

    const resultado = await pool.query<{
      id_usuario: string;
      nombre: string;
      correo: string;
      nombre_rol: "ADMIN" | "GUIA";
    }>(

      `
      SELECT
        u.id_usuario,
        u.nombre,
        u.correo,
        r.nombre_rol
      FROM usuario u
      INNER JOIN rol r ON r.id_rol = u.id_rol
      WHERE LOWER(u.correo) = $1
        AND u.estado_activo = TRUE
        AND u.password_hash = crypt($2, u.password_hash)
      LIMIT 1
      `,
      [correo, password]
    );

    const usuario = resultado.rows[0];

    if (!usuario) {
      return NextResponse.json(
        { error: "Credenciales incorrectas o cuenta desactivada." },
        { status: 401 }
      );
    }

    const sesion = {
      sub: usuario.id_usuario,
      correo: usuario.correo,
      rol: usuario.nombre_rol,
      nombre: usuario.nombre,
    };

    const token = await emitirJwt(sesion);
    const expira = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const ipOrigen = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const userAgent = request.headers.get("user-agent")?.slice(0, 255) || null;

    // Registrar auditoría de inicio de sesión
    await pool.query(
      `
      INSERT INTO sesion_auditoria (ip_origen, user_agent, fecha_expiracion, id_usuario)
      VALUES ($1, $2, $3, $4)
      `,
      [ipOrigen, userAgent, expira, usuario.id_usuario]
    );

    const respuesta = NextResponse.json({
      token,
      correo: sesion.correo,
      nombre: sesion.nombre,
      rol: sesion.rol,
      fecha_expiracion: expira.toISOString(),
      ip_origen: ipOrigen,
    });

    respuesta.cookies.set("angostura_token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 8 * 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });

    return respuesta;
  } catch (error) {
    console.error("Error en POST /api/auth/login:", error);
    return NextResponse.json(
      { error: "Error al conectar con la base de datos de autenticación." },
      { status: 500 }
    );
  }
}
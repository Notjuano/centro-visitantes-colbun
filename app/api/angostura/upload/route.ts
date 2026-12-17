import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { leerBearer, verificarJwt } from "@/lib/auth";

export const runtime = "nodejs";

const MAX_BYTES_IMAGEN = 10 * 1024 * 1024; // 10 MB
const MAX_BYTES_AUDIO = 25 * 1024 * 1024; // 25 MB

const EXTENSIONES_IMAGEN = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const EXTENSIONES_AUDIO = new Set([".mp3", ".wav", ".ogg", ".m4a", ".webm"]);

export async function POST(request: Request) {
  const token = leerBearer(request.headers.get("authorization"));
  if (!token || !(await verificarJwt(token))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const esAudio = formData.get("tipo") === "audio";
    const carpeta = esAudio ? "audios" : "imagenes";

    if (!file) {
      return NextResponse.json(
        { error: "No se recibió ningún archivo" },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    const limite = esAudio ? MAX_BYTES_AUDIO : MAX_BYTES_IMAGEN;

    if (file.size === 0) {
      return NextResponse.json(
        { error: "El archivo está vacío" },
        { status: 400 }
      );
    }

    if (file.size > limite) {
      const mb = Math.round(limite / (1024 * 1024));
      return NextResponse.json(
        { error: `El archivo supera el límite máximo de ${mb} MB` },
        { status: 413 }
      );
    }

    if (esAudio) {
      if (!file.type.startsWith("audio/") || !EXTENSIONES_AUDIO.has(ext)) {
        return NextResponse.json(
          { error: "Formato de audio no permitido (usa MP3, WAV, OGG o M4A)" },
          { status: 400 }
        );
      }
    } else {
      if (!file.type.startsWith("image/") || !EXTENSIONES_IMAGEN.has(ext)) {
        return NextResponse.json(
          { error: "Formato de imagen no permitido (usa JPG, PNG o WebP)" },
          { status: 400 }
        );
      }
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const nombreLimpio = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const nombreFinal = `${Date.now()}-${nombreLimpio}`;

    const carpetaDestino = path.join(process.cwd(), "public", "uploads", carpeta);
    await mkdir(carpetaDestino, { recursive: true });
    await writeFile(path.join(carpetaDestino, nombreFinal), buffer);

    return NextResponse.json({ url: `/uploads/${carpeta}/${nombreFinal}` });
  } catch (error) {
    console.error("Error subiendo archivo:", error);
    return NextResponse.json(
      { error: "No se pudo guardar el archivo" },
      { status: 500 }
    );
  }
}
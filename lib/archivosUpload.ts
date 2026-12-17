import { unlink } from "fs/promises";
import path from "path";

const CARPETA_UPLOADS = path.resolve(process.cwd(), "public", "uploads");

export async function eliminarArchivoUpload(url?: string | null) {
  if (!url || !url.startsWith("/uploads/")) return;

  // Ignora URLs externas o rutas fuera de public/uploads
  const rutaRelativa = url.replace(/^\/uploads\//, "");
  const rutaAbsoluta = path.resolve(CARPETA_UPLOADS, rutaRelativa);

  if (!rutaAbsoluta.startsWith(CARPETA_UPLOADS + path.sep)) return;

  try {
    await unlink(rutaAbsoluta);
  } catch (err: unknown) {
    // Si el archivo ya no existe en disco, no rompe el flujo
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("Error eliminando archivo físico:", rutaAbsoluta, err);
    }
  }
}
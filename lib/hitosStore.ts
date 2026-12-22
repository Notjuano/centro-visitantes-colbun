import {
  HITOS_ANGOSTURA_MOCK,
  type HitoFeature,
  type CategoriaHito,
} from "@/data/hitosAngostura";
import type { PuntoInteres } from "@/lib/mapa";

export interface CategoriaItem {
  id: string;
  nombre: string;
  color_hex: string;
  icono: string;
}

export interface HitoExtendido extends Omit<HitoFeature, "properties"> {
  properties: Omit<HitoFeature["properties"], "categoria"> & {
    categoria: string;
    estado_ruta?: string;
    audio_url?: string;
    audio_titulo?: string;
    imagenes?: ImagenGaleria[]; 
  };
}

export interface ConfigMapa {
  subtitulo: string;
  tituloPrincipal: string;
}

const STORAGE_HITOS = "angostura_hitos_v2";
const STORAGE_CATEGORIAS = "angostura_categorias_v2";
const STORAGE_CONFIG = "angostura_config_v2";

export const CATEGORIAS_BASE: CategoriaItem[] = [
  { id: "cat-energetica", nombre: "Energética", color_hex: "#3B82F6", icono: "⚡" },
  { id: "cat-turistica", nombre: "Turística", color_hex: "#F59E0B", icono: "🏛️" },
  { id: "cat-ecologica", nombre: "Ecológica", color_hex: "#10B981", icono: "🌿" },
  { id: "cat-historica", nombre: "Histórica", color_hex: "#A855F7", icono: "⛩️" },
];

export const CONFIG_MAPA_BASE: ConfigMapa = {
  subtitulo: "Colbún S.A. • Destino Biobío",
  tituloPrincipal: "Parque Angostura",
};

export interface ImagenGaleria {
  url: string;
  titulo: string;
  descripcion: string;
  audio_url?: string;
}

function emitirActualizacion() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("hitos-actualizados"));
  }
}

function normalizarImagenes(raw: unknown): ImagenGaleria[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    if (typeof item === "string") {
      return {
        url: item,
        titulo: `Registro fotográfico ${String(idx + 1).padStart(2, "0")}`,
        descripcion: "",
        audio_url: "",
      };
    }
    const obj = item as Partial<ImagenGaleria>;
    return {
      url: obj?.url || "",
      titulo: obj?.titulo || "",
      descripcion: obj?.descripcion || "",
      audio_url: obj?.audio_url || "",
    };
  });
}


// --- HITOS ---
export function obtenerHitos(): HitoExtendido[] {
  if (typeof window === "undefined") {
    return HITOS_ANGOSTURA_MOCK.features as HitoExtendido[];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_HITOS);
    if (!raw) return HITOS_ANGOSTURA_MOCK.features as HitoExtendido[];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : (HITOS_ANGOSTURA_MOCK.features as HitoExtendido[]);
  } catch {
    return HITOS_ANGOSTURA_MOCK.features as HitoExtendido[];
  }
}


export function guardarHitos(hitos: HitoExtendido[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_HITOS, JSON.stringify(hitos));
    emitirActualizacion();
  } catch {
    alert(
      "Se alcanzó el límite de almacenamiento de Imagenes"
    );
  }
}

// --- CATEGORÍAS ---
export function obtenerCategorias(): CategoriaItem[] {
  if (typeof window === "undefined") return CATEGORIAS_BASE;
  try {
    const raw = window.localStorage.getItem(STORAGE_CATEGORIAS);
    if (!raw) return CATEGORIAS_BASE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : CATEGORIAS_BASE;
  } catch {
    return CATEGORIAS_BASE;
  }
}

export function guardarCategorias(categorias: CategoriaItem[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_CATEGORIAS, JSON.stringify(categorias));
  emitirActualizacion();
}

// --- CONFIGURACIÓN GENERAL DEL MAPA ---
export function obtenerConfigMapa(): ConfigMapa {
  if (typeof window === "undefined") return CONFIG_MAPA_BASE;
  try {
    const raw = window.localStorage.getItem(STORAGE_CONFIG);
    if (!raw) return CONFIG_MAPA_BASE;
    return { ...CONFIG_MAPA_BASE, ...JSON.parse(raw) };
  } catch {
    return CONFIG_MAPA_BASE;
  }
}

export function guardarConfigMapa(config: ConfigMapa): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_CONFIG, JSON.stringify(config));
  emitirActualizacion();
}

// --- RESTAURAR TODO ---
export function restaurarTodoOriginal() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_HITOS);
    window.localStorage.removeItem(STORAGE_CATEGORIAS);
    window.localStorage.removeItem(STORAGE_CONFIG);
    emitirActualizacion();
  }
}

// --- COMPRESOR DE IMÁGENES LOCALES (Para que funcione 100% offline mañana) ---
export function procesarImagenArchivo(file: File, maxAncho = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const escala = Math.min(1, maxAncho / img.width);
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("No se pudo procesar la imagen"));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = () => reject(new Error("Archivo de imagen inválido"));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Error leyendo el archivo"));
    reader.readAsDataURL(file);
  });
}

// --- CARGA DESDE BASE DE DATOS vía API ---

/**
 * Obtiene (y cachea en sessionStorage) un JWT de la API usando las
 * credenciales del backoffice. Devuelve null si la API no está disponible.
 */
async function obtenerTokenAdmin(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const cached = window.sessionStorage.getItem("api_jwt_angostura");
  if (cached) return cached;

  try {
    const respuesta = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        correo: "admin@angostura.local",
        password: "Angostura2026!",
      }),
    });
    if (!respuesta.ok) return null;
    const datos = await respuesta.json() as { token?: string };
    if (!datos.token) return null;
    window.sessionStorage.setItem("api_jwt_angostura", datos.token);
    return datos.token;
  } catch {
    return null;
  }
}

/**
 * Convierte un PuntoInteres (formato lib/mapa.ts / API) al formato
 * HitoExtendido que consume MapaTerritorial.
 * Los campos que la BD no guarda (sector, modelo_3d) quedan con
 * valores por defecto para no romper el render.
 */
function puntoAHitoExtendido(punto: PuntoInteres, index: number): HitoExtendido {
  const id = punto.id || `hito-${String(index + 1).padStart(2, "0")}`;

  const imagenes: ImagenGaleria[] = punto.imagenesCompletas && punto.imagenesCompletas.length > 0
    ? punto.imagenesCompletas
    : (punto.imagen
        ? [{ url: punto.imagen, titulo: punto.titulo, descripcion: punto.resumen }]
        : []
      ).concat(
        (punto.galeria ?? [])
          .filter((url) => url !== punto.imagen)
          .map((url) => ({ url, titulo: punto.titulo, descripcion: "" }))
      );

  return {
    type: "Feature",
    properties: {
      id_hito: id,
      titulo: punto.titulo,
      sector: (punto.sector ?? punto.lugar ?? "Quilaco") as HitoFeature["properties"]["sector"],
      categoria: (punto.capa as CategoriaHito) ?? "Turística",
      color_hex: punto.color,
      icono: punto.icono,
      descripcion_corta: punto.resumen,
      contenido_didactico: punto.contenido,
      horario_acceso: punto.horarioAcceso ?? "",
      estado_ruta: punto.estadoRuta ?? "Habilitado Todo el Año",
      audio_url: punto.audioUrl || undefined,
      audio_titulo: punto.audioTitulo || undefined,
      modelo_3d: punto.modelo3d || undefined,
      imagenes,
    },
    geometry: {
      type: "Point",
      coordinates: [punto.longitud, punto.latitud],
    },
  };
}

/**
 * Convierte un HitoExtendido al formato PuntoInteres que espera la API.
 */
function hitoExtendidoAPunto(hito: HitoExtendido): PuntoInteres {
  const p = hito.properties;
  const [longitud, latitud] = hito.geometry.coordinates;

  // Mapea la categoría de Angostura al codigo_identificador de capa_tematica.
  // Las categorías Energética/Turística/Ecológica/Histórica se insertaron en 003.sql
  // con ese mismo nombre como codigo_identificador.
  const capaValida = (p.categoria?.toLowerCase() as PuntoInteres["capa"]) ?? "agua";

  return {
    id: p.id_hito,
    titulo: p.titulo,
    resumen: p.descripcion_corta,
    contenido: p.contenido_didactico,
    capa: capaValida,
    lugar: p.sector ?? "",
    latitud,
    longitud,
    icono: p.icono as PuntoInteres["icono"],
    color: p.color_hex,
    imagen: p.imagenes?.[0]?.url ?? "",
    galeria: (p.imagenes ?? []).map((img) => img.url),
    audioUrl: p.audio_url ?? "",
    duracionAudio: "",
    // Campos extra
    sector: p.sector,
    horarioAcceso: p.horario_acceso,
    estadoRuta: p.estado_ruta,
    audioTitulo: p.audio_titulo,
    modelo3d: p.modelo_3d,
    imagenesCompletas: (p.imagenes ?? []).map((img) => ({
      url: img.url,
      titulo: img.titulo ?? "",
      descripcion: img.descripcion ?? "",
      audio_url: img.audio_url ?? "",
    })),
  };
}

/**
 * Llama a /api/territorio/geojson, convierte los datos al formato
 * HitoExtendido y los persiste en localStorage para que el mapa los
 * consuma inmediatamente. Si la API falla o devuelve hitos fuera del
 * área del embalse Angostura, deja el estado intacto.
 */
export async function cargarHitosDesdeAPI(): Promise<void> {
  try {
    const respuesta = await fetch("/api/territorio/geojson", { cache: "no-store" });
    if (!respuesta.ok) return;

    const coleccion = await respuesta.json() as {
      type: string;
      features: Array<{ type: string; geometry: { type: string; coordinates: [number, number] }; properties: PuntoInteres }>;
    };

    if (!Array.isArray(coleccion.features) || coleccion.features.length === 0) return;

    // Filtra solo hitos dentro del área geográfica del embalse Angostura.
    // Coordenadas fuera de este rango pertenecen a otra fuente (mapa satelital)
    // y no deben sobreescribir el mock del mapa 3D.
    const dentroDeAngostura = coleccion.features.filter((f) => {
      const lon = f.properties.longitud;
      const lat = f.properties.latitud;
      return lon >= -72.01 && lon <= -71.94 && lat >= -37.78 && lat <= -37.73;
    });

    if (dentroDeAngostura.length === 0) return;

    const hitos: HitoExtendido[] = dentroDeAngostura.map((feature, i) =>
      puntoAHitoExtendido(feature.properties, i)
    );

    guardarHitos(hitos);
  } catch {
    // La API no está disponible (modo offline / primera carga): se usa el mock.
  }
}

/**
 * Llama a /api/angostura/geojson (tabla hito_angostura), convierte los datos
 * al formato HitoExtendido y los persiste en localStorage.
 * Usado por el backoffice para sincronizar el listado con la BD real.
 */
export async function cargarHitosAngosturaDesdeAPI(): Promise<void> {
  try {
    const respuesta = await fetch("/api/angostura/geojson", { cache: "no-store" });
    if (!respuesta.ok) return;

    const coleccion = await respuesta.json() as {
      type: string;
      features: Array<{
        type: string;
        geometry: { type: string; coordinates: [number, number] };
        properties: {
          id_hito: string;
          titulo: string;
          sector: string;
          categoria: string;
          color_hex: string;
          icono: string;
          descripcion_corta: string;
          contenido_didactico: string;
          horario_acceso: string;
          estado_ruta: string;
          modelo_3d?: string;
          audio_url?: string;
          audio_titulo?: string;
          imagenes?: Array<{ url: string; titulo: string; descripcion: string; audio_url: string }>;
        };
      }>;
    };

    if (!Array.isArray(coleccion.features) || coleccion.features.length === 0) return;

    const hitos: HitoExtendido[] = coleccion.features.map((feature) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: feature.geometry.coordinates },
      properties: {
        ...feature.properties,
        sector: feature.properties.sector as HitoExtendido["properties"]["sector"],
        categoria: feature.properties.categoria,
        imagenes: feature.properties.imagenes || [],
      },
    }));

    guardarHitos(hitos);
  } catch {
    // La API no está disponible: se mantiene lo que haya en localStorage.
  }
}

/**
 * Envía un hito creado o editado a la API (upsert en PostgreSQL tabla hito_angostura).
 * Se llama en segundo plano: si falla, el localStorage ya tiene los datos.
 */
export async function sincronizarHitoConBD(hito: HitoExtendido): Promise<void> {
  try {
    const token = await obtenerTokenAdmin();
    if (!token) return;
    const p = hito.properties;
    const [longitud, latitud] = hito.geometry.coordinates;

    await fetch("/api/angostura/hitos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        id_hito: p.id_hito,
        titulo: p.titulo,
        sector: p.sector,
        categoria: p.categoria,
        color_hex: p.color_hex,
        icono: p.icono,
        descripcion_corta: p.descripcion_corta,
        contenido_didactico: p.contenido_didactico,
        horario_acceso: p.horario_acceso,
        estado_ruta: p.estado_ruta,
        longitud,
        latitud,
        modelo_3d: p.modelo_3d || null,
        audio_url: p.audio_url || null,
        audio_titulo: p.audio_titulo || null,
        imagenes: p.imagenes || [],
      }),
    });
  } catch {
    // Fallo silencioso: el dato ya está en localStorage.
  }
}

/**
 * Marca el hito como no visible en la BD (soft-delete en hito_angostura).
 * Se llama en segundo plano: si falla, el localStorage ya lo eliminó.
 */
export async function eliminarHitoDeBD(id: string): Promise<void> {
  try {
    const token = await obtenerTokenAdmin();
    if (!token) return;
    await fetch(`/api/angostura/hitos/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Fallo silencioso.
  }
}

// --- Convertir audios locales a formato reproducible (con límite de 4 MB para no llenar el localStorage) ---
export function procesarAudioArchivo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 4 * 1024 * 1024) {
      reject(new Error("El audio supera los 4 MB. Usa un MP3 más liviano o un enlace URL."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("No se pudo leer el archivo de audio."));
    };
    reader.onerror = () => reject(new Error("Error al cargar el audio."));
    reader.readAsDataURL(file);
  });
}

// --- CATEGORÍAS EN BASE DE DATOS (tabla capa_tematica) ---
export async function cargarCategoriasDesdeAPI(): Promise<CategoriaItem[]> {
  try {
    const respuesta = await fetch("/api/angostura/categorias", { cache: "no-store" });
    if (!respuesta.ok) return obtenerCategorias();
    const datos = (await respuesta.json()) as CategoriaItem[];
    if (Array.isArray(datos) && datos.length > 0) {
      guardarCategorias(datos);
      return datos;
    }
    return obtenerCategorias();
  } catch {
    return obtenerCategorias();
  }
}

export async function sincronizarCategoriaConBD(categoria: CategoriaItem): Promise<void> {
  try {
    const token =
      (typeof window !== "undefined" ? window.sessionStorage.getItem("angostura_jwt") : null) ||
      (await obtenerTokenAdmin());
    if (!token) return;

    await fetch("/api/angostura/categorias", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(categoria),
    });
  } catch {
    // Fallo silencioso: el dato ya está en localStorage.
  }
}

export async function eliminarCategoriaDeBD(id: string): Promise<void> {
  try {
    const token =
      (typeof window !== "undefined" ? window.sessionStorage.getItem("angostura_jwt") : null) ||
      (await obtenerTokenAdmin());
    if (!token) return;

    await fetch(`/api/angostura/categorias?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Fallo silencioso.
  }
}

export async function subirArchivoServidor(
  file: File,
  tipo: "imagen" | "audio"
): Promise<string> {
  const token = window.sessionStorage.getItem("angostura_jwt") || "";
  const formData = new FormData();
  formData.append("file", file);
  formData.append("tipo", tipo);

  const res = await fetch("/api/angostura/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Error al subir el archivo al servidor.");
  }

  const data = await res.json();
  return data.url; // ej: "/uploads/audios/1734...-relato.mp3"
}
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
 * Convierte un PuntoInteres (formato lib/mapa.ts / API) al formato
 * HitoExtendido que consume MapaTerritorial.
 * Los campos que la BD no guarda (sector, modelo_3d) quedan con
 * valores por defecto para no romper el render.
 */
function puntoAHitoExtendido(punto: PuntoInteres, index: number): HitoExtendido {
  const id = punto.id || `hito-${String(index + 1).padStart(2, "0")}`;
  return {
    type: "Feature",
    properties: {
      id_hito: id,
      titulo: punto.titulo,
      sector: (punto.lugar as HitoFeature["properties"]["sector"]) ?? "Quilaco",
      categoria: punto.capa as CategoriaHito,
      color_hex: punto.color,
      icono: punto.icono,
      descripcion_corta: punto.resumen,
      contenido_didactico: punto.contenido,
      horario_acceso: "",
      audio_url: punto.audioUrl || undefined,
      imagenes: [
        ...(punto.imagen ? [{ url: punto.imagen, titulo: punto.titulo, descripcion: punto.resumen }] : []),
        ...((punto.galeria ?? [])
          .filter((url) => url !== punto.imagen)
          .map((url) => ({ url, titulo: punto.titulo, descripcion: "" }))),
      ],
    },
    geometry: {
      type: "Point",
      coordinates: [punto.longitud, punto.latitud],
    },
  };
}

/**
 * Llama a /api/territorio/geojson, convierte los datos al formato
 * HitoExtendido y los persiste en localStorage para que el mapa los
 * consuma inmediatamente. Si la API falla, deja el estado intacto.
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

    const hitos: HitoExtendido[] = coleccion.features.map((feature, i) =>
      puntoAHitoExtendido(feature.properties, i)
    );

    guardarHitos(hitos);
  } catch {
    // La API no está disponible (modo offline / primera carga): se usa el mock.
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
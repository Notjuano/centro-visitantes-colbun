export interface ConfiguracionPortada {
  id: number;
  badge_superior: string;
  eyebrow: string;
  titulo_principal: string;
  subtitulo: string;
  chip_izquierdo: string;
  chip_central_sufijo: string;
  chip_derecho: string;
  texto_boton: string;
  texto_ayuda_boton: string;
  actualizado_en?: string;
}

export interface EtiquetaMapa {
  id_etiqueta: number;
  codigo: string;
  texto: string;
  tipo: "rio" | "montana" | "comuna" | "sector" | "camino" | "otro" | string;
  lat: number;
  lng: number;
  rotacion: number;
  color_hex: string;
  tamano: "sm" | "md" | "lg" | string;
  activa: boolean;
  orden: number;
  actualizado_en?: string;
}

export const PORTADA_DEFAULT: ConfiguracionPortada = {
  id: 1,
  badge_superior: "COLBÚN S.A. • CENTRO DE VISITANTES",
  eyebrow: "EXPLORA Y DESCUBRE",
  titulo_principal: "ANGOSTURA",
  subtitulo: "DEL BIOBÍO",
  chip_izquierdo: "MAPA INTERACTIVO 3D",
  chip_central_sufijo: "HITOS TERRITORIALES",
  chip_derecho: "QUILACO Y SANTA BÁRBARA",
  texto_boton: "COMIENZA A EXPLORAR",
  texto_ayuda_boton: "TOCA PARA INICIAR EL RECORRIDO",
};
-- =============================================================================
-- 004 · Tabla dedicada para los hitos del mapa 3D de Angostura.
-- Guarda exactamente los campos de HitoFeature (data/hitosAngostura.ts)
-- sin transformaciones ni joins complejos.
-- Ejecutar después de 001, 002 y 003.
-- =============================================================================

CREATE TABLE IF NOT EXISTS hito_angostura (
  id_hito          VARCHAR(60)  PRIMARY KEY,          -- ej: "hito-01"
  titulo           VARCHAR(120) NOT NULL,
  sector           VARCHAR(60)  NOT NULL DEFAULT 'Quilaco',
  categoria        VARCHAR(40)  NOT NULL,              -- Energética | Turística | Ecológica | Histórica
  color_hex        VARCHAR(7)   NOT NULL DEFAULT '#F59E0B',
  icono            VARCHAR(30)  NOT NULL DEFAULT '📍',
  descripcion_corta TEXT        NOT NULL DEFAULT '',
  contenido_didactico TEXT      NOT NULL DEFAULT '',
  horario_acceso   VARCHAR(120) NOT NULL DEFAULT 'Acceso Libre',
  estado_ruta      VARCHAR(80)  NOT NULL DEFAULT 'Habilitado Todo el Año',
  longitud         DECIMAL(11,8) NOT NULL,
  latitud          DECIMAL(10,8) NOT NULL,
  modelo_3d        VARCHAR(255),
  audio_url        VARCHAR(255),
  audio_titulo     VARCHAR(120),
  visible          BOOLEAN      NOT NULL DEFAULT TRUE,
  fecha_creacion   TIMESTAMP    NOT NULL DEFAULT NOW(),
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Tabla para las imágenes de galería de cada hito
CREATE TABLE IF NOT EXISTS hito_angostura_imagen (
  id               SERIAL       PRIMARY KEY,
  id_hito          VARCHAR(60)  NOT NULL REFERENCES hito_angostura(id_hito) ON DELETE CASCADE,
  url              VARCHAR(255) NOT NULL,
  titulo           VARCHAR(120) NOT NULL DEFAULT '',
  descripcion      TEXT         NOT NULL DEFAULT '',
  audio_url        VARCHAR(255) NOT NULL DEFAULT '',
  orden            SMALLINT     NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_hito_angostura_imagen_hito ON hito_angostura_imagen(id_hito, orden);

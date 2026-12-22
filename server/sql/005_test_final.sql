-- 1. Asegurar extensión para contraseñas encriptadas (bcrypt)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Crear usuario administrador para el login del Backoffice
INSERT INTO usuario (nombre, correo, password_hash, estado_activo, id_rol)
VALUES (
  'Administrador Angostura',
  'admin@angostura.local',
  crypt('Angostura2026!', gen_salt('bf', 10)),
  TRUE,
  (SELECT id_rol FROM rol WHERE nombre_rol = 'ADMIN' LIMIT 1)
)
ON CONFLICT (correo) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  estado_activo = TRUE;

-- 3. Agregar columna icono a capa_tematica
ALTER TABLE capa_tematica
ADD COLUMN IF NOT EXISTS icono VARCHAR(16) NOT NULL DEFAULT '📍';

-- 4. Eliminar posibles copias antiguas con 📍 para evitar duplicados
DELETE FROM capa_tematica
WHERE codigo_identificador IN ('Energética', 'Turística', 'Ecológica', 'Histórica');

-- 5. Insertar/actualizar las 4 categorías base del mapa
INSERT INTO capa_tematica (nombre_capa, codigo_identificador, color_hex, icono, orden_visualizacion, activa)
VALUES
  ('Energética', 'cat-energetica', '#3B82F6', '⚡', 1, TRUE),
  ('Turística',  'cat-turistica',  '#F59E0B', '🏛️', 2, TRUE),
  ('Ecológica',  'cat-ecologica',  '#10B981', '🌿', 3, TRUE),
  ('Histórica',  'cat-historica',  '#A855F7', '⛩️', 4, TRUE)
ON CONFLICT (codigo_identificador) DO UPDATE SET
  nombre_capa = EXCLUDED.nombre_capa,
  color_hex   = EXCLUDED.color_hex,
  icono       = EXCLUDED.icono,
  activa      = TRUE;

-- 6. Tabla para la portada e identidad unificada
CREATE TABLE IF NOT EXISTS configuracion_portada (
  id INTEGER PRIMARY KEY DEFAULT 1,
  badge_superior TEXT NOT NULL DEFAULT 'COLBÚN S.A. • CENTRO DE VISITANTES',
  eyebrow TEXT NOT NULL DEFAULT 'EXPLORA Y DESCUBRE',
  titulo_principal TEXT NOT NULL DEFAULT 'ANGOSTURA',
  subtitulo TEXT NOT NULL DEFAULT 'DEL BIOBÍO',
  chip_izquierdo TEXT NOT NULL DEFAULT 'Mapa Interactivo 3D',
  chip_central_sufijo TEXT NOT NULL DEFAULT 'Hitos Territoriales',
  chip_derecho TEXT NOT NULL DEFAULT 'Quilaco y Santa Bárbara',
  texto_boton TEXT NOT NULL DEFAULT 'COMIENZA A EXPLORAR',
  texto_ayuda_boton TEXT NOT NULL DEFAULT 'Toca para iniciar el recorrido',
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO configuracion_portada (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 7. Tabla para las etiquetas editables del mapa 3D
CREATE TABLE IF NOT EXISTS etiqueta_mapa (
  id_etiqueta SERIAL PRIMARY KEY,
  texto VARCHAR(120) NOT NULL,
  tipo VARCHAR(40) NOT NULL DEFAULT 'sector',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  rotacion INTEGER NOT NULL DEFAULT 0,
  color_hex VARCHAR(20) NOT NULL DEFAULT '#e2e8f0',
  tamano VARCHAR(10) NOT NULL DEFAULT 'md',
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  orden INTEGER NOT NULL DEFAULT 0
);

-- Datos base (solo si la tabla está vacía)
INSERT INTO etiqueta_mapa (texto, tipo, lat, lng, rotacion, color_hex, tamano, activa, orden)
SELECT * FROM (VALUES
  ('EMBALSE ANGOSTURA', 'rio', -37.7565, -71.9735, 0, '#ffffff', 'lg', true, 1),
  ('RÍO HUEQUECURA', 'rio', -37.7505, -71.9870, 0, '#e0f2fe', 'md', true, 2),
  ('RÍO BIOBÍO', 'rio', -37.7505, -71.9600, 0, '#e0f2fe', 'md', true, 3),
  ('PENÍNSULA SAN SEBASTIÁN', 'sector', -37.7480, -71.9745, 0, '#e2f0ea', 'sm', true, 4),
  ('COMUNA DE SANTA BÁRBARA', 'comuna', -37.7640, -71.9920, 0, '#e2f0ea', 'sm', true, 5),
  ('COMUNA DE QUILACO', 'comuna', -37.7640, -71.9700, 0, '#e2f0ea', 'sm', true, 6)
) AS datos(texto, tipo, lat, lng, rotacion, color_hex, tamano, activa, orden)
WHERE NOT EXISTS (SELECT 1 FROM etiqueta_mapa LIMIT 1);
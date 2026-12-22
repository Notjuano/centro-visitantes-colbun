-- =============================================================================
-- 003 · Campos requeridos por el backoffice (dashboard de administración).
-- Idempotente: se puede ejecutar varias veces sobre una BD ya existente.
-- Ejecutar después de 001_schema.sql y 002_contrato_api.sql.
-- =============================================================================

-- Campos nuevos en hito_territorial
ALTER TABLE hito_territorial ADD COLUMN IF NOT EXISTS sector         VARCHAR(60);
ALTER TABLE hito_territorial ADD COLUMN IF NOT EXISTS horario_acceso VARCHAR(120);
ALTER TABLE hito_territorial ADD COLUMN IF NOT EXISTS estado_ruta    VARCHAR(80);
ALTER TABLE hito_territorial ADD COLUMN IF NOT EXISTS audio_titulo   VARCHAR(120);

-- Campos nuevos en recurso_multimedia (título y descripción por imagen de galería)
ALTER TABLE recurso_multimedia ADD COLUMN IF NOT EXISTS titulo_recurso      VARCHAR(120);
ALTER TABLE recurso_multimedia ADD COLUMN IF NOT EXISTS descripcion_recurso TEXT;
ALTER TABLE recurso_multimedia ADD COLUMN IF NOT EXISTS audio_url_recurso   VARCHAR(255);

-- Categorías del mapa de Angostura (distintas a las del mapa satelital).
-- codigo_identificador debe coincidir con HitoExtendido.properties.categoria.
INSERT INTO capa_tematica (nombre_capa, codigo_identificador, color_hex, orden_visualizacion)
VALUES
  ('Energética', 'Energética', '#3B82F6', 10),
  ('Turística',  'Turística',  '#F59E0B', 11),
  ('Ecológica',  'Ecológica',  '#10B981', 12),
  ('Histórica',  'Histórica',  '#A855F7', 13)
ON CONFLICT (codigo_identificador) DO NOTHING;

-- DROP necesario porque CREATE OR REPLACE no puede cambiar tipos de columnas
-- de una vista existente.
DROP VIEW IF EXISTS v_punto_interes;

CREATE VIEW v_punto_interes AS
SELECT
  h.id_slug                                          AS id,
  h.titulo,
  h.descripcion_corta                                AS resumen,
  h.contenido_didactico                              AS contenido,
  c.codigo_identificador                             AS capa,
  COALESCE(h.lugar, h.sector, '')                    AS lugar,
  h.latitud::DOUBLE PRECISION                        AS latitud,
  h.longitud::DOUBLE PRECISION                       AS longitud,
  h.icono,
  h.color_hex                                        AS color,
  COALESCE(imagen.url_asset, '')                     AS imagen,
  COALESCE(galeria.urls, '[]'::jsonb)                AS galeria,
  COALESCE(audio.url_asset, '')                      AS "audioUrl",
  COALESCE(h.duracion_audio, '')                     AS "duracionAudio",
  -- Campos extra del backoffice
  COALESCE(h.sector, '')                             AS sector,
  COALESCE(h.horario_acceso, '')                     AS "horarioAcceso",
  COALESCE(h.estado_ruta, 'Habilitado Todo el Año')  AS "estadoRuta",
  COALESCE(h.audio_titulo, '')                       AS "audioTitulo",
  COALESCE(modelo.url_asset, '')                     AS "modelo3d",
  COALESCE(galeria_full.data, '[]'::jsonb)           AS "imagenesCompletas"
FROM hito_territorial h
JOIN capa_tematica c ON c.id_capa = h.id_capa
LEFT JOIN LATERAL (
  SELECT r.url_asset
  FROM recurso_multimedia r
  WHERE r.id_hito = h.id_hito AND r.tipo_recurso = 'IMAGEN'
  ORDER BY r.es_principal DESC, r.orden, r.id_recurso
  LIMIT 1
) imagen ON TRUE
LEFT JOIN LATERAL (
  SELECT jsonb_agg(r.url_asset ORDER BY r.es_principal DESC, r.orden, r.id_recurso) AS urls
  FROM recurso_multimedia r
  WHERE r.id_hito = h.id_hito AND r.tipo_recurso = 'IMAGEN'
) galeria ON TRUE
LEFT JOIN LATERAL (
  SELECT r.url_asset
  FROM recurso_multimedia r
  WHERE r.id_hito = h.id_hito AND r.tipo_recurso = 'AUDIO'
  ORDER BY r.es_principal DESC, r.orden, r.id_recurso
  LIMIT 1
) audio ON TRUE
LEFT JOIN LATERAL (
  SELECT r.url_asset
  FROM recurso_multimedia r
  WHERE r.id_hito = h.id_hito AND r.tipo_recurso = 'MODELO_3D'
  LIMIT 1
) modelo ON TRUE
LEFT JOIN LATERAL (
  SELECT jsonb_agg(
    jsonb_build_object(
      'url',         r.url_asset,
      'titulo',      COALESCE(r.titulo_recurso, ''),
      'descripcion', COALESCE(r.descripcion_recurso, ''),
      'audio_url',   COALESCE(r.audio_url_recurso, '')
    )
    ORDER BY r.es_principal DESC, r.orden, r.id_recurso
  ) AS data
  FROM recurso_multimedia r
  WHERE r.id_hito = h.id_hito AND r.tipo_recurso = 'IMAGEN'
) galeria_full ON TRUE
WHERE h.visible_en_sala;

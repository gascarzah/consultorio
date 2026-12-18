-- V28: opcion de menu "Métricas del dictado" (HU045), en "Administración".
-- Solo para SUPER y ADMIN: el endpoint /voz/metricas exige @authz.isSuperOrAdmin().
-- Script idempotente.

INSERT INTO menu (nombre, path, categoria, id_categoria, orden, activo)
SELECT
  'Métricas del dictado',
  'metricas-voz',
  'Administración',
  c.id_categoria,
  COALESCE((SELECT MAX(m.orden) FROM menu m WHERE m.id_categoria = c.id_categoria), 0) + 1,
  TRUE
FROM categoria_menu c
WHERE c.nombre = 'Administración'
  AND NOT EXISTS (
    SELECT 1 FROM menu m WHERE m.path = 'metricas-voz'
  );

INSERT INTO rol_menu (id_rol, id_menu)
SELECT r.id_rol, metricas.id_menu
FROM rol r
JOIN menu metricas ON metricas.path = 'metricas-voz'
WHERE UPPER(r.nombre) IN ('SUPER', 'ADMIN')
  AND COALESCE(r.activo, TRUE) = TRUE
  AND NOT EXISTS (
    SELECT 1
    FROM rol_menu x
    WHERE x.id_rol = r.id_rol
      AND x.id_menu = metricas.id_menu
  );

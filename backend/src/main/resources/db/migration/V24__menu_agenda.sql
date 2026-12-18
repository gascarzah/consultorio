-- V24: opcion de menu "Agenda" (calendario de citas con FullCalendar).
-- 1) Crea el menu si no existe, en "Gestion Medica", junto a Citas.
-- 2) La asigna a todos los roles que ya tienen "Citas" (listar-cita).
-- Script idempotente.

INSERT INTO menu (nombre, path, categoria, id_categoria, orden, activo)
SELECT
  'Agenda',
  'listar-agenda',
  'Gestión Médica',
  c.id_categoria,
  6,
  TRUE
FROM categoria_menu c
WHERE c.nombre = 'Gestión Médica'
  AND NOT EXISTS (
    SELECT 1 FROM menu m WHERE m.path = 'listar-agenda'
  );

INSERT INTO rol_menu (id_rol, id_menu)
SELECT DISTINCT rm.id_rol, agenda.id_menu
FROM rol_menu rm
JOIN menu citas ON citas.id_menu = rm.id_menu AND citas.path = 'listar-cita'
JOIN menu agenda ON agenda.path = 'listar-agenda'
JOIN rol r ON r.id_rol = rm.id_rol AND COALESCE(r.activo, TRUE) = TRUE
WHERE NOT EXISTS (
  SELECT 1
  FROM rol_menu x
  WHERE x.id_rol = rm.id_rol
    AND x.id_menu = agenda.id_menu
);

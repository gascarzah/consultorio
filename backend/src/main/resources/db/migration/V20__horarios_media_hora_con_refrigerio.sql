-- Horarios de atención: bloques de 30 minutos
-- 08:00 → 19:00, con refrigerio 13:00 → 14:00 (sin turnos).
-- Idempotente: desactiva bloques viejos que no coincidan e inserta los nuevos por empresa.

SET search_path TO consultorio, public;

-- Soft-delete de horarios activos que no pertenecen al nuevo catálogo (todas las empresas).
UPDATE horario h
SET activo = FALSE
WHERE COALESCE(h.activo, TRUE) = TRUE
  AND NOT EXISTS (
    SELECT 1
    FROM generate_series(
           TIMESTAMP '2000-01-01 08:00',
           TIMESTAMP '2000-01-01 18:30',
           INTERVAL '30 minutes'
         ) AS t(slot_start)
    WHERE (t.slot_start::time < TIME '13:00' OR t.slot_start::time >= TIME '14:00')
      AND h.descripcion = to_char(t.slot_start, 'HH24:MI')
                        || ' - '
                        || to_char(t.slot_start + INTERVAL '30 minutes', 'HH24:MI')
  );

-- Inserta el catálogo de media hora para cada empresa existente.
INSERT INTO horario (descripcion, id_empresa, activo)
SELECT
  to_char(t.slot_start, 'HH24:MI')
    || ' - '
    || to_char(t.slot_start + INTERVAL '30 minutes', 'HH24:MI') AS descripcion,
  e.id_empresa,
  TRUE
FROM empresa e
CROSS JOIN generate_series(
       TIMESTAMP '2000-01-01 08:00',
       TIMESTAMP '2000-01-01 18:30',
       INTERVAL '30 minutes'
     ) AS t(slot_start)
WHERE (t.slot_start::time < TIME '13:00' OR t.slot_start::time >= TIME '14:00')
  AND NOT EXISTS (
    SELECT 1
    FROM horario x
    WHERE x.id_empresa = e.id_empresa
      AND x.descripcion = to_char(t.slot_start, 'HH24:MI')
                        || ' - '
                        || to_char(t.slot_start + INTERVAL '30 minutes', 'HH24:MI')
  );

-- Reactiva si ya existían desactivados.
UPDATE horario h
SET activo = TRUE
WHERE h.descripcion IN (
  SELECT to_char(t.slot_start, 'HH24:MI')
           || ' - '
           || to_char(t.slot_start + INTERVAL '30 minutes', 'HH24:MI')
  FROM generate_series(
         TIMESTAMP '2000-01-01 08:00',
         TIMESTAMP '2000-01-01 18:30',
         INTERVAL '30 minutes'
       ) AS t(slot_start)
  WHERE t.slot_start::time < TIME '13:00' OR t.slot_start::time >= TIME '14:00'
);

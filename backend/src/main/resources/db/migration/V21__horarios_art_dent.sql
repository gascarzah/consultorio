-- Horarios de Art Dent: bloques de 30 minutos
-- 08:00 a 19:00, refrigerio 13:00 a 14:00 (sin turnos).
-- Idempotente. Solo la empresa cuyo nombre normalizado es "artdent".

SET search_path TO consultorio, public;

UPDATE horario h
SET activo = FALSE
WHERE h.id_empresa IN (
    SELECT e.id_empresa
    FROM empresa e
    WHERE regexp_replace(lower(e.nombre), '[^a-z]', '', 'g') = 'artdent'
  )
  AND COALESCE(h.activo, TRUE) = TRUE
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
WHERE regexp_replace(lower(e.nombre), '[^a-z]', '', 'g') = 'artdent'
  AND (t.slot_start::time < TIME '13:00' OR t.slot_start::time >= TIME '14:00')
  AND NOT EXISTS (
    SELECT 1
    FROM horario x
    WHERE x.id_empresa = e.id_empresa
      AND x.descripcion = to_char(t.slot_start, 'HH24:MI')
                        || ' - '
                        || to_char(t.slot_start + INTERVAL '30 minutes', 'HH24:MI')
  );

UPDATE horario h
SET activo = TRUE
WHERE h.id_empresa IN (
    SELECT e.id_empresa
    FROM empresa e
    WHERE regexp_replace(lower(e.nombre), '[^a-z]', '', 'g') = 'artdent'
  )
  AND h.descripcion IN (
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

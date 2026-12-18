-- V25: nombres de dia en espanol en programacion_detalle.
-- El backend los generaba con el idioma del servidor ("Wednesday"). Se normalizan segun la fecha.
-- Idempotente.

UPDATE programacion_detalle
SET dia_semana = CASE EXTRACT(ISODOW FROM fecha)::int
    WHEN 1 THEN 'Lunes'
    WHEN 2 THEN 'Martes'
    WHEN 3 THEN 'Miércoles'
    WHEN 4 THEN 'Jueves'
    WHEN 5 THEN 'Viernes'
    WHEN 6 THEN 'Sábado'
    WHEN 7 THEN 'Domingo'
  END
WHERE fecha IS NOT NULL
  AND dia_semana IS DISTINCT FROM CASE EXTRACT(ISODOW FROM fecha)::int
    WHEN 1 THEN 'Lunes'
    WHEN 2 THEN 'Martes'
    WHEN 3 THEN 'Miércoles'
    WHEN 4 THEN 'Jueves'
    WHEN 5 THEN 'Viernes'
    WHEN 6 THEN 'Sábado'
    WHEN 7 THEN 'Domingo'
  END;

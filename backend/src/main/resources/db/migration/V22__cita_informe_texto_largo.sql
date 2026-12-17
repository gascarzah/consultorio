-- El informe dictado no cabe en VARCHAR(255): el guardado fallaba y el historial quedaba vacío.
SET search_path TO consultorio, public;

ALTER TABLE cita
  ALTER COLUMN informe TYPE VARCHAR(8000);

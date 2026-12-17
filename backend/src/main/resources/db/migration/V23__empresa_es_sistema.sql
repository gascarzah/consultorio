-- V23: Marcar empresas internas (p. ej. gafah / usuario SUPER) para ocultarlas de los listados de clínicas.
ALTER TABLE empresa ADD COLUMN IF NOT EXISTS es_sistema BOOLEAN;
UPDATE empresa SET es_sistema = FALSE WHERE es_sistema IS NULL;
ALTER TABLE empresa ALTER COLUMN es_sistema SET DEFAULT FALSE;
ALTER TABLE empresa ALTER COLUMN es_sistema SET NOT NULL;

UPDATE empresa SET es_sistema = TRUE WHERE LOWER(TRIM(nombre)) = 'gafah';

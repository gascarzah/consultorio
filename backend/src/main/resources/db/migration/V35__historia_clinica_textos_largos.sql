-- Cada consulta agrega su diagnóstico a antecedentes_medicos, y el dictado puede superar 255
-- caracteres: las tres columnas pasan a TEXT, como ya lo es motivo.
ALTER TABLE historia_clinica ALTER COLUMN antecedentes_medicos TYPE TEXT;
ALTER TABLE historia_clinica ALTER COLUMN alergia TYPE TEXT;
ALTER TABLE historia_clinica ALTER COLUMN ectoscopia TYPE TEXT;

-- Métricas del dictado (HU045): tiempo de punta a punta y corrección manual.
-- tiempo_total_seg: desde que el usuario detiene la grabación hasta que el texto final llega al campo
--   (subida + backend + Whisper + respuesta), medido en el navegador.
-- caracteres_corregidos: distancia de edición (Levenshtein, por caracteres) entre el texto dictado
--   insertado y el fragmento final que quedó en el campo; caracteres_finales: longitud de ese fragmento.
-- Siguen sin guardarse audio ni texto: solo números. NULL = no se midió.

ALTER TABLE dictado_voz ADD COLUMN IF NOT EXISTS tiempo_total_seg DOUBLE PRECISION;
ALTER TABLE dictado_voz ADD COLUMN IF NOT EXISTS caracteres_corregidos INTEGER;
ALTER TABLE dictado_voz ADD COLUMN IF NOT EXISTS caracteres_finales INTEGER;

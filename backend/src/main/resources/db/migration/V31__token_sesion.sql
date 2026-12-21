-- V31 (HU004): datos de sesión en la tabla token.
-- Una sesión es una fila de token emitida en el login. Los tokens anteriores a esta
-- migración quedan con estas columnas en NULL y no se listan como sesiones.
-- Script idempotente.

ALTER TABLE token ADD COLUMN IF NOT EXISTS creado_en TIMESTAMP;
ALTER TABLE token ADD COLUMN IF NOT EXISTS ultima_actividad TIMESTAMP;
ALTER TABLE token ADD COLUMN IF NOT EXISTS expira_en TIMESTAMP;
ALTER TABLE token ADD COLUMN IF NOT EXISTS ip VARCHAR(45);
ALTER TABLE token ADD COLUMN IF NOT EXISTS dispositivo VARCHAR(120);

CREATE INDEX IF NOT EXISTS idx_token_usuario_sesion
  ON token (id_usuario, revoked, expired, expira_en);

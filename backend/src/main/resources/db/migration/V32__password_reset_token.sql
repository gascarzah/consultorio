-- V32 (HU002): enlaces para restablecer la contraseña.
-- Se guarda solo el hash SHA-256 del token: el token en claro viaja únicamente en el correo.
-- Script idempotente.

CREATE TABLE IF NOT EXISTS password_reset_token (
  id SERIAL PRIMARY KEY,
  id_usuario INTEGER NOT NULL REFERENCES usuario (id_usuario),
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  creado_en TIMESTAMP NOT NULL,
  expira_en TIMESTAMP NOT NULL,
  usado_en TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_password_reset_usuario
  ON password_reset_token (id_usuario, usado_en);

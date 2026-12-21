-- V29: baja lógica en cita (anular cita libera horario sin romper FK de odontograma o dictado_voz)
ALTER TABLE cita ADD COLUMN IF NOT EXISTS activo BOOLEAN;
UPDATE cita SET activo = TRUE WHERE activo IS NULL;
ALTER TABLE cita ALTER COLUMN activo SET DEFAULT TRUE;
ALTER TABLE cita ALTER COLUMN activo SET NOT NULL;

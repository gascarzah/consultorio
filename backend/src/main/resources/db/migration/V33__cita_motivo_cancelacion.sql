-- V33 (HU020): motivo al anular una cita. Nullable: las citas ya anuladas no lo tienen.
ALTER TABLE cita ADD COLUMN IF NOT EXISTS motivo_cancelacion VARCHAR(500);

-- Auditoría de tiempos del dictado por voz (HU043) y base para las métricas de uso (HU045).
-- Un registro por dictado transcrito: quién, en qué campo, inicio/fin y tiempos del motor.
-- No se guarda el audio ni el texto dictado (datos clínicos): solo tiempos y tamaños.

CREATE TABLE IF NOT EXISTS dictado_voz (
  id_dictado_voz SERIAL PRIMARY KEY,
  id_cita INTEGER,
  id_empleado INTEGER,
  creado_por VARCHAR(255),
  campo VARCHAR(60),
  motor VARCHAR(20) NOT NULL,
  modelo VARCHAR(60),
  inicio TIMESTAMP NOT NULL,
  fin TIMESTAMP NOT NULL,
  duracion_audio_seg DOUBLE PRECISION,
  tiempo_proceso_seg DOUBLE PRECISION,
  caracteres INTEGER,
  confianza DOUBLE PRECISION,
  fecha_registro TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_dictado_voz_cita FOREIGN KEY (id_cita)
    REFERENCES cita (id_cita),
  CONSTRAINT fk_dictado_voz_empleado FOREIGN KEY (id_empleado)
    REFERENCES empleado (id_empleado)
);

CREATE INDEX IF NOT EXISTS idx_dictado_voz_cita ON dictado_voz (id_cita);
CREATE INDEX IF NOT EXISTS idx_dictado_voz_empleado ON dictado_voz (id_empleado);
CREATE INDEX IF NOT EXISTS idx_dictado_voz_inicio ON dictado_voz (inicio);

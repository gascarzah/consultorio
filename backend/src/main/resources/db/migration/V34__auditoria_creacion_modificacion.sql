-- Quién y cuándo creó y modificó cada registro (clase Auditoria).
-- Los registros anteriores quedan con NULL: no se conoce ese dato y no se inventa.
-- Excluidas a propósito: token, password_reset_token y dictado_voz (ya guardan su propia fecha/usuario),
-- odontograma y odontograma_procedimiento (versiones y eventos que no se editan; ya guardan creado_por/fecha),
-- feriado y maestra (catálogos sin edición desde la aplicación), usuario_rol (tabla de unión sin entidad)
-- y flyway_schema_history.

ALTER TABLE empresa              ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE empleado             ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE usuario              ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE rol                  ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE rol_menu             ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE menu                 ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE categoria_menu       ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE horario              ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE programacion         ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE programacion_detalle ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE dias_por_empleado    ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE cita                 ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE historia_clinica     ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);

-- tipo_empleado: en dev ya tenía fecha_creacion y creado_por (los creó Hibernate, no una migración);
-- IF NOT EXISTS evita fallar allí y las crea donde no existan.
ALTER TABLE tipo_empleado        ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMP, ADD COLUMN IF NOT EXISTS fecha_modificacion TIMESTAMP, ADD COLUMN IF NOT EXISTS creado_por VARCHAR(255), ADD COLUMN IF NOT EXISTS modificado_por VARCHAR(255);
ALTER TABLE tipo_empleado        ALTER COLUMN creado_por TYPE VARCHAR(255);

-- Odontograma geométrico persistente (HU024-HU027).
-- Cada guardado crea una versión nueva por historia clínica (estado completo en JSON)
-- y registra los eventos (aplicar/quitar procedimiento) para el historial por pieza.

CREATE TABLE IF NOT EXISTS odontograma (
  id_odontograma SERIAL PRIMARY KEY,
  id_historia_clinica INTEGER NOT NULL,
  id_cita INTEGER,
  version INTEGER NOT NULL,
  fecha TIMESTAMP NOT NULL DEFAULT NOW(),
  observaciones TEXT,
  datos TEXT NOT NULL,
  creado_por VARCHAR(255),
  CONSTRAINT fk_odontograma_historia FOREIGN KEY (id_historia_clinica)
    REFERENCES historia_clinica (id_historia_clinica),
  CONSTRAINT fk_odontograma_cita FOREIGN KEY (id_cita)
    REFERENCES cita (id_cita),
  CONSTRAINT uq_odontograma_version UNIQUE (id_historia_clinica, version)
);

CREATE INDEX IF NOT EXISTS idx_odontograma_historia ON odontograma (id_historia_clinica);

CREATE TABLE IF NOT EXISTS odontograma_procedimiento (
  id_odontograma_procedimiento SERIAL PRIMARY KEY,
  id_odontograma INTEGER NOT NULL,
  pieza INTEGER NOT NULL,
  superficie VARCHAR(20),
  procedimiento VARCHAR(40) NOT NULL,
  estado VARCHAR(10),
  accion VARCHAR(10) NOT NULL,
  fecha TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_odonto_proc_odontograma FOREIGN KEY (id_odontograma)
    REFERENCES odontograma (id_odontograma) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_odonto_proc_odontograma ON odontograma_procedimiento (id_odontograma);
CREATE INDEX IF NOT EXISTS idx_odonto_proc_pieza ON odontograma_procedimiento (pieza);

package com.gafahtec.consultorio.dto.response;

import java.time.LocalDateTime;

/** Dictado registrado; {@code duracionSeg} es fin − inicio (tiempo total del dictado). */
public record DictadoVozResponse(
		Integer idDictadoVoz,
		LocalDateTime inicio,
		LocalDateTime fin,
		double duracionSeg) {
}

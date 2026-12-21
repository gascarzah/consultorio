package com.gafahtec.consultorio.dto.response;

import java.time.LocalDateTime;

public record SesionResponse(
		Integer id,
		String dispositivo,
		String ip,
		LocalDateTime inicio,
		LocalDateTime ultimaActividad,
		LocalDateTime expiraEn,
		boolean actual) {
}

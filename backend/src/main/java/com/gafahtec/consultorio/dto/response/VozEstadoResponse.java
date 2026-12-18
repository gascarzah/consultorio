package com.gafahtec.consultorio.dto.response;

/** Estado del servicio de dictado local, para que el front decida antes de grabar. */
public record VozEstadoResponse(
		boolean habilitado,
		boolean disponible,
		String modelo,
		String dispositivo) {
}

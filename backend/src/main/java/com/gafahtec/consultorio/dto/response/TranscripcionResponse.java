package com.gafahtec.consultorio.dto.response;

import java.util.List;

/**
 * Resultado de una transcripción de voz. Los tiempos están en segundos.
 * {@code confianza} va de 0 a 1 y puede ser {@code null} si no hubo habla.
 * {@code dudosas} lista las palabras de baja confianza (nunca {@code null}).
 */
public record TranscripcionResponse(
		String texto,
		Double duracionAudio,
		Double tiempoProceso,
		Double confianza,
		List<PalabraDudosa> dudosas,
		String idioma,
		String modelo,
		String dispositivo) {
}

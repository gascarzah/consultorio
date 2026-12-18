package com.gafahtec.consultorio.service;

import org.springframework.web.multipart.MultipartFile;

import com.gafahtec.consultorio.dto.response.TranscripcionResponse;
import com.gafahtec.consultorio.dto.response.VozEstadoResponse;

public interface IVozService {

	/**
	 * Envía el audio a whisper-service y devuelve el texto.
	 *
	 * @param idioma código ISO de 2 letras (ej. {@code es}); si es {@code null} usa el del servicio.
	 * @throws com.gafahtec.consultorio.exception.VozNoDisponibleException si el servicio no responde
	 * @throws IllegalArgumentException si el audio o el idioma no son válidos
	 */
	TranscripcionResponse transcribir(MultipartFile audio, String idioma);

	/** Nunca lanza: si el servicio no responde devuelve {@code disponible=false}. */
	VozEstadoResponse estado();
}

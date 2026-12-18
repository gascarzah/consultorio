package com.gafahtec.consultorio.service;

import com.gafahtec.consultorio.dto.request.DictadoVozRequest;
import com.gafahtec.consultorio.dto.response.DictadoVozResponse;

public interface IDictadoVozService {

	/**
	 * Registra los tiempos de un dictado (HU043).
	 *
	 * @throws IllegalArgumentException si los instantes no son coherentes
	 * @throws com.gafahtec.consultorio.exception.ResourceNotFoundException si la cita no existe o no es del médico
	 */
	DictadoVozResponse registrar(DictadoVozRequest request);
}

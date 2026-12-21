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

	/**
	 * Guarda cuánto corrigió el usuario el texto de un dictado suyo. Si se llama varias veces,
	 * vale la última medición (el texto final es el que queda al terminar de editar).
	 *
	 * @throws com.gafahtec.consultorio.exception.ResourceNotFoundException si no existe o no lo registró el usuario actual
	 * @throws IllegalArgumentException si los números no son coherentes o el dictado es demasiado antiguo
	 */
	void registrarCorreccion(Integer idDictadoVoz, DictadoVozRequest.Correccion correccion);
}

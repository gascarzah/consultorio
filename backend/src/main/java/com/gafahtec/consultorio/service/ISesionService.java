package com.gafahtec.consultorio.service;

import java.util.List;

import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.dto.response.SesionResponse;

/** Sesiones del usuario autenticado (HU004). {@code jwtActual} es el token con el que llega la petición. */
public interface ISesionService {

	List<SesionResponse> listar(String jwtActual);

	/** Cierra una sesión propia distinta de la actual. */
	void terminar(Integer id, String jwtActual);

	/** Cierra todas las sesiones propias salvo la actual y devuelve cuántas cerró. */
	int terminarOtras(String jwtActual);

	/** Emite un token nuevo para la sesión actual, sin pasar de la duración máxima del refresh token. */
	AuthenticationResponse renovar(String jwtActual);
}

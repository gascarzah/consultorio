package com.gafahtec.consultorio.exception;

/** El servicio de transcripción (whisper-service) está apagado, deshabilitado o falló. */
public class VozNoDisponibleException extends RuntimeException {

	private static final long serialVersionUID = 1L;

	public VozNoDisponibleException(String message) {
		super(message);
	}

	public VozNoDisponibleException(String message, Throwable cause) {
		super(message, cause);
	}
}

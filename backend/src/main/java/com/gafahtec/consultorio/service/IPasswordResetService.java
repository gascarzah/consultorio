package com.gafahtec.consultorio.service;

public interface IPasswordResetService {

	/** Envía el enlace si el correo existe. No informa si existe o no (evita enumerar usuarios). */
	void solicitar(String email);

	/** Cambia la contraseña con un token vigente y cierra todas las sesiones del usuario. */
	void restablecer(String token, String nuevaPassword);
}

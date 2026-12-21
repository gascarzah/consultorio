package com.gafahtec.consultorio.service;

public interface ICorreoService {

	/** False si no hay servidor SMTP configurado (MAIL_HOST vacío). */
	boolean disponible();

	void enviarTexto(String para, String asunto, String cuerpo);
}

package com.gafahtec.consultorio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

/** Conexión con whisper-service (propiedades {@code app.voz.*}). */
@Component
@ConfigurationProperties(prefix = "app.voz")
@Getter
@Setter
public class VozProperties {

	/** Si es false, el dictado local responde 503 y el front muestra el aviso. */
	private boolean enabled = true;

	private String url = "http://localhost:8001";

	/** Se envía como cabecera X-Api-Key si no está vacía (debe coincidir con WHISPER_API_KEY). */
	private String apiKey = "";

	private int connectTimeoutMs = 2000;

	private int readTimeoutMs = 120000;

	/** Timeout de la consulta de estado (/health), corto para no bloquear al usuario. */
	private int estadoTimeoutMs = 1500;

	private int maxAudioMb = 15;
}

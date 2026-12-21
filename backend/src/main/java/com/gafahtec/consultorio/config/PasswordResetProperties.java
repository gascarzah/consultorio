package com.gafahtec.consultorio.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

/** Recuperación de contraseña (propiedades {@code app.password-reset.*}). */
@Component
@ConfigurationProperties(prefix = "app.password-reset")
@Getter
@Setter
public class PasswordResetProperties {

	/** Base del front; el enlace del correo es {frontendUrl}/olvide-password/{token}. */
	private String frontendUrl = "http://localhost:5173";

	private int expiracionMinutos = 30;

	/** Remitente del correo. Vacío = se usa spring.mail.username. */
	private String remitente = "";
}

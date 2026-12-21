package com.gafahtec.consultorio.service.impl;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.gafahtec.consultorio.config.PasswordResetProperties;
import com.gafahtec.consultorio.service.ICorreoService;

@Service
public class CorreoServiceImpl implements ICorreoService {

	private final ObjectProvider<JavaMailSender> mailSender;
	private final PasswordResetProperties properties;
	private final String host;
	private final String usuarioSmtp;

	public CorreoServiceImpl(ObjectProvider<JavaMailSender> mailSender, PasswordResetProperties properties,
			@Value("${spring.mail.host:}") String host,
			@Value("${spring.mail.username:}") String usuarioSmtp) {
		this.mailSender = mailSender;
		this.properties = properties;
		this.host = host;
		this.usuarioSmtp = usuarioSmtp;
	}

	@Override
	public boolean disponible() {
		return StringUtils.hasText(host) && mailSender.getIfAvailable() != null;
	}

	@Override
	public void enviarTexto(String para, String asunto, String cuerpo) {
		if (!disponible()) {
			throw new IllegalStateException("No hay servidor de correo configurado");
		}
		var mensaje = new SimpleMailMessage();
		String remitente = StringUtils.hasText(properties.getRemitente()) ? properties.getRemitente() : usuarioSmtp;
		if (StringUtils.hasText(remitente)) {
			mensaje.setFrom(remitente);
		}
		mensaje.setTo(para);
		mensaje.setSubject(asunto);
		mensaje.setText(cuerpo);
		mailSender.getObject().send(mensaje);
	}
}

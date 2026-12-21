package com.gafahtec.consultorio.service.impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.gafahtec.consultorio.config.PasswordResetProperties;
import com.gafahtec.consultorio.model.auth.PasswordResetToken;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IPasswordResetTokenRepository;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.repository.IUsuarioRepository;
import com.gafahtec.consultorio.service.ICorreoService;
import com.gafahtec.consultorio.service.IPasswordResetService;

import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;

@Service
@Transactional
@RequiredArgsConstructor
@Log4j2
public class PasswordResetServiceImpl implements IPasswordResetService {

	static final String ENLACE_INVALIDO = "El enlace no es válido o ya venció. Solicite uno nuevo.";
	private static final int MIN_LONGITUD = 6;
	private static final int ESPERA_ENTRE_SOLICITUDES_SEG = 60;
	private static final SecureRandom RANDOM = new SecureRandom();

	private final IUsuarioRepository usuarioRepository;
	private final IPasswordResetTokenRepository resetRepository;
	private final ITokenRepository tokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final ICorreoService correoService;
	private final PasswordResetProperties properties;
	private final Environment environment;

	@Override
	public void solicitar(String email) {
		if (!StringUtils.hasText(email)) {
			throw new IllegalArgumentException("El email es obligatorio");
		}
		var usuario = usuarioRepository.findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc(email.trim()).orElse(null);
		if (usuario == null) {
			return;
		}
		var ahora = LocalDateTime.now();
		if (resetRepository.existsByUsuarioIdUsuarioAndUsadoEnIsNullAndCreadoEnAfter(
				usuario.getIdUsuario(), ahora.minusSeconds(ESPERA_ENTRE_SOLICITUDES_SEG))) {
			return;
		}
		resetRepository.invalidarPendientes(usuario.getIdUsuario(), ahora);

		String token = nuevoToken();
		resetRepository.save(PasswordResetToken.builder()
				.usuario(usuario)
				.tokenHash(hash(token))
				.creadoEn(ahora)
				.expiraEn(ahora.plusMinutes(properties.getExpiracionMinutos()))
				.build());

		enviarEnlace(usuario, enlace(token));
	}

	@Override
	public void restablecer(String token, String nuevaPassword) {
		if (!StringUtils.hasText(token)) {
			throw new IllegalArgumentException(ENLACE_INVALIDO);
		}
		if (nuevaPassword == null || nuevaPassword.length() < MIN_LONGITUD) {
			throw new IllegalArgumentException("La nueva contraseña debe tener al menos 6 caracteres");
		}
		var ahora = LocalDateTime.now();
		var reset = resetRepository.findByTokenHash(hash(token.trim()))
				.filter(r -> r.getUsadoEn() == null && r.getExpiraEn().isAfter(ahora))
				.orElseThrow(() -> new IllegalArgumentException(ENLACE_INVALIDO));

		var usuario = reset.getUsuario();
		usuario.setPassword(passwordEncoder.encode(nuevaPassword));
		usuarioRepository.save(usuario);
		reset.setUsadoEn(ahora);
		resetRepository.save(reset);
		resetRepository.invalidarPendientes(usuario.getIdUsuario(), ahora);
		cerrarSesiones(usuario);
		log.info("Contraseña restablecida por enlace para usuario id={}", usuario.getIdUsuario());
	}

	private void enviarEnlace(Usuario usuario, String enlace) {
		if (!correoService.disponible()) {
			if (environment.acceptsProfiles(Profiles.of("dev"))) {
				log.warn("Sin MAIL_HOST: enlace de recuperación (solo dev) para usuario id={}: {}",
						usuario.getIdUsuario(), enlace);
			} else {
				log.warn("Sin MAIL_HOST: no se pudo enviar el enlace de recuperación al usuario id={}",
						usuario.getIdUsuario());
			}
			return;
		}
		try {
			correoService.enviarTexto(usuario.getEmail(), "Restablecer contraseña - Consultorio", cuerpo(enlace));
		} catch (RuntimeException e) {
			log.error("No se pudo enviar el correo de recuperación al usuario id={}: {}",
					usuario.getIdUsuario(), e.getMessage());
		}
	}

	private String cuerpo(String enlace) {
		return """
				Recibimos una solicitud para restablecer su contraseña.

				Abra este enlace para elegir una nueva (vence en %d minutos y sirve una sola vez):
				%s

				Si usted no lo pidió, ignore este correo: su contraseña no cambia.
				""".formatted(properties.getExpiracionMinutos(), enlace);
	}

	private String enlace(String token) {
		String base = properties.getFrontendUrl();
		if (base.endsWith("/")) {
			base = base.substring(0, base.length() - 1);
		}
		return base + "/olvide-password/" + token;
	}

	private void cerrarSesiones(Usuario usuario) {
		var activos = tokenRepository.findAllValidTokenByUser(usuario.getIdUsuario());
		activos.forEach(t -> {
			t.setExpired(true);
			t.setRevoked(true);
		});
		tokenRepository.saveAll(activos);
	}

	private static String nuevoToken() {
		byte[] bytes = new byte[32];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	static String hash(String token) {
		try {
			var digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}
}

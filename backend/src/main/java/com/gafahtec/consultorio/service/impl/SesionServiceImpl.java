package com.gafahtec.consultorio.service.impl;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.config.JwtService;
import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.dto.response.SesionResponse;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.auth.Token;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.ISesionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SesionServiceImpl implements ISesionService {

	private final ITokenRepository tokenRepository;
	private final CurrentUserService currentUserService;
	private final JwtService jwtService;

	@Override
	@Transactional(readOnly = true)
	public List<SesionResponse> listar(String jwtActual) {
		var usuario = usuarioActual();
		return tokenRepository.findSesionesActivas(usuario.getIdUsuario(), LocalDateTime.now()).stream()
				.map(t -> toResponse(t, jwtActual))
				.toList();
	}

	@Override
	public void terminar(Integer id, String jwtActual) {
		var usuario = usuarioActual();
		var sesion = tokenRepository.findById(id)
				.filter(t -> esDe(t, usuario) && esActiva(t, LocalDateTime.now()))
				.orElseThrow(() -> new ResourceNotFoundException("Sesión no encontrada"));
		if (sesion.getToken().equals(jwtActual)) {
			throw new IllegalArgumentException("Para cerrar la sesión actual use Cerrar sesión");
		}
		revocar(sesion);
		tokenRepository.save(sesion);
	}

	@Override
	public int terminarOtras(String jwtActual) {
		var usuario = usuarioActual();
		var otras = tokenRepository.findSesionesActivas(usuario.getIdUsuario(), LocalDateTime.now()).stream()
				.filter(t -> !t.getToken().equals(jwtActual))
				.toList();
		otras.forEach(this::revocar);
		tokenRepository.saveAll(otras);
		return otras.size();
	}

	@Override
	public AuthenticationResponse renovar(String jwtActual) {
		var usuario = usuarioActual();
		var ahora = LocalDateTime.now();
		var actual = tokenRepository.findByToken(jwtActual)
				.filter(t -> esDe(t, usuario) && esActiva(t, ahora))
				.orElseThrow(() -> new IllegalArgumentException("Esta sesión no se puede renovar; inicie sesión de nuevo"));
		if (actual.getCreadoEn().plus(jwtService.getRefreshExpiration(), ChronoUnit.MILLIS).isBefore(ahora)) {
			throw new IllegalArgumentException("La sesión superó su duración máxima; inicie sesión de nuevo");
		}
		var nuevoJwt = jwtService.generateToken(usuario);
		tokenRepository.save(Token.builder()
				.usuario(usuario).token(nuevoJwt).tokenType(actual.getTokenType())
				.expired(false).revoked(false)
				.creadoEn(actual.getCreadoEn()).ultimaActividad(ahora)
				.expiraEn(ahora.plus(jwtService.getJwtExpiration(), ChronoUnit.MILLIS))
				.ip(actual.getIp()).dispositivo(actual.getDispositivo())
				.build());
		revocar(actual);
		tokenRepository.save(actual);
		return AuthenticationResponse.builder().accessToken(nuevoJwt).build();
	}

	private Usuario usuarioActual() {
		return currentUserService.getCurrentUsuario()
				.orElseThrow(() -> new AccessDeniedException("Usuario no autenticado"));
	}

	private boolean esDe(Token token, Usuario usuario) {
		return token.getUsuario() != null && usuario.getIdUsuario().equals(token.getUsuario().getIdUsuario());
	}

	// Los tokens anteriores a V31 no tienen datos de sesión y no se tratan como sesiones.
	private boolean esActiva(Token token, LocalDateTime ahora) {
		return !token.isRevoked() && !token.isExpired()
				&& token.getCreadoEn() != null && token.getExpiraEn() != null
				&& token.getExpiraEn().isAfter(ahora);
	}

	private void revocar(Token token) {
		token.setRevoked(true);
		token.setExpired(true);
	}

	private SesionResponse toResponse(Token t, String jwtActual) {
		return new SesionResponse(t.getId(), t.getDispositivo(), t.getIp(), t.getCreadoEn(),
				t.getUltimaActividad(), t.getExpiraEn(), t.getToken().equals(jwtActual));
	}
}

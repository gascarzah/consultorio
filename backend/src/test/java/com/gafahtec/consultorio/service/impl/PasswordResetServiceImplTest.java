package com.gafahtec.consultorio.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.gafahtec.consultorio.config.PasswordResetProperties;
import com.gafahtec.consultorio.model.auth.PasswordResetToken;
import com.gafahtec.consultorio.model.auth.Token;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IPasswordResetTokenRepository;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.repository.IUsuarioRepository;
import com.gafahtec.consultorio.service.ICorreoService;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceImplTest {

	@Mock
	private IUsuarioRepository usuarioRepository;
	@Mock
	private IPasswordResetTokenRepository resetRepository;
	@Mock
	private ITokenRepository tokenRepository;
	@Mock
	private PasswordEncoder passwordEncoder;
	@Mock
	private ICorreoService correoService;
	@Mock
	private Environment environment;

	private PasswordResetServiceImpl service;
	private Usuario usuario;

	@BeforeEach
	void setUp() {
		var properties = new PasswordResetProperties();
		properties.setFrontendUrl("http://front/");
		service = new PasswordResetServiceImpl(usuarioRepository, resetRepository, tokenRepository,
				passwordEncoder, correoService, properties, environment);
		usuario = Usuario.builder().idUsuario(7).email("ana@prueba.pe").password("viejo").build();
	}

	@Test
	void solicitar_conCorreoExistente_guardaSoloElHashYEnviaElEnlace() {
		when(usuarioRepository.findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc("ANA@prueba.pe"))
				.thenReturn(Optional.of(usuario));
		when(correoService.disponible()).thenReturn(true);

		service.solicitar("  ANA@prueba.pe ");

		var guardado = ArgumentCaptor.forClass(PasswordResetToken.class);
		verify(resetRepository).save(guardado.capture());
		var cuerpo = ArgumentCaptor.forClass(String.class);
		verify(correoService).enviarTexto(eq("ana@prueba.pe"), anyString(), cuerpo.capture());

		String token = cuerpo.getValue().replaceAll("(?s).*http://front/olvide-password/(\\S+).*", "$1");
		assertThat(token).hasSizeGreaterThan(30);
		assertThat(guardado.getValue().getTokenHash())
				.isEqualTo(PasswordResetServiceImpl.hash(token))
				.isNotEqualTo(token);
		assertThat(guardado.getValue().getExpiraEn()).isAfter(LocalDateTime.now().plusMinutes(29));
		verify(resetRepository).invalidarPendientes(eq(7), any());
	}

	@Test
	void solicitar_conCorreoInexistente_noHaceNadaNiFalla() {
		when(usuarioRepository.findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc("nadie@x.pe")).thenReturn(Optional.empty());

		service.solicitar("nadie@x.pe");

		verify(resetRepository, never()).save(any());
		verify(correoService, never()).enviarTexto(any(), any(), any());
	}

	@Test
	void solicitar_dosVecesSeguidas_noEnviaOtroCorreo() {
		when(usuarioRepository.findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc("ana@prueba.pe"))
				.thenReturn(Optional.of(usuario));
		when(resetRepository.existsByUsuarioIdUsuarioAndUsadoEnIsNullAndCreadoEnAfter(eq(7), any()))
				.thenReturn(true);

		service.solicitar("ana@prueba.pe");

		verify(resetRepository, never()).save(any());
		verify(correoService, never()).enviarTexto(any(), any(), any());
	}

	@Test
	void solicitar_sinEmail_esError() {
		assertThatThrownBy(() -> service.solicitar(" ")).isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void restablecer_conTokenVigente_cambiaPasswordMarcaUsadoYCierraSesiones() {
		var reset = PasswordResetToken.builder().usuario(usuario).tokenHash(PasswordResetServiceImpl.hash("abc"))
				.creadoEn(LocalDateTime.now()).expiraEn(LocalDateTime.now().plusMinutes(10)).build();
		when(resetRepository.findByTokenHash(PasswordResetServiceImpl.hash("abc"))).thenReturn(Optional.of(reset));
		when(passwordEncoder.encode("nueva123")).thenReturn("HASH");
		var sesion = Token.builder().id(1).build();
		when(tokenRepository.findAllValidTokenByUser(7)).thenReturn(new ArrayList<>(List.of(sesion)));

		service.restablecer("abc", "nueva123");

		assertThat(usuario.getPassword()).isEqualTo("HASH");
		assertThat(reset.getUsadoEn()).isNotNull();
		assertThat(sesion.isRevoked()).isTrue();
		assertThat(sesion.isExpired()).isTrue();
	}

	@Test
	void restablecer_conTokenVencido_esError() {
		var reset = PasswordResetToken.builder().usuario(usuario)
				.creadoEn(LocalDateTime.now().minusHours(1)).expiraEn(LocalDateTime.now().minusMinutes(1)).build();
		when(resetRepository.findByTokenHash(any())).thenReturn(Optional.of(reset));

		assertThatThrownBy(() -> service.restablecer("abc", "nueva123"))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessage(PasswordResetServiceImpl.ENLACE_INVALIDO);
		verify(usuarioRepository, never()).save(any());
	}

	@Test
	void restablecer_conTokenYaUsado_esError() {
		var reset = PasswordResetToken.builder().usuario(usuario).creadoEn(LocalDateTime.now())
				.expiraEn(LocalDateTime.now().plusMinutes(10)).usadoEn(LocalDateTime.now()).build();
		when(resetRepository.findByTokenHash(any())).thenReturn(Optional.of(reset));

		assertThatThrownBy(() -> service.restablecer("abc", "nueva123"))
				.hasMessage(PasswordResetServiceImpl.ENLACE_INVALIDO);
	}

	@Test
	void restablecer_conTokenDesconocido_esError() {
		when(resetRepository.findByTokenHash(any())).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.restablecer("xyz", "nueva123"))
				.hasMessage(PasswordResetServiceImpl.ENLACE_INVALIDO);
	}

	@Test
	void restablecer_conPasswordCorta_esError() {
		assertThatThrownBy(() -> service.restablecer("abc", "123"))
				.isInstanceOf(IllegalArgumentException.class);
		verify(resetRepository, never()).findByTokenHash(any());
	}
}

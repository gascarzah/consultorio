package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.gafahtec.consultorio.config.JwtService;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.auth.Token;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

@ExtendWith(MockitoExtension.class)
class SesionServiceImplTest {

	private static final long UN_DIA_MS = 86_400_000L;
	private static final long SIETE_DIAS_MS = 604_800_000L;

	@Mock
	private ITokenRepository tokenRepository;
	@Mock
	private CurrentUserService currentUserService;
	@Mock
	private JwtService jwtService;
	@InjectMocks
	private SesionServiceImpl service;

	private Usuario yo;
	private Usuario otro;

	@BeforeEach
	void setUp() {
		yo = Usuario.builder().idUsuario(1).email("yo@x.pe").build();
		otro = Usuario.builder().idUsuario(2).email("otro@x.pe").build();
		org.mockito.Mockito.lenient().when(currentUserService.getCurrentUsuario()).thenReturn(Optional.of(yo));
	}

	private Token sesion(int id, Usuario dueno, String jwt, LocalDateTime creadoEn) {
		return Token.builder().id(id).token(jwt).usuario(dueno)
				.creadoEn(creadoEn).ultimaActividad(creadoEn)
				.expiraEn(creadoEn == null ? null : LocalDateTime.now().plusHours(1))
				.ip("10.0.0.1").dispositivo("Chrome en Windows").build();
	}

	@Test
	void listarMarcaLaSesionActual() {
		var a = sesion(10, yo, "jwt-a", LocalDateTime.now().minusHours(2));
		var b = sesion(11, yo, "jwt-b", LocalDateTime.now().minusHours(1));
		when(tokenRepository.findSesionesActivas(any(), any())).thenReturn(List.of(a, b));

		var lista = service.listar("jwt-b");

		assertEquals(2, lista.size());
		assertFalse(lista.get(0).actual());
		assertTrue(lista.get(1).actual());
		assertEquals("Chrome en Windows", lista.get(1).dispositivo());
	}

	@Test
	void terminarRevocaUnaSesionPropia() {
		var otraSesion = sesion(10, yo, "jwt-a", LocalDateTime.now().minusHours(2));
		when(tokenRepository.findById(10)).thenReturn(Optional.of(otraSesion));

		service.terminar(10, "jwt-actual");

		assertTrue(otraSesion.isRevoked());
		assertTrue(otraSesion.isExpired());
		verify(tokenRepository).save(otraSesion);
	}

	@Test
	void terminarRechazaLaSesionDeOtroUsuario() {
		var ajena = sesion(20, otro, "jwt-x", LocalDateTime.now().minusHours(1));
		when(tokenRepository.findById(20)).thenReturn(Optional.of(ajena));

		assertThrows(ResourceNotFoundException.class, () -> service.terminar(20, "jwt-actual"));

		assertFalse(ajena.isRevoked());
		verify(tokenRepository, never()).save(any());
	}

	@Test
	void terminarRechazaLaSesionActual() {
		var actual = sesion(10, yo, "jwt-actual", LocalDateTime.now().minusHours(1));
		when(tokenRepository.findById(10)).thenReturn(Optional.of(actual));

		assertThrows(IllegalArgumentException.class, () -> service.terminar(10, "jwt-actual"));

		assertFalse(actual.isRevoked());
	}

	@Test
	void terminarIgnoraTokensAnterioresAV31() {
		var antiguo = sesion(30, yo, "jwt-viejo", null);
		when(tokenRepository.findById(30)).thenReturn(Optional.of(antiguo));

		assertThrows(ResourceNotFoundException.class, () -> service.terminar(30, "jwt-actual"));
	}

	@Test
	@SuppressWarnings("unchecked")
	void terminarOtrasConservaLaActual() {
		var actual = sesion(10, yo, "jwt-actual", LocalDateTime.now().minusHours(3));
		var b = sesion(11, yo, "jwt-b", LocalDateTime.now().minusHours(2));
		var c = sesion(12, yo, "jwt-c", LocalDateTime.now().minusHours(1));
		when(tokenRepository.findSesionesActivas(any(), any())).thenReturn(List.of(actual, b, c));

		int cerradas = service.terminarOtras("jwt-actual");

		assertEquals(2, cerradas);
		assertFalse(actual.isRevoked());
		assertTrue(b.isRevoked());
		assertTrue(c.isRevoked());
		ArgumentCaptor<List<Token>> guardadas = ArgumentCaptor.forClass(List.class);
		verify(tokenRepository).saveAll(guardadas.capture());
		assertEquals(List.of(b, c), guardadas.getValue());
	}

	@Test
	void renovarEmiteTokenNuevoYConservaElInicioDeLaSesion() {
		var inicio = LocalDateTime.now().minusHours(5);
		var actual = sesion(10, yo, "jwt-actual", inicio);
		when(tokenRepository.findByToken("jwt-actual")).thenReturn(Optional.of(actual));
		when(jwtService.getRefreshExpiration()).thenReturn(SIETE_DIAS_MS);
		when(jwtService.getJwtExpiration()).thenReturn(UN_DIA_MS);
		when(jwtService.generateToken(yo)).thenReturn("jwt-nuevo");

		var respuesta = service.renovar("jwt-actual");

		assertEquals("jwt-nuevo", respuesta.getAccessToken());
		assertTrue(actual.isRevoked());
		ArgumentCaptor<Token> nuevo = ArgumentCaptor.forClass(Token.class);
		verify(tokenRepository, org.mockito.Mockito.times(2)).save(nuevo.capture());
		var guardado = nuevo.getAllValues().get(0);
		assertEquals("jwt-nuevo", guardado.getToken());
		assertEquals(inicio, guardado.getCreadoEn());
		assertEquals("Chrome en Windows", guardado.getDispositivo());
		assertFalse(guardado.isRevoked());
	}

	@Test
	void renovarRechazaUnaSesionQuePasoLaDuracionMaxima() {
		var actual = sesion(10, yo, "jwt-actual", LocalDateTime.now().minusDays(8));
		when(tokenRepository.findByToken("jwt-actual")).thenReturn(Optional.of(actual));
		when(jwtService.getRefreshExpiration()).thenReturn(SIETE_DIAS_MS);

		assertThrows(IllegalArgumentException.class, () -> service.renovar("jwt-actual"));

		assertFalse(actual.isRevoked());
		verify(tokenRepository, never()).save(any());
	}

	@Test
	void renovarRechazaUnTokenAnteriorAV31() {
		var antiguo = sesion(30, yo, "jwt-actual", null);
		when(tokenRepository.findByToken("jwt-actual")).thenReturn(Optional.of(antiguo));

		assertThrows(IllegalArgumentException.class, () -> service.renovar("jwt-actual"));
		verify(tokenRepository, never()).saveAll(anyList());
	}
}

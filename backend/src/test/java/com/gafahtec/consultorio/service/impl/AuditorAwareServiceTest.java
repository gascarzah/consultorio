package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

class AuditorAwareServiceTest {

	private final AuditorAwareService auditor = new AuditorAwareService();

	@AfterEach
	void limpiar() {
		SecurityContextHolder.clearContext();
	}

	@Test
	void sinSesionElAutorEsElSistema() {
		SecurityContextHolder.clearContext();
		assertEquals("system", auditor.getCurrentAuditor().orElseThrow());
	}

	@Test
	void unUsuarioAnonimoCuentaComoSistema() {
		SecurityContextHolder.getContext().setAuthentication(new AnonymousAuthenticationToken("clave",
				"anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS"))));
		assertEquals("system", auditor.getCurrentAuditor().orElseThrow());
	}

	@Test
	void conSesionElAutorEsElEmailDelUsuario() {
		SecurityContextHolder.getContext().setAuthentication(
				new UsernamePasswordAuthenticationToken("medico@clinica.pe", null, List.of()));
		assertEquals("medico@clinica.pe", auditor.getCurrentAuditor().orElseThrow());
	}
}

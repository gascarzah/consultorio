package com.gafahtec.consultorio.model.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.gafahtec.consultorio.repository.IUsuarioRepository;

class UsuarioEmailTest {

	@Test
	void isEnabled_falsoSiElEmpleadoEstaInactivo() {
		var usuario = Usuario.builder()
				.empleado(com.gafahtec.consultorio.model.auth.Empleado.builder().activo(false).build())
				.build();
		assertThat(usuario.isEnabled()).isFalse();
	}

	@Test
	void isEnabled_verdaderoSiElEmpleadoEstaActivo() {
		var usuario = Usuario.builder()
				.empleado(com.gafahtec.consultorio.model.auth.Empleado.builder().activo(true).build())
				.build();
		assertThat(usuario.isEnabled()).isTrue();
	}

	@Test
	void isEnabled_falsoSiNoTieneEmpleado() {
		assertThat(Usuario.builder().build().isEnabled()).isFalse();
	}

	@Test
	void alGuardar_elEmailQuedaEnMinusculaYSinEspacios() {
		var usuario = Usuario.builder().email("  Ana.Ruiz@Prueba.PE ").build();

		usuario.normalizarEmail();

		assertThat(usuario.getEmail()).isEqualTo("ana.ruiz@prueba.pe");
	}

	@Test
	void alGuardar_conEmailNuloNoFalla() {
		var usuario = Usuario.builder().build();

		usuario.normalizarEmail();

		assertThat(usuario.getEmail()).isNull();
	}

	@Test
	void findByEmail_buscaSinDistinguirMayusculasNiEspacios() {
		var repo = mock(IUsuarioRepository.class);
		doCallRealMethod().when(repo).findByEmail(any());
		var guardado = Usuario.builder().idUsuario(1).email("ga@correo.com").build();
		when(repo.findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc("GA@Correo.com"))
				.thenReturn(Optional.of(guardado));

		var encontrado = repo.findByEmail("  GA@Correo.com ");

		assertThat(encontrado).contains(guardado);
		verify(repo).findFirstByEmailIgnoreCaseOrderByIdUsuarioAsc("GA@Correo.com");
	}

	@Test
	void findByEmail_conNuloDevuelveVacio() {
		var repo = mock(IUsuarioRepository.class);
		doCallRealMethod().when(repo).findByEmail(any());

		assertThat(repo.findByEmail(null)).isEmpty();
	}
}

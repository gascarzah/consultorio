package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.gafahtec.consultorio.dto.request.HorarioRequest;
import com.gafahtec.consultorio.model.consultorio.Horario;
import com.gafahtec.consultorio.repository.IHorarioRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class HorarioServiceImplTest {

	private IHorarioRepository repo;
	private CurrentUserService currentUser;
	private HorarioServiceImpl service;

	@BeforeEach
	void setUp() {
		repo = mock(IHorarioRepository.class);
		currentUser = mock(CurrentUserService.class);
		when(currentUser.resolveEmpresaIdForWrite(2)).thenReturn(2);
		when(repo.findByIdEmpresaAndActivoTrue(2)).thenReturn(List.of(
				Horario.builder().idHorario(20).idEmpresa(2).descripcion("08:00 - 08:30").build(),
				Horario.builder().idHorario(21).idEmpresa(2).descripcion("08:30 - 09:00").build()));
		when(repo.save(any(Horario.class))).thenAnswer(i -> i.getArgument(0));
		service = new HorarioServiceImpl(repo, currentUser);
	}

	@Test
	void rangoMinutosLeeElFormato() {
		assertArrayEquals(new int[] { 480, 510 }, HorarioServiceImpl.rangoMinutos(" 8:00-08:30 "));
		assertNull(HorarioServiceImpl.rangoMinutos("mañana"));
		assertNull(HorarioServiceImpl.rangoMinutos("25:00 - 26:00"));
	}

	@Test
	void rechazaHorarioQueSeCruza() {
		var ex = assertThrows(IllegalArgumentException.class,
				() -> service.registrar(new HorarioRequest(null, "08:15 - 08:45", 2)));
		assertTrue(ex.getMessage().contains("08:00 - 08:30"));
		verify(repo, never()).save(any());
	}

	@Test
	void rechazaDuplicadoFormatoYFinAntesDeInicio() {
		assertThrows(IllegalArgumentException.class, () -> service.registrar(new HorarioRequest(null, "08:30 - 09:00", 2)));
		assertThrows(IllegalArgumentException.class, () -> service.registrar(new HorarioRequest(null, "tarde", 2)));
		assertThrows(IllegalArgumentException.class, () -> service.registrar(new HorarioRequest(null, "10:00 - 09:30", 2)));
	}

	@Test
	void aceptaHorarioContiguoYLoNormaliza() {
		var r = service.registrar(new HorarioRequest(null, "9:00-9:30", 2));
		assertEquals("09:00 - 09:30", r.getDescripcion());
	}

	@Test
	void modificarNoChocaConsigoMismo() {
		Horario h = Horario.builder().idHorario(21).idEmpresa(2).descripcion("08:30 - 09:00").activo(true).build();
		when(repo.findById(21)).thenReturn(Optional.of(h));
		var r = service.modificar(new HorarioRequest(21, "08:30 - 09:15", 2));
		assertEquals("08:30 - 09:15", r.getDescripcion());
	}
}

package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.gafahtec.consultorio.dto.request.ProgramacionRequest;
import com.gafahtec.consultorio.model.consultorio.Programacion;
import com.gafahtec.consultorio.repository.IProgramacionRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class ProgramacionServiceImplTest {

	private static final String RANGO_OTRA_SEMANA = "28/12/2026 - 03/01/2027";

	private IProgramacionRepository repo;
	private CurrentUserService currentUser;
	private ProgramacionServiceImpl service;

	@BeforeEach
	void setUp() {
		repo = mock(IProgramacionRepository.class);
		currentUser = mock(CurrentUserService.class);
		service = new ProgramacionServiceImpl(repo, currentUser);
		when(currentUser.resolveEmpresaIdForWrite(any())).thenAnswer(inv -> inv.getArgument(0));
	}

	private static Date fecha(String dmy) throws Exception {
		return new SimpleDateFormat("dd/MM/yyyy").parse(dmy);
	}

	private Programacion semana(int id, int idEmpresa, String rango) {
		return Programacion.builder().idProgramacion(id).idEmpresa(idEmpresa).rango(rango).activo(true).build();
	}

	private ProgramacionRequest pedido(int id, int idEmpresa, String desde, String hasta) throws Exception {
		return ProgramacionRequest.builder().idProgramacion(id).idEmpresa(idEmpresa)
				.fechaInicial(fecha(desde)).fechaFinal(fecha(hasta)).build();
	}

	@Test
	void modificarRechazaUnRangoQueYaUsaOtraSemanaDeLaEmpresa() throws Exception {
		when(repo.findById(1)).thenReturn(Optional.of(semana(1, 2, "21/12/2026 - 27/12/2026")));
		when(repo.findByRango(RANGO_OTRA_SEMANA)).thenReturn(List.of(semana(2, 2, RANGO_OTRA_SEMANA)));

		var ex = assertThrows(IllegalArgumentException.class,
				() -> service.modificar(pedido(1, 2, "28/12/2026", "03/01/2027")));

		assertEquals("Ya existe una programacion para el rango: " + RANGO_OTRA_SEMANA, ex.getMessage());
		verify(repo, never()).save(any(Programacion.class));
	}

	@Test
	void modificarPermiteElMismoRangoSiLoTieneOtraEmpresa() throws Exception {
		when(repo.findById(1)).thenReturn(Optional.of(semana(1, 2, "21/12/2026 - 27/12/2026")));
		when(repo.findByRango(RANGO_OTRA_SEMANA)).thenReturn(List.of(semana(7, 1, RANGO_OTRA_SEMANA)));
		when(repo.save(any(Programacion.class))).thenAnswer(inv -> inv.getArgument(0));

		service.modificar(pedido(1, 2, "28/12/2026", "03/01/2027"));

		verify(repo).save(any(Programacion.class));
	}

	@Test
	void modificarPermiteGuardarLaMismaSemanaConSusPropiasFechas() throws Exception {
		String propio = "21/12/2026 - 27/12/2026";
		var existente = semana(1, 2, propio);
		when(repo.findById(1)).thenReturn(Optional.of(existente));
		when(repo.findByRango(propio)).thenReturn(List.of(existente));
		when(repo.save(any(Programacion.class))).thenAnswer(inv -> inv.getArgument(0));

		var r = service.modificar(pedido(1, 2, "21/12/2026", "27/12/2026"));

		assertEquals(propio, r.getRango());
		verify(repo).save(existente);
	}
}

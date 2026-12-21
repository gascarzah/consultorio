package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.consultorio.DiasPorEmpleado;
import com.gafahtec.consultorio.model.consultorio.Programacion;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IDiasPorEmpleadoRepository;
import com.gafahtec.consultorio.repository.IEmpleadoRepository;
import com.gafahtec.consultorio.repository.IFeriadoRepository;
import com.gafahtec.consultorio.repository.IProgramacionDetalleRepository;
import com.gafahtec.consultorio.repository.IProgramacionRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class ProgramacionDetalleServiceImplTest {

	private IProgramacionDetalleRepository detalleRepo;
	private IProgramacionRepository programacionRepo;
	private IDiasPorEmpleadoRepository diasRepo;
	private IFeriadoRepository feriadoRepo;
	private ProgramacionDetalleServiceImpl service;

	@BeforeEach
	void setUp() {
		detalleRepo = mock(IProgramacionDetalleRepository.class);
		programacionRepo = mock(IProgramacionRepository.class);
		diasRepo = mock(IDiasPorEmpleadoRepository.class);
		feriadoRepo = mock(IFeriadoRepository.class);
		service = new ProgramacionDetalleServiceImpl(detalleRepo, programacionRepo, mock(IEmpleadoRepository.class),
				mock(ICitaRepository.class), feriadoRepo, diasRepo, mock(CurrentUserService.class));
		when(feriadoRepo.findAll()).thenReturn(List.of());
		when(detalleRepo.existeProgramacionDetalle(anyInt(), anyInt(), anyInt())).thenReturn(null);
		when(detalleRepo.save(any(ProgramacionDetalle.class))).thenAnswer(inv -> inv.getArgument(0));
	}

	private static Date hoy() {
		return Date.from(LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant());
	}

	private static Programacion programacion(int id, Integer idEmpresa) {
		return Programacion.builder().idProgramacion(id).idEmpresa(idEmpresa).activo(true)
				.fechaInicial(hoy()).fechaFinal(hoy()).build();
	}

	private static DiasPorEmpleado todosLosDias(long id, int idEmpleado) {
		return DiasPorEmpleado.builder().id(id).empleado(Empleado.builder().idEmpleado(idEmpleado).build())
				.dias(Set.of(1, 2, 3, 4, 5, 6, 7)).build();
	}

	@Test
	void cadaProgramacionUsaLosDiasDeSuPropiaEmpresa() {
		when(programacionRepo.findByActivo(true)).thenReturn(List.of(programacion(1, 1), programacion(2, 2)));
		when(diasRepo.findByEmpresa(1)).thenReturn(List.of(todosLosDias(100, 10)));
		when(diasRepo.findByEmpresa(2)).thenReturn(List.of(todosLosDias(200, 20)));

		service.generarProgramacionAutomaticaCada3Meses();

		ArgumentCaptor<ProgramacionDetalle> captor = ArgumentCaptor.forClass(ProgramacionDetalle.class);
		verify(detalleRepo, times(2)).save(captor.capture());
		for (ProgramacionDetalle pd : captor.getAllValues()) {
			int esperado = pd.getProgramacion().getIdProgramacion() == 1 ? 10 : 20;
			assertEquals(esperado, pd.getEmpleado().getIdEmpleado());
		}
	}

	@Test
	void consultaLosDiasUnaSolaVezPorEmpresa() {
		when(programacionRepo.findByActivo(true)).thenReturn(List.of(programacion(1, 3), programacion(2, 3)));
		when(diasRepo.findByEmpresa(3)).thenReturn(List.of());

		service.generarProgramacionAutomaticaCada3Meses();

		verify(diasRepo, times(1)).findByEmpresa(3);
	}

	@Test
	void omiteProgramacionSinEmpresa() {
		when(programacionRepo.findByActivo(true)).thenReturn(List.of(programacion(1, null)));

		service.generarProgramacionAutomaticaCada3Meses();

		verify(diasRepo, never()).findByEmpresa(anyInt());
		verify(detalleRepo, never()).save(any(ProgramacionDetalle.class));
	}
}

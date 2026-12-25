package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.gafahtec.consultorio.dto.request.ProgramacionDetalleRequest;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.auth.Empresa;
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
	private IEmpleadoRepository empleadoRepo;
	private IDiasPorEmpleadoRepository diasRepo;
	private IFeriadoRepository feriadoRepo;
	private CurrentUserService currentUserService;
	private ProgramacionDetalleServiceImpl service;

	@BeforeEach
	void setUp() {
		detalleRepo = mock(IProgramacionDetalleRepository.class);
		programacionRepo = mock(IProgramacionRepository.class);
		empleadoRepo = mock(IEmpleadoRepository.class);
		diasRepo = mock(IDiasPorEmpleadoRepository.class);
		feriadoRepo = mock(IFeriadoRepository.class);
		currentUserService = mock(CurrentUserService.class);
		service = new ProgramacionDetalleServiceImpl(detalleRepo, programacionRepo, empleadoRepo,
				mock(ICitaRepository.class), feriadoRepo, diasRepo, currentUserService);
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

	@Test
	void registrarIgnoraDiasPasadosYReactivaInactivosSinDuplicar() {
		LocalDate inicio = LocalDate.now().minusDays(1); // índice 0 = ayer, 1 = hoy, 2 = mañana
		Programacion prog = Programacion.builder().idProgramacion(52).idEmpresa(2).activo(true)
				.fechaInicial(Date.from(inicio.atStartOfDay(ZoneId.systemDefault()).toInstant()))
				.fechaFinal(Date.from(inicio.plusDays(6).atStartOfDay(ZoneId.systemDefault()).toInstant())).build();
		Empleado medico = Empleado.builder().idEmpleado(3).empresa(Empresa.builder().idEmpresa(2).build()).build();

		when(currentUserService.resolveEmpresaIdForWrite(2)).thenReturn(2);
		when(programacionRepo.findById(52)).thenReturn(Optional.of(prog));
		when(empleadoRepo.findById(3)).thenReturn(Optional.of(medico));

		int diaHoy = LocalDate.now().getDayOfWeek().getValue();
		int diaManana = LocalDate.now().plusDays(1).getDayOfWeek().getValue();
		ProgramacionDetalle inactivoHoy = ProgramacionDetalle.builder().idProgramacionDetalle(99)
				.programacion(prog).empleado(medico).numeroDiaSemana(diaHoy).activo(false).build();
		when(detalleRepo.findByProgramacionAndEmpleadoAndDia(52, 3, diaHoy)).thenReturn(List.of(inactivoHoy));
		when(detalleRepo.findByProgramacionAndEmpleadoAndDia(52, 3, diaManana)).thenReturn(List.of());

		ProgramacionDetalleRequest req = new ProgramacionDetalleRequest(null, 52, 2, 1, new String[] { "0", "1", "2" }, 3);
		var res = service.registrar(req);

		assertEquals(2, res.size());
		assertTrue(inactivoHoy.getActivo());
		verify(detalleRepo, times(2)).save(any(ProgramacionDetalle.class));
	}

	@Test
	void registrarSoloConDiasPasadosRechaza() {
		LocalDate inicio = LocalDate.now().minusDays(3);
		Programacion prog = Programacion.builder().idProgramacion(52).idEmpresa(2).activo(true)
				.fechaInicial(Date.from(inicio.atStartOfDay(ZoneId.systemDefault()).toInstant())).build();
		Empleado medico = Empleado.builder().idEmpleado(3).empresa(Empresa.builder().idEmpresa(2).build()).build();

		when(currentUserService.resolveEmpresaIdForWrite(2)).thenReturn(2);
		when(programacionRepo.findById(52)).thenReturn(Optional.of(prog));
		when(empleadoRepo.findById(3)).thenReturn(Optional.of(medico));

		ProgramacionDetalleRequest req = new ProgramacionDetalleRequest(null, 52, 2, 1, new String[] { "0", "1" }, 3);
		assertThrows(IllegalArgumentException.class, () -> service.registrar(req));
	}

	@Test
	void modificarSoloAfectaAlMedicoIndicadoNoAOtrosDeLaMismaSemana() {
		LocalDate inicio = LocalDate.now();
		Programacion prog = Programacion.builder().idProgramacion(52).idEmpresa(2).activo(true)
				.fechaInicial(Date.from(inicio.atStartOfDay(ZoneId.systemDefault()).toInstant())).build();
		Empleado juan = Empleado.builder().idEmpleado(3).empresa(Empresa.builder().idEmpresa(2).build()).build();

		int diaHoy = inicio.getDayOfWeek().getValue();
		ProgramacionDetalle diaJuan = ProgramacionDetalle.builder().idProgramacionDetalle(10)
				.programacion(prog).empleado(juan).numeroDiaSemana(diaHoy).activo(true).build();

		when(programacionRepo.findById(52)).thenReturn(Optional.of(prog));
		when(detalleRepo.findActivosByProgramacionAndEmpleado(52, 3)).thenReturn(List.of(diaJuan));

		// Mantiene marcado el día 0 (que corresponde a diaHoy si inicio es lunes; forzamos coincidencia con numeroDiaSemana - 1)
		String indiceActual = String.valueOf(diaHoy - 1);
		ProgramacionDetalleRequest req = new ProgramacionDetalleRequest(10, 52, 2, 1, new String[] { indiceActual }, 3);
		when(currentUserService.resolveEmpresaIdForWrite(2)).thenReturn(2);
		when(empleadoRepo.findById(3)).thenReturn(Optional.of(juan));
		when(detalleRepo.findByProgramacionAndEmpleadoAndDia(eq(52), eq(3), anyInt())).thenReturn(List.of(diaJuan));

		service.modificar(req);

		verify(detalleRepo, never()).findByProgramacion(any());
	}
}

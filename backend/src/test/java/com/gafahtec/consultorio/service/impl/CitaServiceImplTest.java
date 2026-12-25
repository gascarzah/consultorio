package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.gafahtec.consultorio.dto.request.CitaRequest;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.consultorio.Cita;
import com.gafahtec.consultorio.model.consultorio.HistoriaClinica;
import com.gafahtec.consultorio.model.consultorio.Horario;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IHistoriaClinicaRepository;
import com.gafahtec.consultorio.repository.IHorarioRepository;
import com.gafahtec.consultorio.repository.IProgramacionDetalleRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class CitaServiceImplTest {

	private ICitaRepository citaRepo;
	private IHorarioRepository horarioRepo;
	private IProgramacionDetalleRepository pdRepo;
	private IHistoriaClinicaRepository hcRepo;
	private CurrentUserService currentUser;
	private CitaServiceImpl service;

	@BeforeEach
	void setUp() {
		citaRepo = mock(ICitaRepository.class);
		horarioRepo = mock(IHorarioRepository.class);
		pdRepo = mock(IProgramacionDetalleRepository.class);
		hcRepo = mock(IHistoriaClinicaRepository.class);
		currentUser = mock(CurrentUserService.class);
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(null);
		service = new CitaServiceImpl(citaRepo, horarioRepo, pdRepo, hcRepo, currentUser);
	}

	@Test
	void eliminarHaceBajaLogicaSinBorradoFisico() {
		Cita cita = Cita.builder()
				.idCita(42)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(5).build())
						.build())
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);

		service.eliminar(42);

		ArgumentCaptor<Cita> captor = ArgumentCaptor.forClass(Cita.class);
		verify(citaRepo).save(captor.capture());
		assertFalse(captor.getValue().getActivo());
		verify(citaRepo, never()).delete(any(Cita.class));
	}

	@Test
	void eliminarCitaConPacienteExigeMotivo() {
		Cita cita = Cita.builder()
				.idCita(44)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(5).build())
						.build())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(20).build())
				.atendido(false)
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(44, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);

		var ex = assertThrows(IllegalArgumentException.class, () -> service.eliminar(44, "  "));
		assertEquals("Debe indicar el motivo de cancelación", ex.getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void eliminarCitaConPacienteGuardaMotivo() {
		Cita cita = Cita.builder()
				.idCita(45)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(5).build())
						.build())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(20).build())
				.atendido(false)
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(45, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);

		service.eliminar(45, "  Paciente reprogramó  ");

		assertFalse(cita.getActivo());
		assertEquals("Paciente reprogramó", cita.getMotivoCancelacion());
		verify(citaRepo).save(cita);
	}

	@Test
	void eliminarRechazaCitaAtendidaConPaciente() {
		Cita cita = Cita.builder()
				.idCita(42)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(5).build())
						.build())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(20).build())
				.atendido(true)
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);

		var ex = assertThrows(IllegalArgumentException.class, () -> service.eliminar(42));
		assertEquals("No se puede anular una cita ya atendida", ex.getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void eliminarPermiteHuecoSinPacienteAunqueAtendidoSeaTrue() {
		Cita cita = Cita.builder()
				.idCita(43)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(5).build())
						.build())
				.atendido(true)
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(43, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);

		service.eliminar(43);

		verify(citaRepo).save(cita);
		assertFalse(cita.getActivo());
	}

	@Test
	void eliminarRechazaCitaDeOtroMedico() {
		Cita cita = Cita.builder()
				.idCita(42)
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(10)
						.empleado(Empleado.builder().idEmpleado(99).build())
						.build())
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(5);

		assertThrows(ResourceNotFoundException.class, () -> service.eliminar(42));
		verify(citaRepo, never()).save(any(Cita.class));
		verify(citaRepo, never()).delete(any(Cita.class));
	}

	@Test
	void registrarGuardaCitaActiva() {
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder().idProgramacionDetalle(10).build()));
		when(hcRepo.findById(20)).thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).build()));
		when(horarioRepo.findById(30)).thenReturn(Optional.of(Horario.builder().idHorario(30).idEmpresa(1).build()));
		when(citaRepo.save(any(Cita.class))).thenAnswer(inv -> inv.getArgument(0));

		CitaRequest req = new CitaRequest();
		req.setIdProgramacionDetalle(10);
		req.setIdHistoriaClinica(20);
		req.setIdHorario(30);

		service.registrar(req);

		ArgumentCaptor<Cita> captor = ArgumentCaptor.forClass(Cita.class);
		verify(citaRepo).save(captor.capture());
		assertTrue(captor.getValue().getActivo());
	}

	@Test
	void registrarRechazaHorarioYaReservado() {
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder().idProgramacionDetalle(10).build()));
		when(hcRepo.findById(20)).thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).build()));
		when(horarioRepo.findById(30)).thenReturn(Optional.of(Horario.builder().idHorario(30).idEmpresa(1).build()));
		when(citaRepo.horarioOcupado(10, 30, 0)).thenReturn(true);

		CitaRequest req = new CitaRequest();
		req.setIdProgramacionDetalle(10);
		req.setIdHistoriaClinica(20);
		req.setIdHorario(30);

		var ex = assertThrows(IllegalArgumentException.class, () -> service.registrar(req));
		assertEquals("El horario ya está reservado", ex.getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	private Cita citaDe(boolean atendida) {
		return Cita.builder()
				.idCita(42)
				.programacionDetalle(ProgramacionDetalle.builder().idProgramacionDetalle(10).build())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(20).build())
				.atendido(atendida)
				.activo(true)
				.build();
	}

	private CitaRequest pedidoModificar(Boolean atendido, String diagnostico) {
		CitaRequest req = new CitaRequest();
		req.setIdCita(42);
		req.setIdProgramacionDetalle(10);
		req.setIdHistoriaClinica(20);
		req.setIdHorario(30);
		req.setAtendido(atendido);
		req.setDiagnostico(diagnostico);
		if (Boolean.TRUE.equals(atendido)) {
			req.setMotivo("Dolor");
		}
		return req;
	}

	@Test
	void secretariaNoPuedeAtenderCita() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(false)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(false);

		assertThrows(org.springframework.security.access.AccessDeniedException.class,
				() -> service.modificar(pedidoModificar(true, "Caries")));
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void secretariaNoPuedeModificarCitaAtendida() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(true)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(false);

		var ex = assertThrows(IllegalArgumentException.class,
				() -> service.modificar(pedidoModificar(false, null)));
		assertEquals("No se puede modificar una cita ya atendida", ex.getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void secretariaPuedeReprogramarCitaNoAtendida() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(false)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(false);
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder().idProgramacionDetalle(10).build()));
		when(hcRepo.findById(20)).thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).build()));
		when(horarioRepo.findById(30)).thenReturn(Optional.of(Horario.builder().idHorario(30).idEmpresa(1).build()));
		when(citaRepo.save(any(Cita.class))).thenAnswer(inv -> inv.getArgument(0));

		service.modificar(pedidoModificar(false, null));

		verify(citaRepo).horarioOcupado(10, 30, 42);
		verify(citaRepo).save(any(Cita.class));
	}

	@Test
	void medicoPuedeAtenderSuCita() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(false)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(true);
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder().idProgramacionDetalle(10).build()));
		when(hcRepo.findById(20)).thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).build()));
		when(horarioRepo.findById(30)).thenReturn(Optional.of(Horario.builder().idHorario(30).idEmpresa(1).build()));
		when(citaRepo.save(any(Cita.class))).thenAnswer(inv -> inv.getArgument(0));

		var r = service.modificar(pedidoModificar(true, "Caries"));

		assertTrue(r.getAtendido());
	}

	@Test
	void medicoRegistraTardeLaConsultaDeUnaCitaQueElCronMarcoNoAsistio() {
		// El cron deja la cita en estado 2 (no asistió) y desactiva el día ya pasado.
		var detalle = ProgramacionDetalle.builder()
				.idProgramacionDetalle(10)
				.fecha(java.time.LocalDate.now().minusDays(3))
				.activo(false)
				.empleado(Empleado.builder().idEmpleado(5).build())
				.build();
		Cita noAsistio = Cita.builder()
				.idCita(42)
				.programacionDetalle(detalle)
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(20).build())
				.atendido(false)
				.estado(2)
				.activo(true)
				.build();
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(noAsistio));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(5);
		when(currentUser.puedeAtenderCitas()).thenReturn(true);
		when(pdRepo.findById(10)).thenReturn(Optional.of(detalle));
		when(hcRepo.findById(20)).thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).build()));
		when(horarioRepo.findById(30)).thenReturn(Optional.of(Horario.builder().idHorario(30).idEmpresa(1).build()));
		when(citaRepo.save(any(Cita.class))).thenAnswer(inv -> inv.getArgument(0));

		var r = service.modificar(pedidoModificar(true, "Caries"));

		ArgumentCaptor<Cita> guardada = ArgumentCaptor.forClass(Cita.class);
		verify(citaRepo).save(guardada.capture());
		assertTrue(guardada.getValue().getAtendido());
		assertEquals("Caries", guardada.getValue().getDiagnostico());
		// Al registrarse la consulta deja de ser "no asistió".
		assertEquals(null, guardada.getValue().getEstado());
		assertTrue(r.getAtendido());
	}

	@Test
	void registrarRechazaDiaPasadoODesactivado() {
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder()
				.idProgramacionDetalle(10).fecha(java.time.LocalDate.now().minusDays(1)).activo(true).build()));
		CitaRequest req = new CitaRequest();
		req.setIdProgramacionDetalle(10);
		req.setIdHistoriaClinica(20);
		req.setIdHorario(30);

		var ex = assertThrows(IllegalArgumentException.class, () -> service.registrar(req));
		assertEquals("El día seleccionado ya no está disponible", ex.getMessage());

		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder()
				.idProgramacionDetalle(10).fecha(java.time.LocalDate.now()).activo(false).build()));
		assertThrows(IllegalArgumentException.class, () -> service.registrar(req));
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void reprogramarAUnDiaPasadoSeRechaza() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(false)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(false);
		when(pdRepo.findById(11)).thenReturn(Optional.of(ProgramacionDetalle.builder()
				.idProgramacionDetalle(11).fecha(java.time.LocalDate.now().minusDays(2)).activo(false).build()));
		CitaRequest req = pedidoModificar(false, null);
		req.setIdProgramacionDetalle(11);

		var ex = assertThrows(IllegalArgumentException.class, () -> service.modificar(req));
		assertEquals("El día seleccionado ya no está disponible", ex.getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void atenderSinMotivoODiagnosticoSeRechaza() {
		when(citaRepo.findByIdActivaPorEmpresa(42, 1)).thenReturn(Optional.of(citaDe(false)));
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(1);
		when(currentUser.puedeAtenderCitas()).thenReturn(true);
		when(pdRepo.findById(10)).thenReturn(Optional.of(ProgramacionDetalle.builder().idProgramacionDetalle(10).build()));

		CitaRequest sinMotivo = pedidoModificar(true, "Caries");
		sinMotivo.setMotivo("  ");
		assertEquals("El motivo de la consulta es obligatorio",
				assertThrows(IllegalArgumentException.class, () -> service.modificar(sinMotivo)).getMessage());

		CitaRequest sinDiagnostico = pedidoModificar(true, null);
		assertEquals("El diagnóstico es obligatorio",
				assertThrows(IllegalArgumentException.class, () -> service.modificar(sinDiagnostico)).getMessage());
		verify(citaRepo, never()).save(any(Cita.class));
	}

	@Test
	void historialDelPacienteSeLimitaAlMedicoQueLoConsulta() {
		var paging = org.springframework.data.domain.PageRequest.of(0, 3);
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(null);
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(5);
		when(citaRepo.listaHistorialCitaClientePorEmpleado("42666363", 5, paging))
				.thenReturn(org.springframework.data.domain.Page.empty(paging));

		service.listaHistorialCitaCliente("42666363", paging);

		verify(citaRepo).listaHistorialCitaClientePorEmpleado("42666363", 5, paging);
		verify(citaRepo, never()).listaHistorialCitaCliente("42666363", paging);
	}

	@Test
	void historialDelPacienteSinRestriccionNoFiltraPorMedico() {
		var paging = org.springframework.data.domain.PageRequest.of(0, 3);
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(null);
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(null);
		when(citaRepo.listaHistorialCitaCliente("42666363", paging))
				.thenReturn(org.springframework.data.domain.Page.empty(paging));

		service.listaHistorialCitaCliente("42666363", paging);

		verify(citaRepo).listaHistorialCitaCliente("42666363", paging);
	}
}

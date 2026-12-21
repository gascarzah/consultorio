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
}

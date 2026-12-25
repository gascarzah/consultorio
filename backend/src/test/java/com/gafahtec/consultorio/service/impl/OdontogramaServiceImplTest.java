package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.consultorio.HistoriaClinica;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IHistoriaClinicaRepository;
import com.gafahtec.consultorio.repository.IOdontogramaProcedimientoRepository;
import com.gafahtec.consultorio.repository.IOdontogramaRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class OdontogramaServiceImplTest {

	private IOdontogramaRepository odontogramaRepo;
	private IOdontogramaProcedimientoRepository procedimientoRepo;
	private IHistoriaClinicaRepository hcRepo;
	private CurrentUserService currentUser;
	private OdontogramaServiceImpl service;

	@BeforeEach
	void setUp() {
		odontogramaRepo = mock(IOdontogramaRepository.class);
		procedimientoRepo = mock(IOdontogramaProcedimientoRepository.class);
		hcRepo = mock(IHistoriaClinicaRepository.class);
		currentUser = mock(CurrentUserService.class);
		service = new OdontogramaServiceImpl(odontogramaRepo, procedimientoRepo, hcRepo,
				mock(ICitaRepository.class), currentUser, new ObjectMapper());
		when(hcRepo.findById(20))
				.thenReturn(Optional.of(HistoriaClinica.builder().idHistoriaClinica(20).activo(true).build()));
		when(procedimientoRepo.historialPorHistoria(20)).thenReturn(List.of());
	}

	@Test
	void medicoNoVeElOdontogramaDeUnPacienteAjeno() {
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(5);
		when(hcRepo.esPacienteDeMedico(20, 5)).thenReturn(false);

		assertThrows(ResourceNotFoundException.class, () -> service.obtenerActual(20));
		assertThrows(ResourceNotFoundException.class, () -> service.historial(20, null, null));
	}

	@Test
	void medicoVeElOdontogramaDeSuPaciente() {
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(5);
		when(hcRepo.esPacienteDeMedico(20, 5)).thenReturn(true);

		assertDoesNotThrow(() -> service.historial(20, null, null));
	}

	@Test
	void sinRestriccionDeMedicoNoConsultaSusPacientes() {
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(null);

		assertDoesNotThrow(() -> service.historial(20, null, null));
	}
}

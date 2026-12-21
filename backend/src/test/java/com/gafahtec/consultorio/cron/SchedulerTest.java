package com.gafahtec.consultorio.cron;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.gafahtec.consultorio.dto.request.ProgramacionRequest;
import com.gafahtec.consultorio.model.auth.Empresa;
import com.gafahtec.consultorio.repository.IEmpresaRepository;
import com.gafahtec.consultorio.service.ICitaService;
import com.gafahtec.consultorio.service.IProgramacionDetalleService;
import com.gafahtec.consultorio.service.IProgramacionService;

@ExtendWith(MockitoExtension.class)
class SchedulerTest {

	@Mock
	private IProgramacionService iProgramacionService;
	@Mock
	private IProgramacionDetalleService iProgramacionDetalleService;
	@Mock
	private ICitaService iCitaService;
	@Mock
	private IEmpresaRepository iEmpresaRepository;

	@InjectMocks
	private Scheduler scheduler;

	@Test
	void registrarProgramacionAutomatica_enviaLaEmpresaDeCadaClinica() {
		var e1 = new Empresa();
		e1.setIdEmpresa(1);
		var e2 = new Empresa();
		e2.setIdEmpresa(2);
		when(iEmpresaRepository.findByActivoTrue()).thenReturn(List.of(e1, e2));

		scheduler.registrarProgramacionAutomatica();

		var captor = ArgumentCaptor.forClass(ProgramacionRequest.class);
		verify(iProgramacionService, atLeastOnce()).registrarSiNoExiste(captor.capture());
		var empresas = captor.getAllValues().stream().map(ProgramacionRequest::getIdEmpresa).toList();
		assertThat(empresas).doesNotContainNull().contains(1, 2);
		assertThat(empresas.stream().filter(id -> id == 1).count())
				.isEqualTo(empresas.stream().filter(id -> id == 2).count());
	}

	@Test
	void registrarProgramacionAutomatica_sinClinicasNoCreaNada() {
		when(iEmpresaRepository.findByActivoTrue()).thenReturn(List.of());

		scheduler.registrarProgramacionAutomatica();

		verify(iProgramacionService, never()).registrarSiNoExiste(any());
	}
}

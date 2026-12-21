package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.gafahtec.consultorio.dto.request.DictadoVozRequest;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.model.consultorio.Cita;
import com.gafahtec.consultorio.model.consultorio.DictadoVoz;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IDictadoVozRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class DictadoVozServiceImplTest {

	private IDictadoVozRepository repo;
	private ICitaRepository citaRepo;
	private CurrentUserService currentUser;
	private DictadoVozServiceImpl service;

	@BeforeEach
	void setUp() {
		repo = mock(IDictadoVozRepository.class);
		citaRepo = mock(ICitaRepository.class);
		currentUser = mock(CurrentUserService.class);
		service = new DictadoVozServiceImpl(repo, citaRepo, currentUser);
		when(repo.save(any(DictadoVoz.class))).thenAnswer(inv -> {
			DictadoVoz d = inv.getArgument(0);
			d.setIdDictadoVoz(7);
			return d;
		});
		when(currentUser.getCurrentUsuario()).thenReturn(Optional.empty());
	}

	private DictadoVozRequest request(Instant inicio, Instant fin) {
		DictadoVozRequest r = new DictadoVozRequest();
		r.setMotor("whisper");
		r.setModelo("large-v3");
		r.setCampo("  motivo-consulta ");
		r.setInicio(inicio);
		r.setFin(fin);
		r.setDuracionAudioSeg(11.5);
		r.setTiempoProcesoSeg(2.1);
		r.setTiempoTotalSeg(2.8);
		r.setCaracteres(120);
		r.setConfianza(0.93);
		return r;
	}

	@Test
	void registraTiemposYMetadatos() {
		Instant fin = Instant.now();
		Instant inicio = fin.minusSeconds(12);
		Usuario usuario = new Usuario();
		usuario.setEmail("dra@consultorio.test");
		Empleado empleado = new Empleado();
		empleado.setIdEmpleado(3);
		usuario.setEmpleado(empleado);
		when(currentUser.getCurrentUsuario()).thenReturn(Optional.of(usuario));

		var respuesta = service.registrar(request(inicio, fin));

		ArgumentCaptor<DictadoVoz> captor = ArgumentCaptor.forClass(DictadoVoz.class);
		verify(repo).save(captor.capture());
		DictadoVoz guardado = captor.getValue();
		assertEquals("motivo-consulta", guardado.getCampo());
		assertEquals("whisper", guardado.getMotor());
		assertEquals("dra@consultorio.test", guardado.getCreadoPor());
		assertEquals(3, guardado.getEmpleado().getIdEmpleado());
		assertEquals(120, guardado.getCaracteres());
		assertEquals(2.8, guardado.getTiempoTotalSeg(), 0.001);
		assertNull(guardado.getCaracteresCorregidos());
		assertNull(guardado.getCita());
		assertEquals(7, respuesta.idDictadoVoz());
		assertEquals(12.0, respuesta.duracionSeg(), 0.001);
	}

	@Test
	void rechazaFinAnteriorAlInicio() {
		Instant ahora = Instant.now();
		assertThrows(IllegalArgumentException.class,
				() -> service.registrar(request(ahora, ahora.minusSeconds(1))));
		verify(repo, never()).save(any());
	}

	@Test
	void rechazaDuracionIrreal() {
		Instant fin = Instant.now();
		assertThrows(IllegalArgumentException.class,
				() -> service.registrar(request(fin.minus(Duration.ofHours(2)), fin)));
	}

	@Test
	void rechazaMarcasEnElFuturoOMuyAntiguas() {
		Instant futuro = Instant.now().plus(Duration.ofHours(1));
		assertThrows(IllegalArgumentException.class,
				() -> service.registrar(request(futuro.minusSeconds(5), futuro)));
		Instant viejo = Instant.now().minus(Duration.ofDays(3));
		assertThrows(IllegalArgumentException.class,
				() -> service.registrar(request(viejo, viejo.plusSeconds(5))));
	}

	@Test
	void citaInexistenteDa404() {
		Instant fin = Instant.now();
		DictadoVozRequest r = request(fin.minusSeconds(5), fin);
		r.setIdCita(99);
		when(citaRepo.findById(99)).thenReturn(Optional.empty());
		assertThrows(ResourceNotFoundException.class, () -> service.registrar(r));
		verify(repo, never()).save(any());
	}

	@Test
	void medicoNoPuedeRegistrarEnCitaAjena() {
		Instant fin = Instant.now();
		DictadoVozRequest r = request(fin.minusSeconds(5), fin);
		r.setIdCita(10);
		Empleado otro = new Empleado();
		otro.setIdEmpleado(5);
		ProgramacionDetalle detalle = new ProgramacionDetalle();
		detalle.setEmpleado(otro);
		Cita cita = new Cita();
		cita.setProgramacionDetalle(detalle);
		when(citaRepo.findById(10)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(3);

		assertThrows(ResourceNotFoundException.class, () -> service.registrar(r));
		verify(repo, never()).save(any());
	}

	@Test
	void medicoRegistraEnSuCita() {
		Instant fin = Instant.now();
		DictadoVozRequest r = request(fin.minusSeconds(5), fin);
		r.setIdCita(10);
		Empleado yo = new Empleado();
		yo.setIdEmpleado(3);
		ProgramacionDetalle detalle = new ProgramacionDetalle();
		detalle.setEmpleado(yo);
		Cita cita = new Cita();
		cita.setProgramacionDetalle(detalle);
		when(citaRepo.findById(10)).thenReturn(Optional.of(cita));
		when(currentUser.getEmpleadoRestringidoParaMedico()).thenReturn(3);

		service.registrar(r);

		ArgumentCaptor<DictadoVoz> captor = ArgumentCaptor.forClass(DictadoVoz.class);
		verify(repo).save(captor.capture());
		assertEquals(cita, captor.getValue().getCita());
	}

	private DictadoVoz dictadoDe(String email) {
		return DictadoVoz.builder().idDictadoVoz(7).creadoPor(email).motor("whisper").caracteres(100)
				.fechaRegistro(LocalDateTime.now().minusMinutes(5)).build();
	}

	private void autenticadoComo(String email) {
		Usuario usuario = new Usuario();
		usuario.setEmail(email);
		when(currentUser.getCurrentUsuario()).thenReturn(Optional.of(usuario));
	}

	@Test
	void correccionDelMismoUsuarioSeGuarda() {
		DictadoVoz dictado = dictadoDe("dra@consultorio.test");
		when(repo.findById(7)).thenReturn(Optional.of(dictado));
		autenticadoComo("DRA@consultorio.test");

		service.registrarCorreccion(7, new DictadoVozRequest.Correccion(12, 95));

		verify(repo).save(dictado);
		assertEquals(12, dictado.getCaracteresCorregidos());
		assertEquals(95, dictado.getCaracteresFinales());
	}

	@Test
	void correccionSeSobrescribeConLaUltimaMedicion() {
		DictadoVoz dictado = dictadoDe("dra@consultorio.test");
		when(repo.findById(7)).thenReturn(Optional.of(dictado));
		autenticadoComo("dra@consultorio.test");

		service.registrarCorreccion(7, new DictadoVozRequest.Correccion(3, 100));
		service.registrarCorreccion(7, new DictadoVozRequest.Correccion(0, 100));

		assertEquals(0, dictado.getCaracteresCorregidos());
	}

	@Test
	void otroUsuarioNoPuedeCorregirDictadoAjeno() {
		when(repo.findById(7)).thenReturn(Optional.of(dictadoDe("dra@consultorio.test")));
		autenticadoComo("otro@consultorio.test");

		assertThrows(ResourceNotFoundException.class,
				() -> service.registrarCorreccion(7, new DictadoVozRequest.Correccion(1, 100)));
		verify(repo, never()).save(any());
	}

	@Test
	void correccionSinUsuarioODictadoSinAutorDa404() {
		when(repo.findById(7)).thenReturn(Optional.of(dictadoDe("dra@consultorio.test")));
		assertThrows(ResourceNotFoundException.class,
				() -> service.registrarCorreccion(7, new DictadoVozRequest.Correccion(1, 100)));

		when(repo.findById(8)).thenReturn(Optional.of(dictadoDe(null)));
		autenticadoComo("dra@consultorio.test");
		assertThrows(ResourceNotFoundException.class,
				() -> service.registrarCorreccion(8, new DictadoVozRequest.Correccion(1, 100)));

		when(repo.findById(9)).thenReturn(Optional.empty());
		assertThrows(ResourceNotFoundException.class,
				() -> service.registrarCorreccion(9, new DictadoVozRequest.Correccion(1, 100)));
		verify(repo, never()).save(any());
	}

	@Test
	void correccionIncoherenteOAntiguaSeRechaza() {
		DictadoVoz dictado = dictadoDe("dra@consultorio.test");
		when(repo.findById(7)).thenReturn(Optional.of(dictado));
		autenticadoComo("dra@consultorio.test");
		// La distancia no puede superar la longitud del texto más largo (100 dictados, 40 finales).
		assertThrows(IllegalArgumentException.class,
				() -> service.registrarCorreccion(7, new DictadoVozRequest.Correccion(101, 40)));

		dictado.setFechaRegistro(LocalDateTime.now().minusDays(2));
		assertThrows(IllegalArgumentException.class,
				() -> service.registrarCorreccion(7, new DictadoVozRequest.Correccion(1, 100)));
		verify(repo, never()).save(any());
	}
}

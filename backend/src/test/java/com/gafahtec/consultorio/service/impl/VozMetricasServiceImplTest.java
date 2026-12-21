package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.auth.TipoEmpleado;
import com.gafahtec.consultorio.model.consultorio.DictadoVoz;
import com.gafahtec.consultorio.repository.IDictadoVozRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class VozMetricasServiceImplTest {

	private IDictadoVozRepository repo;
	private CurrentUserService currentUser;
	private VozMetricasServiceImpl service;

	@BeforeEach
	void setUp() {
		repo = mock(IDictadoVozRepository.class);
		currentUser = mock(CurrentUserService.class);
		service = new VozMetricasServiceImpl(repo, currentUser);
	}

	private Empleado empleado(int id, String nombres, String apellido, String especialidad) {
		Empleado e = new Empleado();
		e.setIdEmpleado(id);
		e.setNombres(nombres);
		e.setApellidoPaterno(apellido);
		TipoEmpleado t = new TipoEmpleado();
		t.setNombre(especialidad);
		e.setTipoEmpleado(t);
		return e;
	}

	private DictadoVoz dictado(Empleado e, LocalDateTime inicio, Double audio, Double proceso, Double conf, Integer chars) {
		return DictadoVoz.builder().empleado(e).inicio(inicio).fin(inicio.plusSeconds(10)).motor("whisper")
				.duracionAudioSeg(audio).tiempoProcesoSeg(proceso).confianza(conf).caracteres(chars).build();
	}

	@Test
	void agregaPorProfesionalYPorDia() {
		Empleado ana = empleado(1, "Ana", "Pérez", "Odontólogo");
		Empleado luis = empleado(2, "Luis", "Rojas", "Odontólogo");
		var d1 = LocalDateTime.of(2026, 12, 1, 9, 0);
		var d2 = LocalDateTime.of(2026, 12, 2, 9, 0);
		var lista = List.of(
				dictado(ana, d1, 10.0, 2.0, 0.9, 100),
				dictado(ana, d2, 20.0, 4.0, 0.7, 200),
				dictado(luis, d1, 6.0, null, null, null));

		var r = VozMetricasServiceImpl.armar(d1.toLocalDate(), d2.toLocalDate(), lista);

		assertEquals(3, r.resumen().dictados());
		assertEquals(36.0, r.resumen().duracionAudioTotalSeg(), 0.001);
		assertEquals(3.0, r.resumen().tiempoProcesoMedioSeg(), 0.001); // ignora el nulo
		assertEquals(0.8, r.resumen().confianzaMedia(), 0.001);
		assertEquals(300, r.resumen().caracteresTotal());

		assertEquals(2, r.porProfesional().size());
		var primero = r.porProfesional().get(0); // el que más dictó
		assertEquals("Ana Pérez", primero.profesional());
		assertEquals("Odontólogo", primero.especialidad());
		assertEquals(2, primero.dictados());
		assertNull(r.porProfesional().get(1).tiempoProcesoMedioSeg());

		assertEquals(2, r.porDia().size());
		assertEquals(d1.toLocalDate(), r.porDia().get(0).fecha());
		assertEquals(2, r.porDia().get(0).dictados());
	}

	@Test
	void tiempoTotalYTasaDeCorreccionSoloSobreDictadosMedidos() {
		Empleado ana = empleado(1, "Ana", "Pérez", "Odontólogo");
		Empleado luis = empleado(2, "Luis", "Rojas", "Odontólogo");
		var d1 = LocalDateTime.of(2026, 12, 1, 9, 0);
		var a1 = dictado(ana, d1, 10.0, 2.0, 0.9, 100);
		a1.setTiempoTotalSeg(3.0);
		a1.setCaracteresCorregidos(10);
		var a2 = dictado(ana, d1, 10.0, 2.0, 0.9, 300);
		a2.setTiempoTotalSeg(5.0);
		a2.setCaracteresCorregidos(30);
		var sinMedir = dictado(ana, d1, 10.0, 2.0, 0.9, 1000); // no entra en la tasa
		var l1 = dictado(luis, d1, 10.0, 2.0, 0.9, 200);
		l1.setCaracteresCorregidos(0);

		var r = VozMetricasServiceImpl.armar(d1.toLocalDate(), d1.toLocalDate(), List.of(a1, a2, sinMedir, l1));

		assertEquals(4.0, r.resumen().tiempoTotalMedioSeg(), 0.001); // ignora los nulos
		assertEquals(3, r.resumen().dictadosConCorreccion());
		assertEquals(40.0 / 600.0, r.resumen().tasaCorreccion(), 0.001);
		var porAna = r.porProfesional().get(0);
		assertEquals("Ana Pérez", porAna.profesional());
		assertEquals(0.1, porAna.tasaCorreccion(), 0.001);
		assertEquals(0.0, r.porProfesional().get(1).tasaCorreccion(), 0.001);
		assertNull(r.porProfesional().get(1).tiempoTotalMedioSeg());

		String csv = new String(VozMetricasServiceImpl.aCsv(r), StandardCharsets.UTF_8);
		assertTrue(csv.contains("Tiempo total medio (s)"), csv);
		assertTrue(csv.contains(";Tasa de correccion\r\n"), csv);
		assertTrue(csv.contains("TOTAL;;4;40.000;;2.000;4.000;0.900;1600;0.067\r\n"), csv);
	}

	@Test
	void sinDatosDevuelveCeros() {
		var r = VozMetricasServiceImpl.armar(LocalDate.now(), LocalDate.now(), List.of());
		assertEquals(0, r.resumen().dictados());
		assertNull(r.resumen().tiempoProcesoMedioSeg());
		assertNull(r.resumen().tiempoTotalMedioSeg());
		assertNull(r.resumen().tasaCorreccion());
		assertEquals(0, r.resumen().dictadosConCorreccion());
		assertTrue(r.porProfesional().isEmpty());
		assertTrue(r.porDia().isEmpty());
	}

	@Test
	void csvTrayendoBomEscapadoYTotal() {
		Empleado raro = empleado(1, "=cmd\"x\"", "Pérez", "Odontólogo");
		var inicio = LocalDateTime.of(2026, 12, 1, 9, 0);
		var r = VozMetricasServiceImpl.armar(inicio.toLocalDate(), inicio.toLocalDate(),
				List.of(dictado(raro, inicio, 10.0, 2.0, 0.9, 100)));

		String csv = new String(VozMetricasServiceImpl.aCsv(r), StandardCharsets.UTF_8);

		assertTrue(csv.startsWith("\uFEFFProfesional;"));
		assertTrue(csv.contains("\"'=cmd\"\"x\"\" Pérez\""), csv); // sin fórmula activa, comillas duplicadas
		assertTrue(csv.contains("TOTAL;;1;10.000"));
	}

	@Test
	void rechazaRangoInvalido() {
		var hoy = LocalDate.now();
		assertThrows(IllegalArgumentException.class, () -> service.obtener(hoy, hoy.minusDays(1)));
		assertThrows(IllegalArgumentException.class, () -> service.obtener(hoy.minusDays(400), hoy));
	}

	@Test
	void superConsultaTodasLasEmpresasYAdminSoloLaSuya() {
		var hoy = LocalDate.now();
		when(currentUser.mustReturnEmptyLists()).thenReturn(false);
		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(null);
		service.obtener(hoy, hoy);
		verify(repo).findEntre(any(), any());

		when(currentUser.getEmpresaRestringidaParaAdmin()).thenReturn(4);
		service.obtener(hoy, hoy);
		verify(repo).findEntreDeEmpresa(any(), any(), eq(4));
	}

	@Test
	void usuarioSinEmpresaNoVeNada() {
		when(currentUser.mustReturnEmptyLists()).thenReturn(true);
		var hoy = LocalDate.now();
		assertEquals(0, service.obtener(hoy, hoy).resumen().dictados());
		verifyNoInteractions(repo);
	}
}

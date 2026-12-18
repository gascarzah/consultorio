package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.gafahtec.consultorio.config.VozProperties;
import com.gafahtec.consultorio.exception.VozNoDisponibleException;

class VozServiceImplTest {

	private VozProperties props;
	private MockRestServiceServer server;
	private VozServiceImpl servicio;

	@BeforeEach
	void setUp() {
		props = new VozProperties();
		var builder = RestClient.builder().baseUrl("http://whisper.test");
		server = MockRestServiceServer.bindTo(builder).build();
		var cliente = builder.build();
		servicio = new VozServiceImpl(props, cliente, cliente);
	}

	private MockMultipartFile audio() {
		return new MockMultipartFile("audio", "paciente-juan-perez.webm", "audio/webm", new byte[] { 1, 2, 3 });
	}

	@Test
	void transcribirDevuelveTextoYTiempos() {
		server.expect(requestTo("http://whisper.test/transcribir"))
				.andExpect(method(HttpMethod.POST))
				.andExpect(header("Content-Type", org.hamcrest.Matchers.startsWith("multipart/form-data")))
				.andRespond(withSuccess("""
						{"texto":"dolor en la pieza 18","duracion_audio":7.5,"tiempo_proceso":0.9,
						 "confianza":0.82,"dudosas":[{"palabra":"pieza","probabilidad":0.31}],
						 "idioma":"es","modelo":"large-v3","dispositivo":"cuda","extra":1}
						""", MediaType.APPLICATION_JSON));

		var r = servicio.transcribir(audio(), "ES");

		assertEquals("dolor en la pieza 18", r.texto());
		assertEquals(7.5, r.duracionAudio());
		assertEquals(0.9, r.tiempoProceso());
		assertEquals(0.82, r.confianza());
		assertEquals(1, r.dudosas().size());
		assertEquals("pieza", r.dudosas().get(0).palabra());
		assertEquals(0.31, r.dudosas().get(0).probabilidad());
		assertEquals("large-v3", r.modelo());
		server.verify();
	}

	@Test
	void sinDudosasDevuelveListaVacia() {
		server.expect(requestTo("http://whisper.test/transcribir"))
				.andRespond(withSuccess("""
						{"texto":"control","duracion_audio":1.0,"tiempo_proceso":0.2}
						""", MediaType.APPLICATION_JSON));

		var r = servicio.transcribir(audio(), null);

		assertEquals(0, r.dudosas().size());
		server.verify();
	}

	@Test
	void errorDelServicioSeTraduceANoDisponible() {
		server.expect(requestTo("http://whisper.test/transcribir")).andRespond(withServerError());

		assertThrows(VozNoDisponibleException.class, () -> servicio.transcribir(audio(), null));
	}

	@Test
	void audioInvalidoSeTraduceAIllegalArgument() {
		server.expect(requestTo("http://whisper.test/transcribir"))
				.andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
						.contentType(MediaType.APPLICATION_JSON)
						.body("{\"detail\":\"No se pudo procesar el audio: InvalidDataError\"}"));

		var ex = assertThrows(IllegalArgumentException.class, () -> servicio.transcribir(audio(), "es"));

		assertTrue(ex.getMessage().contains("InvalidDataError"));
	}

	@Test
	void rechazaAudioVacioIdiomaInvalidoYFormatoNoPermitido() {
		var vacio = new MockMultipartFile("audio", "a.webm", "audio/webm", new byte[0]);
		assertThrows(IllegalArgumentException.class, () -> servicio.transcribir(vacio, "es"));
		assertThrows(IllegalArgumentException.class, () -> servicio.transcribir(audio(), "es-PE; drop"));

		var pdf = new MockMultipartFile("audio", "a.pdf", "application/pdf", new byte[] { 1 });
		assertThrows(IllegalArgumentException.class, () -> servicio.transcribir(pdf, "es"));
	}

	@Test
	void deshabilitadoDevuelveNoDisponibleSinLlamarAlServicio() {
		props.setEnabled(false);

		assertThrows(VozNoDisponibleException.class, () -> servicio.transcribir(audio(), "es"));
		assertFalse(servicio.estado().habilitado());
		server.verify();
	}

	@Test
	void estadoReflejaLaSaludDelServicio() {
		server.expect(requestTo("http://whisper.test/health"))
				.andRespond(withSuccess("{\"estado\":\"ok\",\"modelo\":\"large-v3\",\"dispositivo\":\"cuda\"}",
						MediaType.APPLICATION_JSON));
		var ok = servicio.estado();
		assertTrue(ok.disponible());
		assertEquals("cuda", ok.dispositivo());

		server.reset();
		server.expect(requestTo("http://whisper.test/health")).andRespond(withServerError());
		var caido = servicio.estado();
		assertTrue(caido.habilitado());
		assertFalse(caido.disponible());
	}
}

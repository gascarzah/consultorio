package com.gafahtec.consultorio.service.impl;

import java.io.IOException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.gafahtec.consultorio.config.VozProperties;
import com.gafahtec.consultorio.dto.response.PalabraDudosa;
import com.gafahtec.consultorio.dto.response.TranscripcionResponse;
import com.gafahtec.consultorio.dto.response.VozEstadoResponse;
import com.gafahtec.consultorio.exception.VozNoDisponibleException;
import com.gafahtec.consultorio.service.IVozService;

import lombok.extern.slf4j.Slf4j;

/**
 * Proxy hacia whisper-service. El audio y el texto son datos clínicos: no se guardan
 * ni se escriben en el log (solo tamaños y tiempos).
 */
@Service
@Slf4j
public class VozServiceImpl implements IVozService {

	private static final Pattern IDIOMA = Pattern.compile("^[a-z]{2,3}$");
	private static final Pattern EXTENSION = Pattern.compile("\\.[A-Za-z0-9]{2,5}$");
	private static final long MB = 1024L * 1024L;

	private final VozProperties props;
	private final RestClient cliente;
	private final RestClient clienteEstado;

	@Autowired
	public VozServiceImpl(VozProperties props) {
		this(props, crearCliente(props, props.getReadTimeoutMs()),
				crearCliente(props, props.getEstadoTimeoutMs()));
	}

	/** Para pruebas: permite inyectar clientes simulados. */
	VozServiceImpl(VozProperties props, RestClient cliente, RestClient clienteEstado) {
		this.props = props;
		this.cliente = cliente;
		this.clienteEstado = clienteEstado;
	}

	private static RestClient crearCliente(VozProperties props, int readTimeoutMs) {
		var http = HttpClient.newBuilder()
				.connectTimeout(Duration.ofMillis(props.getConnectTimeoutMs()))
				.build();
		var factory = new JdkClientHttpRequestFactory(http);
		factory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
		var builder = RestClient.builder().baseUrl(props.getUrl()).requestFactory(factory);
		if (props.getApiKey() != null && !props.getApiKey().isBlank()) {
			builder.defaultHeader("X-Api-Key", props.getApiKey());
		}
		return builder.build();
	}

	@Override
	public TranscripcionResponse transcribir(MultipartFile audio, String idioma) {
		if (!props.isEnabled()) {
			throw new VozNoDisponibleException("El dictado por voz local está deshabilitado.");
		}
		validar(audio);
		String lang = normalizarIdioma(idioma);

		byte[] bytes;
		try {
			bytes = audio.getBytes();
		} catch (IOException e) {
			throw new IllegalArgumentException("No se pudo leer el audio.");
		}
		final String nombre = nombreArchivo(audio.getOriginalFilename());

		var cuerpo = new LinkedMultiValueMap<String, Object>();
		cuerpo.add("audio", new ByteArrayResource(bytes) {
			@Override
			public String getFilename() {
				return nombre;
			}
		});
		if (lang != null) {
			cuerpo.add("idioma", lang);
		}

		RespuestaWhisper r;
		try {
			r = cliente.post()
					.uri("/transcribir")
					.contentType(MediaType.MULTIPART_FORM_DATA)
					.body(cuerpo)
					.retrieve()
					.body(RespuestaWhisper.class);
		} catch (RestClientResponseException e) {
			throw traducir(e);
		} catch (ResourceAccessException e) {
			log.warn("whisper-service no responde ({}): {}", props.getUrl(), e.getMessage());
			throw new VozNoDisponibleException(
					"El servicio de voz no responde. Verifique que whisper-service esté iniciado.", e);
		}
		if (r == null) {
			throw new VozNoDisponibleException("El servicio de voz devolvió una respuesta vacía.");
		}

		log.info("Dictado transcrito: bytes={} audio={}s proceso={}s", bytes.length,
				r.duracionAudio(), r.tiempoProceso());
		return new TranscripcionResponse(r.texto() == null ? "" : r.texto(), r.duracionAudio(),
				r.tiempoProceso(), r.confianza(), r.dudosas() == null ? List.of() : r.dudosas(),
				r.idioma(), r.modelo(), r.dispositivo());
	}

	@Override
	public VozEstadoResponse estado() {
		if (!props.isEnabled()) {
			return new VozEstadoResponse(false, false, null, null);
		}
		try {
			var h = clienteEstado.get().uri("/health").retrieve().body(SaludWhisper.class);
			boolean listo = h != null && "ok".equals(h.estado());
			return new VozEstadoResponse(true, listo, h == null ? null : h.modelo(),
					h == null ? null : h.dispositivo());
		} catch (RuntimeException e) {
			log.debug("whisper-service no disponible: {}", e.getMessage());
			return new VozEstadoResponse(true, false, null, null);
		}
	}

	private void validar(MultipartFile audio) {
		if (audio == null || audio.isEmpty()) {
			throw new IllegalArgumentException("El audio está vacío.");
		}
		if (audio.getSize() > props.getMaxAudioMb() * MB) {
			throw new IllegalArgumentException("El audio supera " + props.getMaxAudioMb() + " MB.");
		}
		String tipo = audio.getContentType();
		if (tipo != null && !tipo.startsWith("audio/") && !tipo.startsWith("video/webm")
				&& !tipo.equals("application/octet-stream")) {
			throw new IllegalArgumentException("Formato de audio no permitido.");
		}
	}

	private String normalizarIdioma(String idioma) {
		if (idioma == null || idioma.isBlank()) {
			return null;
		}
		String lang = idioma.trim().toLowerCase();
		if (!IDIOMA.matcher(lang).matches()) {
			throw new IllegalArgumentException("Idioma inválido.");
		}
		return lang;
	}

	/** Conserva solo una extensión segura: el nombre original puede traer rutas o datos del paciente. */
	private String nombreArchivo(String original) {
		if (original != null) {
			var m = EXTENSION.matcher(original);
			if (m.find()) {
				return "dictado" + m.group().toLowerCase();
			}
		}
		return "dictado.webm";
	}

	private RuntimeException traducir(RestClientResponseException e) {
		int status = e.getStatusCode().value();
		String detalle = detalle(e);
		if (status == 400 || status == 413 || status == 422) {
			return new IllegalArgumentException(detalle != null ? detalle : "El audio no se pudo procesar.");
		}
		if (status == 401 || status == 403) {
			log.error("whisper-service rechazó la clave de API (revise VOZ_API_KEY / WHISPER_API_KEY).");
			return new VozNoDisponibleException("El servicio de voz rechazó la conexión (clave de API).", e);
		}
		log.error("whisper-service respondió {}", status);
		return new VozNoDisponibleException("El servicio de voz falló (" + status + ").", e);
	}

	@SuppressWarnings("unchecked")
	private String detalle(RestClientResponseException e) {
		try {
			Map<String, Object> cuerpo = e.getResponseBodyAs(Map.class);
			Object d = cuerpo == null ? null : cuerpo.get("detail");
			return d instanceof String s ? s : null;
		} catch (RuntimeException ex) {
			return null;
		}
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record RespuestaWhisper(
			String texto,
			@JsonProperty("duracion_audio") Double duracionAudio,
			@JsonProperty("tiempo_proceso") Double tiempoProceso,
			Double confianza,
			List<PalabraDudosa> dudosas,
			String idioma,
			String modelo,
			String dispositivo) {
	}

	@JsonIgnoreProperties(ignoreUnknown = true)
	record SaludWhisper(String estado, String modelo, String dispositivo) {
	}
}

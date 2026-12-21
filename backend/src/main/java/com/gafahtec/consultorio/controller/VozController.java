package com.gafahtec.consultorio.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.gafahtec.consultorio.dto.request.DictadoVozRequest;
import com.gafahtec.consultorio.dto.response.DictadoVozResponse;
import com.gafahtec.consultorio.dto.response.TranscripcionResponse;
import com.gafahtec.consultorio.dto.response.VozEstadoResponse;
import com.gafahtec.consultorio.dto.response.VozMetricasResponse;
import com.gafahtec.consultorio.service.IDictadoVozService;
import com.gafahtec.consultorio.service.IVozMetricasService;
import com.gafahtec.consultorio.service.IVozService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Dictado por voz: transcripción local con whisper-service (el audio no sale de la red). */
@RestController
@RequestMapping("/voz")
@RequiredArgsConstructor
@PreAuthorize("@authz.canAccessApp()")
public class VozController {

	private final IVozService vozService;
	private final IDictadoVozService dictadoVozService;
	private final IVozMetricasService metricasService;

	@PostMapping(value = "/transcribir", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<TranscripcionResponse> transcribir(
			@RequestPart("audio") MultipartFile audio,
			@RequestParam(required = false) String idioma) {
		return ResponseEntity.ok(vozService.transcribir(audio, idioma));
	}

	@GetMapping("/estado")
	public ResponseEntity<VozEstadoResponse> estado() {
		return ResponseEntity.ok(vozService.estado());
	}

	/** Métricas de uso del dictado (HU045): SUPER ve todo, ADMIN solo su empresa. */
	@GetMapping("/metricas")
	@PreAuthorize("@authz.isSuperOrAdmin()")
	public ResponseEntity<VozMetricasResponse> metricas(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
		return ResponseEntity.ok(metricasService.obtener(desde, hasta));
	}

	@GetMapping("/metricas/exportar")
	@PreAuthorize("@authz.isSuperOrAdmin()")
	public ResponseEntity<byte[]> exportarMetricas(
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
				.header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"metricas-dictado-voz.csv\"")
				.body(metricasService.exportarCsv(desde, hasta));
	}

	/** Auditoría de tiempos del dictado (HU043): el front lo llama al terminar cada dictado. */
	@PostMapping("/dictados")
	public ResponseEntity<DictadoVozResponse> registrarDictado(@Valid @RequestBody DictadoVozRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dictadoVozService.registrar(request));
	}

	/** Corrección manual del texto dictado (HU045): solo números, el front nunca envía el texto. */
	@PatchMapping("/dictados/{id}/correccion")
	public ResponseEntity<Void> registrarCorreccion(@PathVariable Integer id,
			@Valid @RequestBody DictadoVozRequest.Correccion correccion) {
		dictadoVozService.registrarCorreccion(id, correccion);
		return ResponseEntity.noContent().build();
	}
}

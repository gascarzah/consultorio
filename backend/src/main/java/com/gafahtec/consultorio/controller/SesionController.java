package com.gafahtec.consultorio.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.dto.response.SesionResponse;
import com.gafahtec.consultorio.service.ISesionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/session")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
@Tag(name = "Sesiones", description = "Sesiones del usuario autenticado")
public class SesionController {

	private final ISesionService sesionService;

	@Operation(summary = "Listar sesiones activas", description = "Sesiones abiertas del usuario autenticado; marca la actual.")
	@GetMapping("/active")
	public ResponseEntity<List<SesionResponse>> listar(@RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
		return ResponseEntity.ok(sesionService.listar(jwtDe(authorization)));
	}

	@Operation(summary = "Renovar la sesión actual", description = "Emite un token nuevo, hasta la duración máxima de la sesión.")
	@PostMapping("/refresh")
	public ResponseEntity<AuthenticationResponse> renovar(@RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
		return ResponseEntity.ok(sesionService.renovar(jwtDe(authorization)));
	}

	@Operation(summary = "Terminar todas las demás sesiones", description = "Cierra todas las sesiones propias salvo la actual.")
	@DeleteMapping("/terminate-all")
	public ResponseEntity<Map<String, Object>> terminarOtras(@RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
		int cerradas = sesionService.terminarOtras(jwtDe(authorization));
		return ResponseEntity.ok(Map.of("message", "Sesiones cerradas", "cerradas", cerradas));
	}

	@Operation(summary = "Terminar una sesión", description = "Cierra una sesión propia distinta de la actual.")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> terminar(@PathVariable Integer id,
			@RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
		sesionService.terminar(id, jwtDe(authorization));
		return ResponseEntity.noContent().build();
	}

	private String jwtDe(String authorization) {
		return authorization.startsWith("Bearer ") ? authorization.substring(7) : authorization;
	}
}

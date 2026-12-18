package com.gafahtec.consultorio.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.gafahtec.consultorio.dto.request.OdontogramaRequest;
import com.gafahtec.consultorio.dto.response.OdontogramaProcedimientoResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResumenResponse;
import com.gafahtec.consultorio.service.IOdontogramaService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/odontogramas")
@RequiredArgsConstructor
@PreAuthorize("@authz.canAccessMenu('listar-consulta','listar-historia-clinica','listar-cita')")
public class OdontogramaController {

	private final IOdontogramaService odontogramaService;

	/** Última versión; 204 si la historia aún no tiene odontograma. */
	@GetMapping("/historia/{idHistoriaClinica}/actual")
	public ResponseEntity<OdontogramaResponse> actual(@PathVariable Integer idHistoriaClinica) {
		var respuesta = odontogramaService.obtenerActual(idHistoriaClinica);
		return respuesta == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(respuesta);
	}

	@GetMapping("/historia/{idHistoriaClinica}/versiones")
	public ResponseEntity<List<OdontogramaResumenResponse>> versiones(@PathVariable Integer idHistoriaClinica) {
		return ResponseEntity.ok(odontogramaService.listarVersiones(idHistoriaClinica));
	}

	@GetMapping("/historia/{idHistoriaClinica}/historial")
	public ResponseEntity<List<OdontogramaProcedimientoResponse>> historial(
			@PathVariable Integer idHistoriaClinica,
			@RequestParam(required = false) Integer pieza,
			@RequestParam(required = false) String procedimiento) {
		return ResponseEntity.ok(odontogramaService.historial(idHistoriaClinica, pieza, procedimiento));
	}

	@GetMapping("/{id}")
	public ResponseEntity<OdontogramaResponse> obtener(@PathVariable Integer id) {
		return ResponseEntity.ok(odontogramaService.obtener(id));
	}

	@PostMapping
	public ResponseEntity<OdontogramaResponse> registrar(@Valid @RequestBody OdontogramaRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(odontogramaService.registrar(request));
	}
}

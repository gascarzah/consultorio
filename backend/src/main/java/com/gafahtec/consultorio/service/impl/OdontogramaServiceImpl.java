package com.gafahtec.consultorio.service.impl;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gafahtec.consultorio.dto.request.OdontogramaEventoRequest;
import com.gafahtec.consultorio.dto.request.OdontogramaRequest;
import com.gafahtec.consultorio.dto.response.OdontogramaProcedimientoResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResumenResponse;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.consultorio.HistoriaClinica;
import com.gafahtec.consultorio.model.consultorio.Odontograma;
import com.gafahtec.consultorio.model.consultorio.OdontogramaProcedimiento;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IHistoriaClinicaRepository;
import com.gafahtec.consultorio.repository.IOdontogramaProcedimientoRepository;
import com.gafahtec.consultorio.repository.IOdontogramaRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IOdontogramaService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OdontogramaServiceImpl implements IOdontogramaService {

	private static final int MAX_DATOS_CHARS = 400_000;
	private static final Set<String> SUPERFICIES = Set.of("vestibular", "mesial", "oclusal", "distal", "lingual");
	private static final Set<String> ESTADOS = Set.of("rojo", "azul");
	private static final Set<String> ACCIONES = Set.of(OdontogramaProcedimiento.APLICAR,
			OdontogramaProcedimiento.QUITAR);

	private final IOdontogramaRepository odontogramaRepository;
	private final IOdontogramaProcedimientoRepository procedimientoRepository;
	private final IHistoriaClinicaRepository historiaClinicaRepository;
	private final ICitaRepository citaRepository;
	private final CurrentUserService currentUserService;
	private final ObjectMapper objectMapper;

	@Override
	@Transactional(readOnly = true)
	public OdontogramaResponse obtenerActual(Integer idHistoriaClinica) {
		cargarHistoria(idHistoriaClinica);
		return odontogramaRepository.findFirstByHistoriaClinica_IdHistoriaClinicaOrderByVersionDesc(idHistoriaClinica)
				.map(this::toResponse)
				.orElse(null);
	}

	@Override
	@Transactional(readOnly = true)
	public OdontogramaResponse obtener(Integer idOdontograma) {
		var odontograma = odontogramaRepository.findById(idOdontograma)
				.orElseThrow(() -> new ResourceNotFoundException("Odontograma no encontrado"));
		cargarHistoria(odontograma.getHistoriaClinica().getIdHistoriaClinica());
		return toResponse(odontograma);
	}

	@Override
	@Transactional(readOnly = true)
	public List<OdontogramaResumenResponse> listarVersiones(Integer idHistoriaClinica) {
		cargarHistoria(idHistoriaClinica);
		return odontogramaRepository.findByHistoriaClinica_IdHistoriaClinicaOrderByVersionDesc(idHistoriaClinica)
				.stream()
				.map(o -> OdontogramaResumenResponse.builder()
						.idOdontograma(o.getIdOdontograma())
						.version(o.getVersion())
						.fecha(o.getFecha())
						.idCita(o.getCita() != null ? o.getCita().getIdCita() : null)
						.creadoPor(o.getCreadoPor())
						.observaciones(o.getObservaciones())
						.totalEventos(o.getProcedimientos().size())
						.build())
				.toList();
	}

	@Override
	@Transactional
	public OdontogramaResponse registrar(OdontogramaRequest request) {
		HistoriaClinica historia = cargarHistoria(request.getIdHistoriaClinica());
		validarDatos(request.getDatos());

		var odontograma = Odontograma.builder()
				.historiaClinica(historia)
				.fecha(LocalDateTime.now())
				.observaciones(request.getObservaciones())
				.datos(serializar(request.getDatos()))
				.creadoPor(currentUserService.getCurrentUsuario().map(u -> u.getEmail()).orElse(null))
				.build();

		if (request.getIdCita() != null) {
			var cita = citaRepository.findById(request.getIdCita())
					.orElseThrow(() -> new ResourceNotFoundException("Cita no encontrada"));
			if (cita.getHistoriaClinica() == null
					|| !historia.getIdHistoriaClinica().equals(cita.getHistoriaClinica().getIdHistoriaClinica())) {
				throw new IllegalArgumentException("La cita no pertenece a la historia clínica indicada");
			}
			Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
			if (idMedico != null) {
				var detalle = cita.getProgramacionDetalle();
				boolean esSuya = detalle != null && detalle.getEmpleado() != null
						&& idMedico.equals(detalle.getEmpleado().getIdEmpleado());
				if (!esSuya) {
					throw new ResourceNotFoundException("Cita no encontrada");
				}
			}
			odontograma.setCita(cita);
		}

		int siguiente = odontogramaRepository
				.findFirstByHistoriaClinica_IdHistoriaClinicaOrderByVersionDesc(historia.getIdHistoriaClinica())
				.map(o -> o.getVersion() + 1)
				.orElse(1);
		odontograma.setVersion(siguiente);

		if (request.getEventos() != null) {
			for (OdontogramaEventoRequest e : request.getEventos()) {
				validarEvento(e);
				odontograma.getProcedimientos().add(OdontogramaProcedimiento.builder()
						.odontograma(odontograma)
						.pieza(e.getPieza())
						.superficie(e.getSuperficie())
						.procedimiento(e.getProcedimiento())
						.estado(e.getEstado())
						.accion(e.getAccion())
						.fecha(odontograma.getFecha())
						.build());
			}
		}

		return toResponse(odontogramaRepository.save(odontograma));
	}

	@Override
	@Transactional(readOnly = true)
	public List<OdontogramaProcedimientoResponse> historial(Integer idHistoriaClinica, Integer pieza,
			String procedimiento) {
		cargarHistoria(idHistoriaClinica);
		return procedimientoRepository.historialPorHistoria(idHistoriaClinica).stream()
				.filter(p -> pieza == null || pieza.equals(p.getPieza()))
				.filter(p -> procedimiento == null || procedimiento.isBlank()
						|| procedimiento.equals(p.getProcedimiento()))
				.map(this::toEventoResponse)
				.toList();
	}

	private HistoriaClinica cargarHistoria(Integer idHistoriaClinica) {
		var historia = historiaClinicaRepository.findById(idHistoriaClinica)
				.filter(HistoriaClinica::getActivo)
				.orElseThrow(() -> new ResourceNotFoundException(
						"Historia clínica no encontrada con ID: " + idHistoriaClinica));
		if (historia.getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(historia.getEmpresa().getIdEmpresa());
		}
		// Un médico solo ve a los pacientes con los que tiene una cita (igual que en historias clínicas).
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		if (idMedico != null && !historiaClinicaRepository.esPacienteDeMedico(idHistoriaClinica, idMedico)) {
			throw new ResourceNotFoundException("Historia clínica no encontrada con ID: " + idHistoriaClinica);
		}
		return historia;
	}

	private void validarDatos(JsonNode datos) {
		if (datos == null || !datos.isObject()) {
			throw new IllegalArgumentException("datos debe ser un objeto con las piezas del odontograma");
		}
		datos.fieldNames().forEachRemaining(k -> {
			if (!piezaValida(parsePieza(k))) {
				throw new IllegalArgumentException("Pieza dental inválida en datos: " + k);
			}
		});
	}

	private void validarEvento(OdontogramaEventoRequest e) {
		if (!piezaValida(e.getPieza())) {
			throw new IllegalArgumentException("Pieza dental inválida: " + e.getPieza());
		}
		if (e.getSuperficie() != null && !e.getSuperficie().isBlank() && !SUPERFICIES.contains(e.getSuperficie())) {
			throw new IllegalArgumentException("Superficie inválida: " + e.getSuperficie());
		}
		if (e.getSuperficie() != null && e.getSuperficie().isBlank()) {
			e.setSuperficie(null);
		}
		if (e.getEstado() != null && !e.getEstado().isBlank() && !ESTADOS.contains(e.getEstado())) {
			throw new IllegalArgumentException("Estado inválido: " + e.getEstado());
		}
		if (e.getEstado() != null && e.getEstado().isBlank()) {
			e.setEstado(null);
		}
		if (!ACCIONES.contains(e.getAccion())) {
			throw new IllegalArgumentException("Acción inválida: " + e.getAccion());
		}
		if (!e.getProcedimiento().matches("[a-z0-9_]{2,40}")) {
			throw new IllegalArgumentException("Procedimiento inválido: " + e.getProcedimiento());
		}
	}

	private static Integer parsePieza(String valor) {
		try {
			return Integer.valueOf(valor);
		} catch (NumberFormatException ex) {
			return null;
		}
	}

	/** Numeración FDI: permanentes 11-18, 21-28, 31-38, 41-48; temporales 51-55, 61-65, 71-75, 81-85. */
	private static boolean piezaValida(Integer pieza) {
		if (pieza == null) {
			return false;
		}
		int cuadrante = pieza / 10;
		int numero = pieza % 10;
		if (cuadrante >= 1 && cuadrante <= 4) {
			return numero >= 1 && numero <= 8;
		}
		if (cuadrante >= 5 && cuadrante <= 8) {
			return numero >= 1 && numero <= 5;
		}
		return false;
	}

	private String serializar(JsonNode datos) {
		try {
			String json = objectMapper.writeValueAsString(datos);
			if (json.length() > MAX_DATOS_CHARS) {
				throw new IllegalArgumentException("El odontograma es demasiado grande");
			}
			return json;
		} catch (JsonProcessingException ex) {
			throw new IllegalArgumentException("datos no es un JSON válido");
		}
	}

	private OdontogramaResponse toResponse(Odontograma o) {
		JsonNode datos;
		try {
			datos = objectMapper.readTree(o.getDatos());
		} catch (JsonProcessingException ex) {
			datos = objectMapper.createObjectNode();
		}
		return OdontogramaResponse.builder()
				.idOdontograma(o.getIdOdontograma())
				.idHistoriaClinica(o.getHistoriaClinica().getIdHistoriaClinica())
				.idCita(o.getCita() != null ? o.getCita().getIdCita() : null)
				.version(o.getVersion())
				.fecha(o.getFecha())
				.observaciones(o.getObservaciones())
				.creadoPor(o.getCreadoPor())
				.datos(datos)
				.eventos(o.getProcedimientos().stream().map(this::toEventoResponse).toList())
				.build();
	}

	private OdontogramaProcedimientoResponse toEventoResponse(OdontogramaProcedimiento p) {
		var o = p.getOdontograma();
		return OdontogramaProcedimientoResponse.builder()
				.idOdontogramaProcedimiento(p.getIdOdontogramaProcedimiento())
				.idOdontograma(o.getIdOdontograma())
				.version(o.getVersion())
				.idCita(o.getCita() != null ? o.getCita().getIdCita() : null)
				.pieza(p.getPieza())
				.superficie(p.getSuperficie())
				.procedimiento(p.getProcedimiento())
				.estado(p.getEstado())
				.accion(p.getAccion())
				.fecha(p.getFecha())
				.build();
	}
}

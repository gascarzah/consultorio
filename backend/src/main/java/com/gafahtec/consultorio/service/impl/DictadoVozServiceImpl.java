package com.gafahtec.consultorio.service.impl;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.dto.request.DictadoVozRequest;
import com.gafahtec.consultorio.dto.response.DictadoVozResponse;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.model.consultorio.DictadoVoz;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IDictadoVozRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IDictadoVozService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DictadoVozServiceImpl implements IDictadoVozService {

	/** Un dictado más largo que esto no es realista (el front corta a los 5 min). */
	private static final Duration DURACION_MAXIMA = Duration.ofHours(1);
	private static final Duration ADELANTO_RELOJ = Duration.ofMinutes(5);
	private static final Duration ANTIGUEDAD_MAXIMA = Duration.ofHours(24);

	private final IDictadoVozRepository dictadoVozRepository;
	private final ICitaRepository citaRepository;
	private final CurrentUserService currentUserService;

	@Override
	@Transactional
	public DictadoVozResponse registrar(DictadoVozRequest request) {
		validarInstantes(request.getInicio(), request.getFin());

		var usuario = currentUserService.getCurrentUsuario();
		var dictado = DictadoVoz.builder()
				.empleado(usuario.map(Usuario::getEmpleado).orElse(null))
				.creadoPor(usuario.map(Usuario::getEmail).orElse(null))
				.campo(limpiar(request.getCampo()))
				.motor(request.getMotor())
				.modelo(limpiar(request.getModelo()))
				.inicio(aLocal(request.getInicio()))
				.fin(aLocal(request.getFin()))
				.duracionAudioSeg(request.getDuracionAudioSeg())
				.tiempoProcesoSeg(request.getTiempoProcesoSeg())
				.tiempoTotalSeg(request.getTiempoTotalSeg())
				.caracteres(request.getCaracteres())
				.confianza(request.getConfianza())
				.fechaRegistro(LocalDateTime.now())
				.build();

		if (request.getIdCita() != null) {
			var cita = citaRepository.findById(request.getIdCita())
					.orElseThrow(() -> new ResourceNotFoundException("Cita no encontrada"));
			Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
			if (idMedico != null) {
				var detalle = cita.getProgramacionDetalle();
				boolean esSuya = detalle != null && detalle.getEmpleado() != null
						&& idMedico.equals(detalle.getEmpleado().getIdEmpleado());
				if (!esSuya) {
					throw new ResourceNotFoundException("Cita no encontrada");
				}
			}
			dictado.setCita(cita);
		}

		var guardado = dictadoVozRepository.save(dictado);
		double duracion = Duration.between(request.getInicio(), request.getFin()).toMillis() / 1000.0;
		return new DictadoVozResponse(guardado.getIdDictadoVoz(), guardado.getInicio(), guardado.getFin(), duracion);
	}

	@Override
	@Transactional
	public void registrarCorreccion(Integer idDictadoVoz, DictadoVozRequest.Correccion correccion) {
		var dictado = dictadoVozRepository.findById(idDictadoVoz)
				.orElseThrow(() -> new ResourceNotFoundException("Dictado no encontrado"));
		// Solo quien dictó puede medir su corrección; a los demás se les responde igual que si no existiera.
		String email = currentUserService.getCurrentUsuario().map(Usuario::getEmail).orElse(null);
		if (email == null || dictado.getCreadoPor() == null || !email.equalsIgnoreCase(dictado.getCreadoPor())) {
			throw new ResourceNotFoundException("Dictado no encontrado");
		}
		if (dictado.getFechaRegistro() != null
				&& dictado.getFechaRegistro().isBefore(LocalDateTime.now().minus(ANTIGUEDAD_MAXIMA))) {
			throw new IllegalArgumentException("El dictado es demasiado antiguo para registrar su corrección.");
		}
		Integer corregidos = correccion.getCaracteresCorregidos();
		Integer finales = correccion.getCaracteresFinales();
		// La distancia de edición nunca supera la longitud del texto más largo de los dos.
		if (dictado.getCaracteres() != null && finales != null
				&& corregidos > Math.max(dictado.getCaracteres(), finales)) {
			throw new IllegalArgumentException("La corrección del dictado no es coherente.");
		}
		dictado.setCaracteresCorregidos(corregidos);
		dictado.setCaracteresFinales(finales);
		dictadoVozRepository.save(dictado);
	}

	private void validarInstantes(Instant inicio, Instant fin) {
		if (fin.isBefore(inicio)) {
			throw new IllegalArgumentException("El fin del dictado no puede ser anterior al inicio.");
		}
		if (Duration.between(inicio, fin).compareTo(DURACION_MAXIMA) > 0) {
			throw new IllegalArgumentException("La duración del dictado no es válida.");
		}
		Instant ahora = Instant.now();
		if (fin.isAfter(ahora.plus(ADELANTO_RELOJ)) || inicio.isBefore(ahora.minus(ANTIGUEDAD_MAXIMA))) {
			throw new IllegalArgumentException("Las marcas de tiempo del dictado no son válidas.");
		}
	}

	private LocalDateTime aLocal(Instant instante) {
		return LocalDateTime.ofInstant(instante, ZoneId.systemDefault());
	}

	private String limpiar(String texto) {
		if (texto == null || texto.isBlank()) {
			return null;
		}
		return texto.trim();
	}
}

package com.gafahtec.consultorio.service.impl;

import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.dto.request.HorarioRequest;
import com.gafahtec.consultorio.dto.response.HorarioResponse;
import com.gafahtec.consultorio.model.consultorio.Horario;
import com.gafahtec.consultorio.repository.IHorarioRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IHorarioService;

import lombok.AllArgsConstructor;
import lombok.extern.log4j.Log4j2;

@AllArgsConstructor
@Service
@Transactional
@Log4j2
public class HorarioServiceImpl implements IHorarioService {

	private IHorarioRepository iHorarioRepository;
	private CurrentUserService currentUserService;

	@Override
	public Page<HorarioResponse> listarPageable(Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Page<Horario> page = (idEmpresa != null)
				? iHorarioRepository.findByActivoTrueAndIdEmpresa(idEmpresa, pageable)
				: iHorarioRepository.findByActivoTrue(pageable);
		return page.map(this::entityToResponse);
	}

	@Override
	public Page<HorarioResponse> buscarHorarios(String search, Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Page<Horario> page = (idEmpresa != null)
				? iHorarioRepository.buscarHorariosPorEmpresa(search, idEmpresa, pageable)
				: iHorarioRepository.buscarHorarios(search, pageable);
		return page.map(this::entityToResponse);
	}

	@Override
	public List<HorarioResponse> obtenerHorariosDisponibles(Integer idProgramacionDetalle, Integer idEmpresa) {
		Integer empresa = currentUserService.resolveEmpresaIdForWrite(idEmpresa);
		currentUserService.assertCanAccessEmpresa(empresa);
		var horarios = iHorarioRepository.obtenerHorariosDisponibles(idProgramacionDetalle, empresa);
		log.info("horarios =====> {}", horarios);
		return horarios.stream().map(this::entityToResponse).toList();
	}

	@Override
	public HorarioResponse registrar(HorarioRequest request) {
		Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
		String descripcion = validarSinCruce(request.getDescripcion(), idEmpresa, null);
		var horario = Horario.builder().build();
		BeanUtils.copyProperties(request, horario);
		horario.setDescripcion(descripcion);
		horario.setIdEmpresa(idEmpresa);
		horario.setActivo(Boolean.TRUE);
		var obj = iHorarioRepository.save(horario);

		log.info("objeto creado {}", obj);
		return entityToResponse(obj);
	}

	@Override
	public HorarioResponse modificar(HorarioRequest request) {
		var horario = iHorarioRepository.findById(request.getIdHorario())
				.filter(Horario::getActivo)
				.orElseThrow(() -> new IllegalArgumentException("Horario no encontrado: " + request.getIdHorario()));
		currentUserService.assertCanAccessEmpresa(horario.getIdEmpresa());
		if (request.getIdEmpresa() != null) {
			Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
			horario.setIdEmpresa(idEmpresa);
		}
		horario.setDescripcion(
				validarSinCruce(request.getDescripcion(), horario.getIdEmpresa(), horario.getIdHorario()));
		var obj = iHorarioRepository.save(horario);

		log.info("objeto creado {}", obj);
		return entityToResponse(obj);
	}

	@Override
	public List<HorarioResponse> listar() {
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		if (idEmpresa != null) {
			return iHorarioRepository.findByIdEmpresaAndActivoTrue(idEmpresa).stream()
					.map(this::entityToResponse).toList();
		}
		return iHorarioRepository.findByActivoTrue(Pageable.unpaged()).stream()
				.map(this::entityToResponse).toList();
	}

	@Override
	public HorarioResponse listarPorId(Integer id) {
		var horario = iHorarioRepository.findById(id)
				.filter(Horario::getActivo)
				.orElseThrow(() -> new IllegalArgumentException("Horario no encontrado: " + id));
		currentUserService.assertCanAccessEmpresa(horario.getIdEmpresa());
		return entityToResponse(horario);
	}

	@Override
	public void eliminar(Integer id) {
		var horario = iHorarioRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Horario no encontrado: " + id));
		currentUserService.assertCanAccessEmpresa(horario.getIdEmpresa());
		horario.setActivo(Boolean.FALSE);
		iHorarioRepository.save(horario);
	}

	/**
	 * Los horarios son de la empresa y los comparten todos sus médicos: dos activos no pueden cruzarse.
	 * Devuelve la descripción normalizada ("HH:mm - HH:mm").
	 */
	private String validarSinCruce(String descripcion, Integer idEmpresa, Integer idExcluir) {
		int[] rango = rangoMinutos(descripcion);
		if (rango == null) {
			throw new IllegalArgumentException("El horario debe tener el formato HH:mm - HH:mm (por ejemplo 08:00 - 08:30)");
		}
		if (rango[1] <= rango[0]) {
			throw new IllegalArgumentException("La hora de fin debe ser posterior a la de inicio");
		}
		for (Horario otro : iHorarioRepository.findByIdEmpresaAndActivoTrue(idEmpresa)) {
			if (otro.getIdHorario().equals(idExcluir)) continue;
			int[] r = rangoMinutos(otro.getDescripcion());
			if (r != null && rango[0] < r[1] && r[0] < rango[1]) {
				throw new IllegalArgumentException("El horario se cruza con otro de la empresa: " + otro.getDescripcion());
			}
		}
		return String.format("%02d:%02d - %02d:%02d", rango[0] / 60, rango[0] % 60, rango[1] / 60, rango[1] % 60);
	}

	private static final Pattern RANGO = Pattern.compile("^\\s*(\\d{1,2}):(\\d{2})\\s*-\\s*(\\d{1,2}):(\\d{2})\\s*$");

	/** [inicio, fin] en minutos desde medianoche, o null si la descripción no es "HH:mm - HH:mm". */
	static int[] rangoMinutos(String descripcion) {
		if (descripcion == null) return null;
		Matcher m = RANGO.matcher(descripcion);
		if (!m.matches()) return null;
		int h1 = Integer.parseInt(m.group(1)), m1 = Integer.parseInt(m.group(2));
		int h2 = Integer.parseInt(m.group(3)), m2 = Integer.parseInt(m.group(4));
		if (h1 > 23 || h2 > 24 || m1 > 59 || m2 > 59 || (h2 == 24 && m2 > 0)) return null;
		return new int[] { h1 * 60 + m1, h2 * 60 + m2 };
	}

	private HorarioResponse entityToResponse(Horario entity) {
		var response = new HorarioResponse();
		BeanUtils.copyProperties(entity, response);
		return response;
	}

}

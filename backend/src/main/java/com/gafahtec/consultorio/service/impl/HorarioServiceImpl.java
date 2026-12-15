package com.gafahtec.consultorio.service.impl;

import java.util.Collections;
import java.util.List;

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
		var horario = Horario.builder().build();
		BeanUtils.copyProperties(request, horario);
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
		horario.setDescripcion(request.getDescripcion());
		if (request.getIdEmpresa() != null) {
			Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
			horario.setIdEmpresa(idEmpresa);
		}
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

	private HorarioResponse entityToResponse(Horario entity) {
		var response = new HorarioResponse();
		BeanUtils.copyProperties(entity, response);
		return response;
	}

}

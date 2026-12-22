package com.gafahtec.consultorio.service.impl;

import java.util.List;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.dto.request.EmpresaRequest;
import com.gafahtec.consultorio.dto.response.EmpresaResponse;
import com.gafahtec.consultorio.model.auth.Empresa;
import com.gafahtec.consultorio.repository.IEmpresaRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IEmpresaService;

import lombok.AllArgsConstructor;
import jakarta.persistence.EntityNotFoundException;

@AllArgsConstructor
@Service
@Transactional
public class EmpresaServiceImpl implements IEmpresaService {

	private IEmpresaRepository iEmpresaRepository;
	private CurrentUserService currentUserService;

	@Override
	public Page<EmpresaResponse> listarPageable(Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer restringida = currentUserService.getEmpresaRestringidaParaAdmin();
		if (restringida != null) {
			return paginaDeEmpresaPropia(restringida, null, pageable);
		}
		return iEmpresaRepository.findByActivoTrueAndEsSistemaFalse(pageable)
				.map(this::entityToResponse);
	}

	@Override
	public Page<EmpresaResponse> buscarEmpresas(String search, Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer restringida = currentUserService.getEmpresaRestringidaParaAdmin();
		if (restringida != null) {
			return paginaDeEmpresaPropia(restringida, search, pageable);
		}
		Page<Empresa> empresas = iEmpresaRepository.buscarEmpresas(search, pageable);
		return empresas.map(this::entityToResponse);
	}

	/** ADMIN de clínica: solo ve su propia empresa (si coincide con la búsqueda). */
	private Page<EmpresaResponse> paginaDeEmpresaPropia(Integer idEmpresa, String search, Pageable pageable) {
		List<EmpresaResponse> propia = iEmpresaRepository.findById(idEmpresa)
				.filter(e -> Boolean.TRUE.equals(e.getActivo()))
				.filter(e -> search == null || search.isBlank()
						|| (e.getNombre() != null
								&& e.getNombre().toLowerCase().contains(search.trim().toLowerCase())))
				.map(this::entityToResponse)
				.stream().toList();
		if (pageable.isUnpaged() || pageable.getPageNumber() == 0) {
			return new PageImpl<>(propia, pageable, propia.size());
		}
		return new PageImpl<>(List.of(), pageable, propia.size());
	}

	private EmpresaResponse entityToResponse(Empresa entity) {
		var response = new EmpresaResponse();
		BeanUtils.copyProperties(entity, response);
		return response;
	}

	@Override
	public EmpresaResponse registrar(EmpresaRequest request) {
		assertNombreLibre(request.getNombre(), null);
		var entity = new Empresa();
		BeanUtils.copyProperties(request, entity);
		entity.setActivo(Boolean.TRUE);
		var obj = iEmpresaRepository.save(entity);
		return entityToResponse(obj);
	}

	@Override
	public EmpresaResponse modificar(EmpresaRequest request) {
		currentUserService.assertCanAccessEmpresa(request.getIdEmpresa());
		var entity = iEmpresaRepository.findById(request.getIdEmpresa())
				.orElseThrow(() -> new EntityNotFoundException("Empresa no encontrada con ID: " + request.getIdEmpresa()));
		assertNombreLibre(request.getNombre(), request.getIdEmpresa());
		entity.setNombre(request.getNombre());
		var obj = iEmpresaRepository.save(entity);
		return entityToResponse(obj);
	}

	private void assertNombreLibre(String nombre, Integer idEmpresaActual) {
		if (nombre == null || nombre.isBlank()) {
			throw new IllegalArgumentException("El nombre de la empresa es obligatorio");
		}
		boolean ocupado = idEmpresaActual == null
				? iEmpresaRepository.existsByNombreIgnoreCase(nombre.trim())
				: iEmpresaRepository.existsByNombreIgnoreCaseAndIdEmpresaNot(nombre.trim(), idEmpresaActual);
		if (ocupado) {
			throw new IllegalArgumentException("Ya existe una empresa con ese nombre");
		}
	}

	@Override
	public List<EmpresaResponse> listar() {
		if (currentUserService.mustReturnEmptyLists()) {
			return List.of();
		}
		Integer restringida = currentUserService.getEmpresaRestringidaParaAdmin();
		if (restringida != null) {
			return paginaDeEmpresaPropia(restringida, null, Pageable.unpaged()).getContent();
		}
		return iEmpresaRepository.findByActivoTrueAndEsSistemaFalse()
				.stream().map(this::entityToResponse).toList();
	}

	@Override
	public EmpresaResponse listarPorId(Integer id) {
		currentUserService.assertCanAccessEmpresa(id);
		var empresa = iEmpresaRepository.findById(id)
				.filter(Empresa::getActivo)
				.orElseThrow(() -> new EntityNotFoundException("Empresa no encontrada con ID: " + id));
		return entityToResponse(empresa);
	}

	@Override
	public void eliminar(Integer id) {
		var empresa = iEmpresaRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Empresa no encontrada con ID: " + id));
		empresa.setActivo(Boolean.FALSE);
		iEmpresaRepository.save(empresa);
	}
}

package com.gafahtec.consultorio.service.impl;

import java.util.*;

import lombok.extern.log4j.Log4j2;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.dto.request.ProgramacionRequest;
import com.gafahtec.consultorio.dto.response.ProgramacionResponse;
import com.gafahtec.consultorio.model.consultorio.Programacion;
import com.gafahtec.consultorio.repository.IProgramacionRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IProgramacionService;
import com.gafahtec.consultorio.util.Constants;
import com.gafahtec.consultorio.util.Utils;

import lombok.AllArgsConstructor;
import org.springframework.util.CollectionUtils;

@AllArgsConstructor
@Service
@Transactional
@Log4j2
public class ProgramacionServiceImpl implements IProgramacionService {


    private IProgramacionRepository iProgramacionRepository;
    private CurrentUserService currentUserService;


    @Override
    public List<ProgramacionResponse> listarPorRango(String rango) {
        return iProgramacionRepository.findByRango(rango).stream().map(this::entityToResponse).toList();
    }


    @Override
    public Page<ProgramacionResponse> listarPageable(Pageable pageable) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Page.empty(pageable);
        }
        Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
        if (idEmpresa != null) {
            return iProgramacionRepository.listarProgramacionPageable(idEmpresa, pageable).map(this::entityToResponse);
        }
        return iProgramacionRepository.findByActivoTrue(pageable).map(this::entityToResponse);
    }


    @Override
    public Page<ProgramacionResponse> listarProgramacionPageable(Integer idEmpresa, Pageable pageable) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Page.empty(pageable);
        }
        Integer empresa = currentUserService.empresaParaListado(idEmpresa);
        if (currentUserService.isSuperUser()) {
            return iProgramacionRepository.listarParaSuper(empresa, "", pageable).map(this::entityToResponse);
        }
        return iProgramacionRepository.listarProgramacionPageable(empresa, pageable).map(this::entityToResponse);
    }

    @Override
    public Page<ProgramacionResponse> buscarProgramaciones(Integer idEmpresa, String search, Pageable pageable) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Page.empty(pageable);
        }
        Integer empresa = currentUserService.empresaParaListado(idEmpresa);
        if (currentUserService.isSuperUser()) {
            return iProgramacionRepository.listarParaSuper(empresa, search, pageable).map(this::entityToResponse);
        }
        return iProgramacionRepository.buscarProgramaciones(empresa, search, pageable).map(this::entityToResponse);
    }


    @Override
    public ProgramacionResponse registrar(ProgramacionRequest request) {
        ProgramacionResponse existente = buscarPorRango(request);
        if (existente != null) {
            throw new IllegalArgumentException("Ya existe una programacion para el rango: " + existente.getRango());
        }
        return crear(request);
    }

    @Override
    public ProgramacionResponse registrarSiNoExiste(ProgramacionRequest request) {
        ProgramacionResponse existente = buscarPorRango(request);
        if (existente != null) {
            return existente;
        }
        return crear(request);
    }

    private ProgramacionResponse buscarPorRango(ProgramacionRequest request) {
        Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
        String rango = rangoDe(request);
        List<Programacion> listaProgramacion = iProgramacionRepository.findByRango(rango);
        if (CollectionUtils.isEmpty(listaProgramacion)) {
            return null;
        }
        return listaProgramacion.stream()
                .filter(p -> idEmpresa.equals(p.getIdEmpresa()))
                .findFirst()
                .map(this::entityToResponse)
                .orElse(null);
    }

    private ProgramacionResponse crear(ProgramacionRequest request) {
        Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
        String strFechaInicial = Utils.getFecha2String(request.getFechaInicial());
        String strFechaFinal = Utils.getFecha2String(request.getFechaFinal());
        String rango = strFechaInicial + " - " + strFechaFinal;

        var programacion = new Programacion();
        BeanUtils.copyProperties(request, programacion);
        programacion.setIdEmpresa(idEmpresa);
        programacion.setRango(rango);
        programacion.setActivo(Constants.ACTIVO);
        programacion.setStrFechaFinal(strFechaFinal);
        programacion.setStrFechaInicial(strFechaInicial);

        return entityToResponse(iProgramacionRepository.save(programacion));
    }

    private String rangoDe(ProgramacionRequest request) {
        return Utils.getFecha2String(request.getFechaInicial()) + " - "
                + Utils.getFecha2String(request.getFechaFinal());
    }


    @Override
    public ProgramacionResponse modificar(ProgramacionRequest request) {
        var existente = iProgramacionRepository.findById(request.getIdProgramacion())
                .filter(Programacion::getActivo)
                .orElseThrow(() -> new IllegalArgumentException("Programación no encontrada: " + request.getIdProgramacion()));
        currentUserService.assertCanAccessEmpresa(existente.getIdEmpresa());
        Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(
                request.getIdEmpresa() != null ? request.getIdEmpresa() : existente.getIdEmpresa());
        String strFechaInicial = Utils.getFecha2String(request.getFechaInicial());
        String strFechaFinal = Utils.getFecha2String(request.getFechaFinal());
        String rango = strFechaInicial + " - " + strFechaFinal;
        boolean rangoOcupado = iProgramacionRepository.findByRango(rango).stream()
                .anyMatch(p -> idEmpresa.equals(p.getIdEmpresa())
                        && !p.getIdProgramacion().equals(existente.getIdProgramacion()));
        if (rangoOcupado) {
            throw new IllegalArgumentException("Ya existe una programacion para el rango: " + rango);
        }
        existente.setFechaInicial(request.getFechaInicial());
        existente.setFechaFinal(request.getFechaFinal());
        existente.setStrFechaInicial(strFechaInicial);
        existente.setStrFechaFinal(strFechaFinal);
        existente.setRango(rango);
        existente.setIdEmpresa(idEmpresa);
        var obj = modificarEntity(existente);
        return entityToResponse(obj);
    }


    public Programacion modificarEntity(Programacion request) {
        return iProgramacionRepository.save(request);
    }


    @Override
    public List<ProgramacionResponse> listar() {
        if (currentUserService.mustReturnEmptyLists()) {
            return Collections.emptyList();
        }
        Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
        if (idEmpresa != null) {
            return iProgramacionRepository.findByActivoAndIdEmpresaOrderByFechaInicial(Constants.ACTIVO, idEmpresa)
                    .stream()
                    .map(this::entityToResponse)
                    .toList();
        }
        return iProgramacionRepository.findByActivo(Constants.ACTIVO)
                .stream()
                .map(this::entityToResponse)
                .toList();
    }


    @Override
    public ProgramacionResponse listarPorId(Integer id) {
        var programacion = iProgramacionRepository.findById(id)
                .filter(Programacion::getActivo)
                .orElseThrow(() -> new IllegalArgumentException("Programación no encontrada: " + id));
        currentUserService.assertCanAccessEmpresa(programacion.getIdEmpresa());
        return entityToResponse(programacion);
    }


    @Override
    public void eliminar(Integer id) {
        var programacion = iProgramacionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Programación no encontrada: " + id));
        currentUserService.assertCanAccessEmpresa(programacion.getIdEmpresa());
        programacion.setActivo(Constants.INACTIVO);
        iProgramacionRepository.save(programacion);

    }

    private ProgramacionResponse entityToResponse(Programacion entity) {
        var response = new ProgramacionResponse();
        BeanUtils.copyProperties(entity, response);


        return response;
    }


    @Override
    public List<ProgramacionResponse> programacionActivo() {
        return programacionActivo(null);
    }

    @Override
    public List<ProgramacionResponse> programacionActivo(Integer idEmpresa) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Collections.emptyList();
        }
        Integer restringida = currentUserService.getEmpresaRestringidaParaAdmin();
        Integer empresaFiltro = restringida != null ? restringida : idEmpresa;
        if (empresaFiltro != null) {
            currentUserService.assertCanAccessEmpresa(empresaFiltro);
        }
        List<Programacion> programacionActiva = empresaFiltro != null
                ? iProgramacionRepository.findByActivoAndIdEmpresaOrderByFechaInicial(Constants.ACTIVO, empresaFiltro)
                : programacionEntityActivo();
        if (!programacionActiva.isEmpty()) {
            Programacion programacion = programacionActiva.iterator().next();
            var response = entityToResponse(programacion);
            var nuevoSet = new ArrayList<ProgramacionResponse>();
            nuevoSet.add(response);
            return nuevoSet;
        }
        return Collections.emptyList();
    }

    public List<Programacion> programacionEntityActivo() {
        return iProgramacionRepository.findByActivoOrderByFechaInicial(Constants.ACTIVO);
    }

    public List<Programacion> findByActivo() {
        return iProgramacionRepository.findByActivo(Constants.ACTIVO);
    }

}

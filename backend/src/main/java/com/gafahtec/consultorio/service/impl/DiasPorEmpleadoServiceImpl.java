package com.gafahtec.consultorio.service.impl;

import com.gafahtec.consultorio.dto.response.DiasPorEmpleadoResponse;
import com.gafahtec.consultorio.model.consultorio.DiasPorEmpleado;
import com.gafahtec.consultorio.repository.IDiasPorEmpleadoRepository;
import com.gafahtec.consultorio.repository.IEmpleadoRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IDiasPorEmpleadoService;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@AllArgsConstructor
@Service
@Transactional
@Slf4j
public class DiasPorEmpleadoServiceImpl implements IDiasPorEmpleadoService {

    private final IDiasPorEmpleadoRepository iDiasPorEmpleadoRepository;
    private final IEmpleadoRepository iEmpleadoRepository;
    private final CurrentUserService currentUserService;

    @Override
    public DiasPorEmpleadoResponse guardar(DiasPorEmpleado diasPorEmpleado) {
        if (diasPorEmpleado.getEmpleado() != null && diasPorEmpleado.getEmpleado().getIdEmpleado() != null) {
            assertCanAccessEmpleado(diasPorEmpleado.getEmpleado().getIdEmpleado());
        }
        return toResponse(iDiasPorEmpleadoRepository.save(diasPorEmpleado));
    }

    @Override
    public List<DiasPorEmpleadoResponse> listarPorEmpleado(Integer idEmpleado) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Collections.emptyList();
        }
        assertCanAccessEmpleado(idEmpleado);
        return iDiasPorEmpleadoRepository.findByEmpleadoIdEmpleado(idEmpleado).stream()
                .map(this::toResponse).toList();
    }

    @Override
    public List<DiasPorEmpleadoResponse> empleadosPorEmpresa(Integer idEmpresa) {
        if (currentUserService.mustReturnEmptyLists()) {
            return Collections.emptyList();
        }
        currentUserService.assertCanAccessEmpresa(idEmpresa);
        return iDiasPorEmpleadoRepository.findByEmpresa(idEmpresa).stream()
                .map(this::toResponse).toList();
    }

    private DiasPorEmpleadoResponse toResponse(DiasPorEmpleado d) {
        var e = d.getEmpleado();
        return DiasPorEmpleadoResponse.builder()
                .id(d.getId())
                .idEmpleado(e != null ? e.getIdEmpleado() : null)
                .nombres(e != null ? e.getNombres() : null)
                .apellidoPaterno(e != null ? e.getApellidoPaterno() : null)
                .apellidoMaterno(e != null ? e.getApellidoMaterno() : null)
                .dias(d.getDias())
                .build();
    }

    private void assertCanAccessEmpleado(Integer idEmpleado) {
        var empleado = iEmpleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new EntityNotFoundException("Empleado no encontrado"));
        if (empleado.getEmpresa() != null) {
            currentUserService.assertCanAccessEmpresa(empleado.getEmpresa().getIdEmpresa());
        }
    }
}

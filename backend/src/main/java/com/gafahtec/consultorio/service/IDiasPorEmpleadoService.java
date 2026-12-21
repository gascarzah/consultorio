package com.gafahtec.consultorio.service;

import com.gafahtec.consultorio.dto.response.DiasPorEmpleadoResponse;
import com.gafahtec.consultorio.model.consultorio.DiasPorEmpleado;

import java.util.List;

public interface IDiasPorEmpleadoService {
    DiasPorEmpleadoResponse guardar(DiasPorEmpleado diasPorEmpleado);
    List<DiasPorEmpleadoResponse> listarPorEmpleado(Integer idEmpleado);

    List<DiasPorEmpleadoResponse> empleadosPorEmpresa(Integer idEmpresa);
}

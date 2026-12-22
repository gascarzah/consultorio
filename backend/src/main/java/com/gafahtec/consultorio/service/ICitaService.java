package com.gafahtec.consultorio.service;

import java.util.List;
import java.util.Map;

import com.gafahtec.consultorio.dto.response.CitadosResponse;
import com.gafahtec.consultorio.dto.response.DoctorDisponibleResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.gafahtec.consultorio.dto.request.CitaRequest;
import com.gafahtec.consultorio.dto.response.CitaResponse;
import com.gafahtec.consultorio.model.consultorio.Cita;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;

public interface ICitaService extends ICRUD<CitaRequest, CitaResponse, Integer> {

    Page<CitaResponse> listarPageable(Pageable pageable);

    Page<CitaResponse> buscarCitas(String search, Pageable pageable);

    void registrarHorarios(List<ProgramacionDetalle> list);

    List<CitaResponse> listarCitas(Integer idProgramacionDetalle);

    List<CitaResponse> listaCitados(Integer idEmpresa);

    /**
     * Consultas entre {@code desde} y {@code hasta} (yyyy-MM-dd, inclusive); con ambos en null equivale a las de hoy.
     */
    List<CitaResponse> listaCitados(Integer idEmpresa, String desde, String hasta, boolean soloPendientes);

    Page<CitaResponse> listaHistorialCitaCliente(String numeroDocumento, Pageable paging);

    /** Baja lógica; {@code motivo} es obligatorio si la cita tiene paciente. */
    void eliminar(Integer id, String motivo);

    List<Cita> listarNoAtendidos(Integer idProgramacionDetalle, Boolean noAtendidos);

    Cita modificarToEntity(Cita request);

    /** Citas entre dos fechas (yyyy-MM-dd, inclusive) limitadas a la empresa del usuario. */
    List<CitaResponse> listarPorRango(String desde, String hasta);

    List<DoctorDisponibleResponse> listarCitados(String fecha);

}

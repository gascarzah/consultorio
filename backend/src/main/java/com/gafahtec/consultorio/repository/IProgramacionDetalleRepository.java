package com.gafahtec.consultorio.repository;

import com.gafahtec.consultorio.model.consultorio.Programacion;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IProgramacionDetalleRepository extends IGenericRepository<ProgramacionDetalle, Integer> {

  @Query("SELECT pd FROM ProgramacionDetalle pd WHERE pd.programacion = :programacion AND pd.activo = true")
  List<ProgramacionDetalle> findByProgramacion(@Param("programacion") Programacion programacion);

  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      WHERE pd.programacion.idProgramacion = :idProgramacion
        AND pd.empleado.empresa.idEmpresa = :idEmpresa
        AND pd.empleado.idEmpleado = :idEmpleado
        AND pd.activo = true
      """)
  List<ProgramacionDetalle> getProgramacionEmpleado(@Param("idProgramacion") Integer idProgramacion,
      @Param("idEmpresa") Integer idEmpresa, @Param("idEmpleado") Integer idEmpleado);

  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      WHERE pd.programacion.idProgramacion = :idProgramacion
        AND pd.empleado.idEmpleado = :idEmpleado
        AND pd.activo = true
      """)
  List<ProgramacionDetalle> findActivosByProgramacionAndEmpleado(
      @Param("idProgramacion") Integer idProgramacion, @Param("idEmpleado") Integer idEmpleado);

  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      WHERE pd.programacion.idProgramacion = :idProgramacion
        AND pd.empleado.idEmpleado = :idEmpleado
        AND pd.numeroDiaSemana = :numeroDia
      """)
  List<ProgramacionDetalle> findByProgramacionAndEmpleadoAndDia(
      @Param("idProgramacion") Integer idProgramacion, @Param("idEmpleado") Integer idEmpleado,
      @Param("numeroDia") Integer numeroDia);

  @Query("SELECT pd FROM ProgramacionDetalle pd WHERE  pd.empleado.numeroDocumento = :numeroDocumento and pd.empleado.empresa.idEmpresa = :idEmpresa and pd.activo = :activo order by pd.fecha asc")
  List<ProgramacionDetalle> findByEmpleadoAndEstado(String numeroDocumento, Integer idEmpresa, Boolean activo);

  @Query("Select p from ProgramacionDetalle p  where  p.activo = true ")
  Page<ProgramacionDetalle> listarProgramacionDetalleActivoPageable(Pageable pageable);

  @Query("""
      SELECT p FROM ProgramacionDetalle p
      WHERE p.activo = true
      AND p.empleado.empresa.idEmpresa = :idEmpresa
      """)
  Page<ProgramacionDetalle> listarActivosPorEmpresa(@Param("idEmpresa") Integer idEmpresa, Pageable pageable);

  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      JOIN pd.empleado e
      WHERE pd.activo = true
      AND e.empresa.idEmpresa = :idEmpresa
      AND (
      	(e.nombres IS NOT NULL AND LOWER(e.nombres) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.apellidoPaterno IS NOT NULL AND LOWER(e.apellidoPaterno) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.apellidoMaterno IS NOT NULL AND LOWER(e.apellidoMaterno) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.numeroDocumento IS NOT NULL AND LOWER(e.numeroDocumento) LIKE LOWER(CONCAT('%', :search, '%')))
      )
      """)
  Page<ProgramacionDetalle> buscarProgramacionesDetallePorEmpresa(
      @Param("search") String search,
      @Param("idEmpresa") Integer idEmpresa,
      Pageable pageable);

  @Query("SELECT pp FROM ProgramacionDetalle pp WHERE pp.activo = true")
  List<ProgramacionDetalle> citasPendientes(@Param("idMedico") Integer idMedico, @Param("estado") Boolean estado,
      @Param("numeroDiaSemana") Integer numeroDiaSemana);

  List<ProgramacionDetalle> findByActivo(Boolean activo);

  @Query("SELECT pp FROM ProgramacionDetalle pp WHERE pp.activo = true")
  List<ProgramacionDetalle> verificaProgramacion(@Param("idMedico") Integer idMedico,
      @Param("strFechaInicial") String strFechaInicial, @Param("strFechaFinal") String strFechaFinal);

  @Query("""

                SELECT pp
      FROM ProgramacionDetalle pp
      WHERE pp.programacion.idProgramacion = :idProgramacion
        AND pp.empleado.idEmpleado = :idEmpleado
        AND pp.numeroDiaSemana = :numeroDia
      """)
  ProgramacionDetalle existeProgramacionDetalle(@Param("idProgramacion") Integer idProgramacion,
      @Param("idEmpleado") Integer idEmpleado, @Param("numeroDia") Integer numeroDia);

  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      JOIN pd.empleado e
      WHERE pd.activo = true
      AND (
      	(e.nombres IS NOT NULL AND LOWER(e.nombres) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.apellidoPaterno IS NOT NULL AND LOWER(e.apellidoPaterno) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.apellidoMaterno IS NOT NULL AND LOWER(e.apellidoMaterno) LIKE LOWER(CONCAT('%', :search, '%'))) OR
      	(e.numeroDocumento IS NOT NULL AND LOWER(e.numeroDocumento) LIKE LOWER(CONCAT('%', :search, '%')))
      )
      """)
  Page<ProgramacionDetalle> buscarProgramacionesDetalle(@Param("search") String search, Pageable pageable);

  /**
   * SUPER: activos más los días ya pasados (el cron los desactiva; un día pasado y además eliminado
   * también aparece). {@code idEmpresa} null = todas; {@code search} vacío = sin búsqueda.
   */
  @Query("""
      SELECT pd FROM ProgramacionDetalle pd
      JOIN pd.empleado e
      WHERE (pd.activo = true OR pd.fecha < CURRENT_DATE)
      AND (:idEmpresa IS NULL OR e.empresa.idEmpresa = :idEmpresa)
      AND (:search = '' OR
      	LOWER(COALESCE(e.nombres, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
      	LOWER(COALESCE(e.apellidoPaterno, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
      	LOWER(COALESCE(e.apellidoMaterno, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
      	LOWER(COALESCE(e.numeroDocumento, '')) LIKE LOWER(CONCAT('%', :search, '%'))
      )
      """)
  Page<ProgramacionDetalle> listarParaSuper(@Param("idEmpresa") Integer idEmpresa, @Param("search") String search,
      Pageable pageable);
}

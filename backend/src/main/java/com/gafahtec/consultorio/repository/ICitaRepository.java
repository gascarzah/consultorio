package com.gafahtec.consultorio.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.gafahtec.consultorio.model.consultorio.Cita;

@Repository
public interface ICitaRepository extends IGenericRepository<Cita, Integer> {

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      """)
  Page<Cita> listarActivas(Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      """)
  Page<Cita> listarActivasPorEmpresa(@Param("idEmpresa") Integer idEmpresa, Pageable pageable);

  /** Igual que {@link #listarActivasPorEmpresa}, solo con los días programados de un médico. */
  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      AND e.idEmpleado = :idEmpleado
      """)
  Page<Cita> listarActivasPorEmpresaYEmpleado(@Param("idEmpresa") Integer idEmpresa,
      @Param("idEmpleado") Integer idEmpleado, Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE c.idCita = :id
      AND (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      """)
  java.util.Optional<Cita> findByIdActiva(@Param("id") Integer id);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE c.idCita = :id
      AND (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      """)
  java.util.Optional<Cita> findByIdActivaPorEmpresa(@Param("id") Integer id, @Param("idEmpresa") Integer idEmpresa);

  @Query("Select c from Cita c join c.programacionDetalle pro where pro.idProgramacionDetalle = :idProgramacionDetalle and (c.activo IS NULL OR c.activo = true) and pro.activo = true order by c.idCita ")
  List<Cita> findByProgramacionDetalleOrderByCita(@Param("idProgramacionDetalle") Integer idProgramacionDetalle);

  /**
   * Citas de hoy para todos los médicos de una empresa. {@code strFecha} o {@code pd.fecha} según datos cargados.
   */
  @Query("""
            Select c from Cita c
            join ProgramacionDetalle pd on c.programacionDetalle.idProgramacionDetalle = pd.idProgramacionDetalle
            join pd.empleado e
      where (:idEmpresa IS NULL OR COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa)
        and (pd.strFecha = :strFecha or pd.fecha = :fechaDia)
             and (c.activo IS NULL OR c.activo = true)
             and (pd.activo IS NULL OR pd.activo = true)
             and (e.activo IS NULL OR e.activo = true)
             order by c.idCita
             """)
  List<Cita> listaCitadosPorEmpresa(@Param("idEmpresa") Integer idEmpresa, @Param("strFecha") String strFecha,
      @Param("fechaDia") LocalDate fechaDia);

  /**
   * Consultas (citas con paciente) entre dos fechas, inclusive. El cron desactiva los días ya pasados
   * ({@code pd.activo = false}), así que los pasados se aceptan aunque estén desactivados; una cita anulada
   * ({@code c.activo = false}) sigue fuera. Con {@code soloPendientes} solo las no atendidas.
   */
  @Query("""
      Select c from Cita c
      join c.programacionDetalle pd
      join pd.empleado e
      join c.historiaClinica h
      where (:idEmpresa IS NULL OR COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa)
        and pd.fecha between :desde and :hasta
        and (:soloPendientes = false OR c.atendido IS NULL OR c.atendido = false)
        and (c.activo IS NULL OR c.activo = true)
        and (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)
        and (e.activo IS NULL OR e.activo = true)
        and (h.activo IS NULL OR h.activo = true)
      order by pd.fecha, c.idCita
      """)
  List<Cita> listaCitadosPorRango(@Param("idEmpresa") Integer idEmpresa, @Param("desde") LocalDate desde,
      @Param("hasta") LocalDate hasta, @Param("soloPendientes") boolean soloPendientes);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica cl
      JOIN c.programacionDetalle pd
      WHERE cl.numeroDocumento = :numeroDocumento
        AND c.atendido = true
        AND (c.activo IS NULL OR c.activo = true)
        AND cl.activo = true
      ORDER BY pd.fecha DESC, c.idCita DESC
      """)
  Page<Cita> listaHistorialCitaCliente(String numeroDocumento, Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica cl
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE cl.numeroDocumento = :numeroDocumento
        AND c.atendido = true
        AND (c.activo IS NULL OR c.activo = true)
        AND cl.activo = true
        AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa, cl.empresa.idEmpresa) = :idEmpresa
      ORDER BY pd.fecha DESC, c.idCita DESC
      """)
  Page<Cita> listaHistorialCitaClientePorEmpresa(
      @Param("numeroDocumento") String numeroDocumento,
      @Param("idEmpresa") Integer idEmpresa,
      Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica cl
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE cl.numeroDocumento = :numeroDocumento
        AND c.atendido = true
        AND (c.activo IS NULL OR c.activo = true)
        AND cl.activo = true
        AND e.idEmpleado = :idEmpleado
      ORDER BY pd.fecha DESC, c.idCita DESC
      """)
  Page<Cita> listaHistorialCitaClientePorEmpleado(
      @Param("numeroDocumento") String numeroDocumento,
      @Param("idEmpleado") Integer idEmpleado,
      Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica cl
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE cl.numeroDocumento = :numeroDocumento
        AND c.atendido = true
        AND (c.activo IS NULL OR c.activo = true)
        AND cl.activo = true
        AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa, cl.empresa.idEmpresa) = :idEmpresa
        AND e.idEmpleado = :idEmpleado
      ORDER BY pd.fecha DESC, c.idCita DESC
      """)
  Page<Cita> listaHistorialCitaClientePorEmpresaYEmpleado(
      @Param("numeroDocumento") String numeroDocumento,
      @Param("idEmpresa") Integer idEmpresa,
      @Param("idEmpleado") Integer idEmpleado,
      Pageable pageable);

  @Query("Select count(c) from Cita c join c.programacionDetalle pd where pd.idProgramacionDetalle = :idProgramacionDetalle and (c.activo IS NULL OR c.activo = true) and pd.activo = true")
  Integer getTotalCitas(@Param("idProgramacionDetalle") Integer idProgramacionDetalle);

  @Query("""
      Select count(c) > 0 from Cita c
      where c.programacionDetalle.idProgramacionDetalle = :idProgramacionDetalle
        and c.horario.idHorario = :idHorario
        and (c.activo IS NULL OR c.activo = true)
        and c.idCita <> :idCitaExcluida
      """)
  boolean horarioOcupado(@Param("idProgramacionDetalle") Integer idProgramacionDetalle,
      @Param("idHorario") Integer idHorario, @Param("idCitaExcluida") Integer idCitaExcluida);

  @Query("Select c from Cita c join c.programacionDetalle pd where pd.idProgramacionDetalle = :idProgramacionDetalle and c.atendido = :atendido and (c.activo IS NULL OR c.activo = true) and pd.activo = true")
  List<Cita> getNoAtendidos(Integer idProgramacionDetalle, Boolean atendido);

  @Query("Select c from Cita c ")
  List<Cita> listaHistorialCitaCliente(@Param("idCliente") Integer idCliente);

  List<Cita> findByAtendido(Boolean atendido);

  // Citas de una fecha. Un día inactivo solo se oculta si es futuro (borrado a propósito):
  // el cron desactiva los días pasados y el dashboard debe poder verlos al retroceder.
  @Query("Select c from Cita c join c.programacionDetalle pd where pd.fecha = :date and (c.activo IS NULL OR c.activo = true) and (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)")
  List<Cita> listarPacientesHoy(LocalDate date);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE pd.fecha = :date
        AND (c.activo IS NULL OR c.activo = true)
        AND (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)
        AND (e.activo IS NULL OR e.activo = true)
        AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      """)
  List<Cita> listarPacientesHoyPorEmpresa(@Param("date") LocalDate date, @Param("idEmpresa") Integer idEmpresa);

  /**
   * Citas entre dos fechas (inclusive) para la agenda. No filtra por {@code pd.activo}: el cron desactiva
   * los días ya pasados y la agenda debe seguir mostrándolos.
   */
  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE pd.fecha BETWEEN :desde AND :hasta
        AND (c.activo IS NULL OR c.activo = true)
        AND (e.activo IS NULL OR e.activo = true)
      ORDER BY pd.fecha, c.idCita
      """)
  List<Cita> listarPorRango(@Param("desde") LocalDate desde, @Param("hasta") LocalDate hasta);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE pd.fecha BETWEEN :desde AND :hasta
        AND (c.activo IS NULL OR c.activo = true)
        AND (e.activo IS NULL OR e.activo = true)
        AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      ORDER BY pd.fecha, c.idCita
      """)
  List<Cita> listarPorRangoPorEmpresa(@Param("desde") LocalDate desde, @Param("hasta") LocalDate hasta,
      @Param("idEmpresa") Integer idEmpresa);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica h
      JOIN c.programacionDetalle pd
      WHERE (

          LOWER(h.nombres) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoPaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoMaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(CONCAT(h.nombres, ' ', h.apellidoPaterno, ' ', h.apellidoMaterno)) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.telefono) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.celular) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.email) LIKE LOWER(CONCAT('%', :search, '%'))
      )
      AND (c.activo IS NULL OR c.activo = true)
      AND h.activo = true
      AND pd.activo = true
      """)
  Page<Cita> buscarCitas(@Param("search") String search, Pageable pageable);

  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica h
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE (
          LOWER(h.nombres) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoPaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoMaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(CONCAT(h.nombres, ' ', h.apellidoPaterno, ' ', h.apellidoMaterno)) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.telefono) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.celular) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.email) LIKE LOWER(CONCAT('%', :search, '%'))
      )
      AND (c.activo IS NULL OR c.activo = true)
      AND (h.activo IS NULL OR h.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true)
      AND (e.activo IS NULL OR e.activo = true)
      AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      """)
  Page<Cita> buscarCitasPorEmpresa(@Param("search") String search, @Param("idEmpresa") Integer idEmpresa, Pageable pageable);

  /** Igual que {@link #buscarCitasPorEmpresa}, solo con los días programados de un médico. */
  @Query("""
      SELECT c FROM Cita c
      JOIN c.historiaClinica h
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      WHERE (
          LOWER(h.nombres) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoPaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.apellidoMaterno) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(CONCAT(h.nombres, ' ', h.apellidoPaterno, ' ', h.apellidoMaterno)) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.telefono) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.celular) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(h.email) LIKE LOWER(CONCAT('%', :search, '%'))
      )
      AND (c.activo IS NULL OR c.activo = true)
      AND (h.activo IS NULL OR h.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true)
      AND (e.activo IS NULL OR e.activo = true)
      AND COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa
      AND e.idEmpleado = :idEmpleado
      """)
  Page<Cita> buscarCitasPorEmpresaYEmpleado(@Param("search") String search, @Param("idEmpresa") Integer idEmpresa,
      @Param("idEmpleado") Integer idEmpleado, Pageable pageable);

  /**
   * SUPER: como {@link #listarActivasPorEmpresa} pero incluye las citas de días pasados (el cron desactiva
   * el día); las citas anuladas siguen fuera. {@code idEmpresa} null = todas; {@code search} vacío = sin búsqueda.
   */
  @Query("""
      SELECT c FROM Cita c
      JOIN c.programacionDetalle pd
      JOIN pd.empleado e
      LEFT JOIN c.historiaClinica h
      WHERE (c.activo IS NULL OR c.activo = true)
      AND (pd.activo IS NULL OR pd.activo = true OR pd.fecha < CURRENT_DATE)
      AND (e.activo IS NULL OR e.activo = true)
      AND (h IS NULL OR h.activo IS NULL OR h.activo = true)
      AND (:idEmpresa IS NULL OR COALESCE(e.empresa.idEmpresa, pd.programacion.idEmpresa) = :idEmpresa)
      AND (:search = '' OR
          LOWER(COALESCE(h.nombres, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(COALESCE(h.apellidoPaterno, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(COALESCE(h.apellidoMaterno, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(COALESCE(h.telefono, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(COALESCE(h.celular, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
          LOWER(COALESCE(h.email, '')) LIKE LOWER(CONCAT('%', :search, '%'))
      )
      """)
  Page<Cita> listarParaSuper(@Param("idEmpresa") Integer idEmpresa, @Param("search") String search,
      Pageable pageable);
}

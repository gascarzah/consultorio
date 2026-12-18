package com.gafahtec.consultorio.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.gafahtec.consultorio.model.consultorio.DictadoVoz;

public interface IDictadoVozRepository extends JpaRepository<DictadoVoz, Integer> {

	/** Dictados con inicio en [desde, hasta). Todas las empresas (SUPER). */
	@Query("""
			select d from DictadoVoz d
			left join fetch d.empleado e
			left join fetch e.tipoEmpleado
			where d.inicio >= :desde and d.inicio < :hasta
			order by d.inicio
			""")
	List<DictadoVoz> findEntre(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

	/** Igual que {@link #findEntre} pero solo de los empleados de una empresa (ADMIN). */
	@Query("""
			select d from DictadoVoz d
			join fetch d.empleado e
			left join fetch e.tipoEmpleado
			where d.inicio >= :desde and d.inicio < :hasta
			and e.empresa.idEmpresa = :idEmpresa
			order by d.inicio
			""")
	List<DictadoVoz> findEntreDeEmpresa(@Param("desde") LocalDateTime desde,
			@Param("hasta") LocalDateTime hasta, @Param("idEmpresa") Integer idEmpresa);
}

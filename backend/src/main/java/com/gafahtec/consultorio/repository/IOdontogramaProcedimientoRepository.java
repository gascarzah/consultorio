package com.gafahtec.consultorio.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.gafahtec.consultorio.model.consultorio.OdontogramaProcedimiento;

public interface IOdontogramaProcedimientoRepository extends JpaRepository<OdontogramaProcedimiento, Integer> {

	/** Todos los eventos de una historia clínica, del más reciente al más antiguo. */
	@Query("""
			SELECT p FROM OdontogramaProcedimiento p
			JOIN FETCH p.odontograma o
			WHERE o.historiaClinica.idHistoriaClinica = :idHistoriaClinica
			ORDER BY p.fecha DESC, p.idOdontogramaProcedimiento DESC
			""")
	List<OdontogramaProcedimiento> historialPorHistoria(@Param("idHistoriaClinica") Integer idHistoriaClinica);
}

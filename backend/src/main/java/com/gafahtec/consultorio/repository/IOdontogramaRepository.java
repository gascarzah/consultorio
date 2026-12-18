package com.gafahtec.consultorio.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.gafahtec.consultorio.model.consultorio.Odontograma;

public interface IOdontogramaRepository extends JpaRepository<Odontograma, Integer> {

	Optional<Odontograma> findFirstByHistoriaClinica_IdHistoriaClinicaOrderByVersionDesc(Integer idHistoriaClinica);

	List<Odontograma> findByHistoriaClinica_IdHistoriaClinicaOrderByVersionDesc(Integer idHistoriaClinica);
}

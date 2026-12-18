package com.gafahtec.consultorio.model.consultorio;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Evento del odontograma: un procedimiento aplicado o quitado en una pieza (y superficie). */
@Getter
@Setter
@Entity
@Table(name = "odontograma_procedimiento")
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OdontogramaProcedimiento {

	public static final String APLICAR = "APLICAR";
	public static final String QUITAR = "QUITAR";

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer idOdontogramaProcedimiento;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "id_odontograma", nullable = false)
	private Odontograma odontograma;

	@Column(nullable = false)
	private Integer pieza;

	/** vestibular, mesial, oclusal, distal, lingual; null = pieza completa. */
	private String superficie;

	@Column(nullable = false)
	private String procedimiento;

	/** rojo (patología / mal estado) o azul (buen estado / trabajo hecho). */
	private String estado;

	@Column(nullable = false)
	private String accion;

	@Column(nullable = false)
	private LocalDateTime fecha;
}

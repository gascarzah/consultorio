package com.gafahtec.consultorio.model.consultorio;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Versión de un odontograma de una historia clínica. {@code datos} guarda el estado completo
 * (JSON: pieza -> hallazgos); los eventos de esta versión están en {@link OdontogramaProcedimiento}.
 */
@Getter
@Setter
@Entity
@Table(name = "odontograma")
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Odontograma {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer idOdontograma;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "id_historia_clinica", nullable = false)
	private HistoriaClinica historiaClinica;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "id_cita")
	private Cita cita;

	@Column(nullable = false)
	private Integer version;

	@Column(nullable = false)
	private LocalDateTime fecha;

	@Column(columnDefinition = "text")
	private String observaciones;

	@Column(nullable = false, columnDefinition = "text")
	private String datos;

	private String creadoPor;

	@Builder.Default
	@OneToMany(mappedBy = "odontograma", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
	@OrderBy("idOdontogramaProcedimiento ASC")
	private List<OdontogramaProcedimiento> procedimientos = new ArrayList<>();
}

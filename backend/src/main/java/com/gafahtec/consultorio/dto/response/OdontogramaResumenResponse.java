package com.gafahtec.consultorio.dto.response;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OdontogramaResumenResponse {
	private Integer idOdontograma;
	private Integer version;
	private LocalDateTime fecha;
	private Integer idCita;
	private String creadoPor;
	private String observaciones;
	private Integer totalEventos;
}

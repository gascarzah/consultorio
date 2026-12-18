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
public class OdontogramaProcedimientoResponse {
	private Integer idOdontogramaProcedimiento;
	private Integer idOdontograma;
	private Integer version;
	private Integer idCita;
	private Integer pieza;
	private String superficie;
	private String procedimiento;
	private String estado;
	private String accion;
	private LocalDateTime fecha;
}

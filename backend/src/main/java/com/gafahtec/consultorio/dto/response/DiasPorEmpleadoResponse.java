package com.gafahtec.consultorio.dto.response;

import java.util.Set;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Días de la semana (1 = lunes ... 7 = domingo) asignados a un empleado. No expone datos personales. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DiasPorEmpleadoResponse {
	private Long id;
	private Integer idEmpleado;
	private String nombres;
	private String apellidoPaterno;
	private String apellidoMaterno;
	private Set<Integer> dias;
}

package com.gafahtec.consultorio.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class OdontogramaEventoRequest {

	@NotNull(message = "pieza es obligatoria")
	private Integer pieza;

	/** null = pieza completa. */
	@Size(max = 20)
	private String superficie;

	@NotBlank(message = "procedimiento es obligatorio")
	@Size(max = 40)
	private String procedimiento;

	@Size(max = 10)
	private String estado;

	@NotBlank(message = "accion es obligatoria")
	@Size(max = 10)
	private String accion;
}

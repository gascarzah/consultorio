package com.gafahtec.consultorio.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Setter
@Getter
@AllArgsConstructor
@NoArgsConstructor
@ToString
@Builder
public class MenuRequest {
	private Integer idMenu;

	@NotBlank(message = "El nombre es obligatorio")
	@Size(max = 150, message = "El nombre no puede exceder 150 caracteres")
	private String nombre;

	@NotBlank(message = "El path es obligatorio")
	@Size(max = 255, message = "El path no puede exceder 255 caracteres")
	private String path;

	@NotNull(message = "La categoría es obligatoria")
	private Integer idCategoria;

	@NotNull(message = "El orden es obligatorio")
	@Min(value = 0, message = "El orden no puede ser negativo")
	private Integer orden;

	private Boolean activo;
}

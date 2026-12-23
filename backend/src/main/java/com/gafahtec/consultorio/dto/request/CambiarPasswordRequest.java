package com.gafahtec.consultorio.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class CambiarPasswordRequest {

	@NotBlank(message = "La contraseña actual es obligatoria")
	private String passwordActual;

	@NotBlank(message = "La nueva contraseña es obligatoria")
	@Size(min = 6, max = 255, message = "La nueva contraseña debe tener al menos 6 caracteres")
	private String nuevaPassword;
	/** Opcional; si se envía debe coincidir con el usuario autenticado. */
	private Integer idUsuario;
}

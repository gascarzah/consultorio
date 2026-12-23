package com.gafahtec.consultorio.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UsuarioRequest {

	@NotBlank(message = "El correo electrónico es obligatorio")
	@Email(message = "El formato del correo electrónico no es válido")
	@Size(max = 255, message = "El correo no puede exceder 255 caracteres")
	private String email;
	private String nombres;
	private String numeroDocumento;
	private String apellidoPaterno;
	private String apellidoMaterno;

	@NotNull(message = "Debe seleccionar un rol")
	private Integer idRol;
	private Integer idEmpresa;
	private Integer idUsuario;
	private Integer idEmpleado;
	/** Opcional; si no se envía, el registro genera una contraseña temporal. */
	@Size(min = 6, max = 255, message = "La contraseña debe tener entre 6 y 255 caracteres")
	private String password;
}

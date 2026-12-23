package com.gafahtec.consultorio.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Setter

@Getter

@AllArgsConstructor

@NoArgsConstructor

@ToString
public class HistoriaClinicaRequest {

    private Integer idHistoriaClinica;

    @Size(max = 4000, message = "La ectoscopia no puede exceder 4000 caracteres")
    private String ectoscopia;

    @Size(max = 4000, message = "Las alergias no pueden exceder 4000 caracteres")
    private String alergia;

    private String motivo;

    /** Sin tope: cada consulta le agrega su diagnóstico (columna TEXT desde V35). */
    private String antecedentesMedicos;

    private Integer idCliente;
    private Integer idEmpresa;

    @NotBlank(message = "El nombre del paciente es obligatorio")
    @Size(max = 150, message = "Los nombres no pueden exceder 150 caracteres")
    private String nombres;

    @NotBlank(message = "El apellido paterno es obligatorio")
    @Size(max = 150, message = "El apellido paterno no puede exceder 150 caracteres")
    private String apellidoPaterno;

    @Size(max = 150, message = "El apellido materno no puede exceder 150 caracteres")
    private String apellidoMaterno;

    @Size(max = 20, message = "El tipo de documento no puede exceder 20 caracteres")
    private String tipoDocumento;

    @NotBlank(message = "El número de documento es obligatorio")
    @Size(max = 20, message = "El número de documento no puede exceder 20 caracteres")
    private String numeroDocumento;

    @Size(max = 255, message = "La dirección no puede exceder 255 caracteres")
    private String direccion;

    @Size(max = 30, message = "El teléfono no puede exceder 30 caracteres")
    private String telefono;

    @Size(max = 30, message = "El celular no puede exceder 30 caracteres")
    private String celular;

    @Email(message = "El formato del correo electrónico no es válido")
    @Size(max = 150, message = "El correo no puede exceder 150 caracteres")
    private String email;
}

package com.gafahtec.consultorio.dto.request;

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
public class HorarioRequest {

    private Integer idHorario;

    @NotBlank(message = "La descripción del horario es obligatoria")
    @Size(max = 150, message = "La descripción no puede exceder 150 caracteres")
    private String descripcion;

    private Integer idEmpresa;
}

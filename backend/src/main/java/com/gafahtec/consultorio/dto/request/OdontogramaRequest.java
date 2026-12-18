package com.gafahtec.consultorio.dto.request;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.Valid;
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
public class OdontogramaRequest {

	@NotNull(message = "idHistoriaClinica es obligatorio")
	private Integer idHistoriaClinica;

	private Integer idCita;

	@Size(max = 2000, message = "observaciones no puede superar 2000 caracteres")
	private String observaciones;

	/** Estado completo: { "18": { "pieza": {id, estado}, "vestibular": {id, estado}, ... }, ... } */
	@NotNull(message = "datos es obligatorio")
	private JsonNode datos;

	@Valid
	@Size(max = 2000, message = "demasiados eventos en un solo guardado")
	private List<OdontogramaEventoRequest> eventos = new ArrayList<>();
}

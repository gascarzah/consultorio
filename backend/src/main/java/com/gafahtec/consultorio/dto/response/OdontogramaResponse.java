package com.gafahtec.consultorio.dto.response;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;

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
public class OdontogramaResponse {
	private Integer idOdontograma;
	private Integer idHistoriaClinica;
	private Integer idCita;
	private Integer version;
	private LocalDateTime fecha;
	private String observaciones;
	private String creadoPor;
	private JsonNode datos;
	private List<OdontogramaProcedimientoResponse> eventos;
}

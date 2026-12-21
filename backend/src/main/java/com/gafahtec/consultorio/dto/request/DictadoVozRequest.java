package com.gafahtec.consultorio.dto.request;

import java.time.Instant;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Metadatos de un dictado terminado. Los instantes llegan en ISO-8601 (UTC) desde el navegador. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DictadoVozRequest {

	private Integer idCita;

	@Size(max = 60, message = "campo no puede superar 60 caracteres")
	private String campo;

	@NotBlank(message = "motor es obligatorio")
	@Pattern(regexp = "whisper|chrome", message = "motor debe ser whisper o chrome")
	private String motor;

	@Size(max = 60, message = "modelo no puede superar 60 caracteres")
	private String modelo;

	@NotNull(message = "inicio es obligatorio")
	private Instant inicio;

	@NotNull(message = "fin es obligatorio")
	private Instant fin;

	@PositiveOrZero(message = "duracionAudioSeg no puede ser negativa")
	private Double duracionAudioSeg;

	@PositiveOrZero(message = "tiempoProcesoSeg no puede ser negativo")
	private Double tiempoProcesoSeg;

	@PositiveOrZero(message = "tiempoTotalSeg no puede ser negativo")
	@DecimalMax(value = "3600.0", message = "tiempoTotalSeg no es válido")
	private Double tiempoTotalSeg;

	@PositiveOrZero(message = "caracteres no puede ser negativo")
	private Integer caracteres;

	@DecimalMin(value = "0.0", message = "confianza debe estar entre 0 y 1")
	@DecimalMax(value = "1.0", message = "confianza debe estar entre 0 y 1")
	private Double confianza;

	/** Corrección manual de un dictado ya registrado: solo números, nunca el texto. */
	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Correccion {

		@NotNull(message = "caracteresCorregidos es obligatorio")
		@PositiveOrZero(message = "caracteresCorregidos no puede ser negativo")
		private Integer caracteresCorregidos;

		@PositiveOrZero(message = "caracteresFinales no puede ser negativo")
		private Integer caracteresFinales;
	}
}

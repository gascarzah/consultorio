package com.gafahtec.consultorio.model.consultorio;

import java.time.LocalDateTime;

import com.gafahtec.consultorio.model.auth.Empleado;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Un dictado por voz transcrito (HU043): inicio y fin para auditoría de tiempos, más lo que midió el
 * motor. No guarda el audio ni el texto dictado, solo metadatos.
 */
@Getter
@Setter
@Entity
@Table(name = "dictado_voz")
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DictadoVoz {

	public static final String MOTOR_WHISPER = "whisper";
	public static final String MOTOR_CHROME = "chrome";

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer idDictadoVoz;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "id_cita")
	private Cita cita;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "id_empleado")
	private Empleado empleado;

	private String creadoPor;

	/** Campo dictado (ej. {@code motivo-consulta}); solo informativo. */
	private String campo;

	@Column(nullable = false)
	private String motor;

	private String modelo;

	@Column(nullable = false)
	private LocalDateTime inicio;

	@Column(nullable = false)
	private LocalDateTime fin;

	private Double duracionAudioSeg;

	private Double tiempoProcesoSeg;

	/** Desde que se detiene la grabación hasta que el texto final llega al campo (medido en el navegador). */
	private Double tiempoTotalSeg;

	private Integer caracteres;

	private Double confianza;

	/** Distancia de edición entre el texto dictado y el que dejó el usuario; null = sin medir. */
	private Integer caracteresCorregidos;

	private Integer caracteresFinales;

	@Column(nullable = false)
	private LocalDateTime fechaRegistro;
}

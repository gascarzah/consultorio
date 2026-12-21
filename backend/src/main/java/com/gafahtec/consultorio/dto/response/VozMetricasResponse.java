package com.gafahtec.consultorio.dto.response;

import java.time.LocalDate;
import java.util.List;

/**
 * Métricas de uso del dictado por voz en un período (HU045). Los promedios ignoran valores vacíos.
 * {@code tasaCorreccion} = suma de caracteres corregidos / suma de caracteres dictados, solo sobre
 * los dictados con corrección medida; null si ninguno la tiene.
 */
public record VozMetricasResponse(
		LocalDate desde,
		LocalDate hasta,
		Resumen resumen,
		List<PorProfesional> porProfesional,
		List<PorDia> porDia) {

	public record Resumen(
			long dictados,
			double duracionAudioTotalSeg,
			Double tiempoProcesoMedioSeg,
			Double tiempoTotalMedioSeg,
			Double confianzaMedia,
			long caracteresTotal,
			long dictadosConCorreccion,
			Double tasaCorreccion) {
	}

	public record PorProfesional(
			Integer idEmpleado,
			String profesional,
			String especialidad,
			long dictados,
			double duracionAudioTotalSeg,
			Double duracionAudioMediaSeg,
			Double tiempoProcesoMedioSeg,
			Double tiempoTotalMedioSeg,
			Double confianzaMedia,
			long caracteresTotal,
			Double tasaCorreccion) {
	}

	public record PorDia(
			LocalDate fecha,
			long dictados,
			Double tiempoProcesoMedioSeg,
			Double confianzaMedia) {
	}
}

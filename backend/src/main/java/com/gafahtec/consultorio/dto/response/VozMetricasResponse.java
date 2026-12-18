package com.gafahtec.consultorio.dto.response;

import java.time.LocalDate;
import java.util.List;

/** Métricas de uso del dictado por voz en un período (HU045). Los promedios ignoran valores vacíos. */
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
			Double confianzaMedia,
			long caracteresTotal) {
	}

	public record PorProfesional(
			Integer idEmpleado,
			String profesional,
			String especialidad,
			long dictados,
			double duracionAudioTotalSeg,
			Double duracionAudioMediaSeg,
			Double tiempoProcesoMedioSeg,
			Double confianzaMedia,
			long caracteresTotal) {
	}

	public record PorDia(
			LocalDate fecha,
			long dictados,
			Double tiempoProcesoMedioSeg,
			Double confianzaMedia) {
	}
}

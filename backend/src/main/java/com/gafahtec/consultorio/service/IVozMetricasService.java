package com.gafahtec.consultorio.service;

import java.time.LocalDate;

import com.gafahtec.consultorio.dto.response.VozMetricasResponse;

public interface IVozMetricasService {

	/**
	 * Métricas del dictado entre {@code desde} y {@code hasta} (ambos inclusive).
	 * Sin fechas: últimos 30 días. SUPER ve todo; ADMIN solo su empresa.
	 *
	 * @throws IllegalArgumentException si el rango es inválido (hasta &lt; desde o más de 366 días)
	 */
	VozMetricasResponse obtener(LocalDate desde, LocalDate hasta);

	/** Mismo reporte en CSV (UTF-8 con BOM, separador ';') para abrir en Excel. */
	byte[] exportarCsv(LocalDate desde, LocalDate hasta);
}

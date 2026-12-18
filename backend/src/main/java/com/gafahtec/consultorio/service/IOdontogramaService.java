package com.gafahtec.consultorio.service;

import java.util.List;

import com.gafahtec.consultorio.dto.request.OdontogramaRequest;
import com.gafahtec.consultorio.dto.response.OdontogramaProcedimientoResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResponse;
import com.gafahtec.consultorio.dto.response.OdontogramaResumenResponse;

public interface IOdontogramaService {

	/** Última versión guardada, o {@code null} si la historia aún no tiene odontograma. */
	OdontogramaResponse obtenerActual(Integer idHistoriaClinica);

	OdontogramaResponse obtener(Integer idOdontograma);

	List<OdontogramaResumenResponse> listarVersiones(Integer idHistoriaClinica);

	/** Crea una versión nueva (siempre; no se sobrescribe la anterior). */
	OdontogramaResponse registrar(OdontogramaRequest request);

	/** Eventos de todas las versiones, filtrables por pieza y procedimiento. */
	List<OdontogramaProcedimientoResponse> historial(Integer idHistoriaClinica, Integer pieza, String procedimiento);
}

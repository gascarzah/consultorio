package com.gafahtec.consultorio.service.impl;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.dto.response.VozMetricasResponse;
import com.gafahtec.consultorio.dto.response.VozMetricasResponse.PorDia;
import com.gafahtec.consultorio.dto.response.VozMetricasResponse.PorProfesional;
import com.gafahtec.consultorio.dto.response.VozMetricasResponse.Resumen;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.consultorio.DictadoVoz;
import com.gafahtec.consultorio.repository.IDictadoVozRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.IVozMetricasService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class VozMetricasServiceImpl implements IVozMetricasService {

	private static final int DIAS_POR_DEFECTO = 30;
	private static final int DIAS_MAXIMOS = 366;
	private static final String SIN_EMPLEADO = "Sin empleado asociado";

	private final IDictadoVozRepository dictadoVozRepository;
	private final CurrentUserService currentUserService;

	@Override
	@Transactional(readOnly = true)
	public VozMetricasResponse obtener(LocalDate desde, LocalDate hasta) {
		LocalDate fin = hasta != null ? hasta : LocalDate.now();
		LocalDate inicio = desde != null ? desde : fin.minusDays(DIAS_POR_DEFECTO - 1L);
		if (fin.isBefore(inicio)) {
			throw new IllegalArgumentException("La fecha 'hasta' no puede ser anterior a 'desde'.");
		}
		if (ChronoUnit.DAYS.between(inicio, fin) >= DIAS_MAXIMOS) {
			throw new IllegalArgumentException("El rango no puede superar " + DIAS_MAXIMOS + " días.");
		}
		return armar(inicio, fin, cargar(inicio, fin));
	}

	@Override
	@Transactional(readOnly = true)
	public byte[] exportarCsv(LocalDate desde, LocalDate hasta) {
		return aCsv(obtener(desde, hasta));
	}

	private List<DictadoVoz> cargar(LocalDate desde, LocalDate hasta) {
		if (currentUserService.mustReturnEmptyLists()) {
			return List.of();
		}
		var d = desde.atStartOfDay();
		var h = hasta.plusDays(1).atStartOfDay();
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		return idEmpresa == null
				? dictadoVozRepository.findEntre(d, h)
				: dictadoVozRepository.findEntreDeEmpresa(d, h, idEmpresa);
	}

	static VozMetricasResponse armar(LocalDate desde, LocalDate hasta, List<DictadoVoz> dictados) {
		var resumen = new Resumen(
				dictados.size(),
				suma(dictados, DictadoVoz::getDuracionAudioSeg),
				media(dictados, DictadoVoz::getTiempoProcesoSeg),
				media(dictados, DictadoVoz::getTiempoTotalSeg),
				media(dictados, DictadoVoz::getConfianza),
				sumaEntera(dictados),
				conCorreccion(dictados).count(),
				tasaCorreccion(dictados));

		Map<Integer, List<DictadoVoz>> porEmpleado = dictados.stream()
				.collect(Collectors.groupingBy(d -> d.getEmpleado() == null ? -1 : d.getEmpleado().getIdEmpleado()));
		List<PorProfesional> profesionales = new ArrayList<>();
		porEmpleado.forEach((id, lista) -> {
			Empleado e = lista.get(0).getEmpleado();
			profesionales.add(new PorProfesional(
					e == null ? null : e.getIdEmpleado(),
					e == null ? SIN_EMPLEADO : nombreCompleto(e),
					e == null || e.getTipoEmpleado() == null ? null : e.getTipoEmpleado().getNombre(),
					lista.size(),
					suma(lista, DictadoVoz::getDuracionAudioSeg),
					media(lista, DictadoVoz::getDuracionAudioSeg),
					media(lista, DictadoVoz::getTiempoProcesoSeg),
					media(lista, DictadoVoz::getTiempoTotalSeg),
					media(lista, DictadoVoz::getConfianza),
					sumaEntera(lista),
					tasaCorreccion(lista)));
		});
		profesionales.sort(Comparator.comparingLong(PorProfesional::dictados).reversed()
				.thenComparing(PorProfesional::profesional));

		Map<LocalDate, List<DictadoVoz>> porFecha = dictados.stream()
				.collect(Collectors.groupingBy(d -> d.getInicio().toLocalDate(), TreeMap::new, Collectors.toList()));
		List<PorDia> dias = porFecha.entrySet().stream()
				.map(en -> new PorDia(en.getKey(), en.getValue().size(),
						media(en.getValue(), DictadoVoz::getTiempoProcesoSeg),
						media(en.getValue(), DictadoVoz::getConfianza)))
				.toList();

		return new VozMetricasResponse(desde, hasta, resumen, profesionales, dias);
	}

	static byte[] aCsv(VozMetricasResponse r) {
		StringBuilder sb = new StringBuilder("\uFEFF");
		sb.append("Profesional;Especialidad;Dictados;Audio total (s);Audio medio (s);")
				.append("Tiempo de proceso medio (s);Tiempo total medio (s);Confianza media;Caracteres;")
				.append("Tasa de correccion\r\n");
		for (PorProfesional p : r.porProfesional()) {
			sb.append(celda(p.profesional())).append(';')
					.append(celda(p.especialidad())).append(';')
					.append(p.dictados()).append(';')
					.append(num(p.duracionAudioTotalSeg())).append(';')
					.append(num(p.duracionAudioMediaSeg())).append(';')
					.append(num(p.tiempoProcesoMedioSeg())).append(';')
					.append(num(p.tiempoTotalMedioSeg())).append(';')
					.append(num(p.confianzaMedia())).append(';')
					.append(p.caracteresTotal()).append(';')
					.append(num(p.tasaCorreccion())).append("\r\n");
		}
		Resumen t = r.resumen();
		sb.append("TOTAL;;").append(t.dictados()).append(';')
				.append(num(t.duracionAudioTotalSeg())).append(";;")
				.append(num(t.tiempoProcesoMedioSeg())).append(';')
				.append(num(t.tiempoTotalMedioSeg())).append(';')
				.append(num(t.confianzaMedia())).append(';')
				.append(t.caracteresTotal()).append(';')
				.append(num(t.tasaCorreccion())).append("\r\n");
		return sb.toString().getBytes(StandardCharsets.UTF_8);
	}

	private static String nombreCompleto(Empleado e) {
		return Stream.of(e.getNombres(), e.getApellidoPaterno(), e.getApellidoMaterno())
				.filter(s -> s != null && !s.isBlank())
				.map(String::trim)
				.collect(Collectors.joining(" "));
	}

	private static double suma(List<DictadoVoz> lista, Function<DictadoVoz, Double> f) {
		return lista.stream().map(f).filter(v -> v != null).mapToDouble(Double::doubleValue).sum();
	}

	private static long sumaEntera(List<DictadoVoz> lista) {
		return lista.stream().map(DictadoVoz::getCaracteres).filter(v -> v != null).mapToLong(Integer::longValue).sum();
	}

	/** Dictados con corrección medida y caracteres conocidos (denominador de la tasa). */
	private static Stream<DictadoVoz> conCorreccion(List<DictadoVoz> lista) {
		return lista.stream().filter(d -> d.getCaracteresCorregidos() != null
				&& d.getCaracteres() != null && d.getCaracteres() > 0);
	}

	private static Double tasaCorreccion(List<DictadoVoz> lista) {
		long corregidos = 0;
		long dictados = 0;
		for (DictadoVoz d : conCorreccion(lista).toList()) {
			corregidos += d.getCaracteresCorregidos();
			dictados += d.getCaracteres();
		}
		return dictados == 0 ? null : redondear((double) corregidos / dictados);
	}

	private static Double media(List<DictadoVoz> lista, Function<DictadoVoz, Double> f) {
		OptionalDouble m = lista.stream().map(f).filter(v -> v != null).mapToDouble(Double::doubleValue).average();
		return m.isPresent() ? redondear(m.getAsDouble()) : null;
	}

	private static double redondear(double v) {
		return Math.round(v * 1000.0) / 1000.0;
	}

	/** Evita inyección de fórmulas en Excel y rompe el CSV si trae ; comillas o saltos. */
	private static String celda(String valor) {
		if (valor == null) {
			return "";
		}
		String v = valor.replace("\"", "\"\"");
		if (!v.isEmpty() && "=+-@".indexOf(v.charAt(0)) >= 0) {
			v = "'" + v;
		}
		return "\"" + v + "\"";
	}

	private static String num(Double valor) {
		return valor == null ? "" : String.format(Locale.US, "%.3f", valor);
	}
}

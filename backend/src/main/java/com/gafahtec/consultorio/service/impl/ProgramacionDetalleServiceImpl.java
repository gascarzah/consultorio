package com.gafahtec.consultorio.service.impl;

import java.text.ParseException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import com.gafahtec.consultorio.model.Feriado;
import com.gafahtec.consultorio.model.consultorio.DiasPorEmpleado;
import com.gafahtec.consultorio.repository.*;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.ObjectUtils;
import org.springframework.util.StringUtils;

import com.gafahtec.consultorio.dto.request.ProgramacionDetalleRequest;
import com.gafahtec.consultorio.dto.response.EmpleadoResponse;
import com.gafahtec.consultorio.dto.response.ProgramacionDetalleHelperResponse;
import com.gafahtec.consultorio.dto.response.ProgramacionDetalleResponse;
import com.gafahtec.consultorio.dto.response.ProgramacionResponse;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.consultorio.Programacion;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import com.gafahtec.consultorio.service.IProgramacionDetalleService;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.util.Constants;

import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.extern.log4j.Log4j2;

@AllArgsConstructor
@Service
@Log4j2
@Transactional
public class ProgramacionDetalleServiceImpl implements IProgramacionDetalleService {

	private IProgramacionDetalleRepository iProgramacionDetalleRepository;
	private IProgramacionRepository iProgramacionRepository;
	private IEmpleadoRepository iEmpleadoRepository;
	private ICitaRepository iCitaRepository;
	private IFeriadoRepository iFeriadoRepository;
	private IDiasPorEmpleadoRepository iDiasPorEmpleadoRepository;
	private CurrentUserService currentUserService;

	private static final Locale LOCALE_ES = Locale.forLanguageTag("es-PE");

	/** Nombre del día en español ("Miércoles"), sin depender del idioma del servidor. */
	private static String nombreDia(DayOfWeek dia) {
		String nombre = dia.getDisplayName(TextStyle.FULL, LOCALE_ES);
		return nombre.substring(0, 1).toUpperCase(LOCALE_ES) + nombre.substring(1);
	}

	@Override
	public List<ProgramacionDetalleResponse> registrar(ProgramacionDetalleRequest request) {
		Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
		var programacion = iProgramacionRepository.findById(request.getIdProgramacion())
				.orElseThrow(() -> new EntityNotFoundException("Programación no encontrada"));
		if (programacion.getIdEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(programacion.getIdEmpresa());
		}

		LocalDate startLocalDate = programacion.getFechaInicial().toInstant().atZone(ZoneId.systemDefault())
				.toLocalDate();

		var programacionDetalleList = new HashSet<ProgramacionDetalle>();

		var empleado = iEmpleadoRepository.findById(request.getIdEmpleado())
				.orElseThrow(() -> new EntityNotFoundException("Empleado no encontrado"));
		if (empleado.getEmpresa() == null || !idEmpresa.equals(empleado.getEmpresa().getIdEmpresa())) {
			throw new IllegalArgumentException("El empleado no pertenece a la empresa indicada");
		}

		LocalDate hoy = LocalDate.now();
		DateTimeFormatter fmtFecha = DateTimeFormatter.ofPattern("dd/MM/yyyy");
		for (String dia : request.getChecked()) {
			if (StringUtils.hasText(dia)) {
				LocalDate diaProgramado = startLocalDate.plusDays(Integer.parseInt(dia.trim()));
				if (diaProgramado.isBefore(hoy)) {
					continue;
				}
				DayOfWeek dayOfWeek = diaProgramado.getDayOfWeek();
				int numeroDia = dayOfWeek.getValue();

				var existentes = iProgramacionDetalleRepository.findByProgramacionAndEmpleadoAndDia(
						programacion.getIdProgramacion(), empleado.getIdEmpleado(), numeroDia);
				ProgramacionDetalle programacionDetalle;
				if (!existentes.isEmpty()) {
					programacionDetalle = existentes.get(0);
					programacionDetalle.setFecha(diaProgramado);
					programacionDetalle.setStrFecha(diaProgramado.format(fmtFecha));
					programacionDetalle.setDiaSemana(nombreDia(dayOfWeek));
					programacionDetalle.setActivo(Constants.ACTIVO);
				} else {
					programacionDetalle = ProgramacionDetalle.builder().programacion(programacion).fecha(diaProgramado)
							.strFecha(diaProgramado.format(fmtFecha))
							.diaSemana(nombreDia(dayOfWeek))
							.numeroDiaSemana(numeroDia).empleado(empleado).activo(Constants.ACTIVO).build();
				}
				var programacionDetalleSaved = iProgramacionDetalleRepository.save(programacionDetalle);

				log.info("Resultado", programacionDetalleSaved);
				programacionDetalleList.add(programacionDetalleSaved);
			}

		}

		if (programacionDetalleList.isEmpty()) {
			throw new IllegalArgumentException("Seleccione al menos un día desde hoy en adelante");
		}

		return programacionDetalleList.stream().map(this::entityToResponse).toList();

	}

	@Override
	public Page<ProgramacionDetalleResponse> listarPageable(Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		if (currentUserService.isSuperUser()) {
			return iProgramacionDetalleRepository.listarParaSuper(idEmpresa, "", pageable)
					.map(this::addTotalentityToResponse);
		}
		Page<ProgramacionDetalle> page = (idEmpresa != null)
				? iProgramacionDetalleRepository.listarActivosPorEmpresa(idEmpresa, pageable)
				: iProgramacionDetalleRepository.listarProgramacionDetalleActivoPageable(pageable);
		return page.map(this::addTotalentityToResponse);
	}

	@Override
	public Page<ProgramacionDetalleResponse> buscarProgramacionesDetalle(String search, Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		if (currentUserService.isSuperUser()) {
			return iProgramacionDetalleRepository.listarParaSuper(idEmpresa, search, pageable)
					.map(this::addTotalentityToResponse);
		}
		Page<ProgramacionDetalle> programaciones = (idEmpresa != null)
				? iProgramacionDetalleRepository.buscarProgramacionesDetallePorEmpresa(search, idEmpresa, pageable)
				: iProgramacionDetalleRepository.buscarProgramacionesDetalle(search, pageable);
		return programaciones.map(this::addTotalentityToResponse);
	}

	@Override
	public ProgramacionDetalleHelperResponse listarPorIdProgramacion(Integer idProgramacion) {
		if (currentUserService.mustReturnEmptyLists()) {
			return ProgramacionDetalleHelperResponse.builder()
					.programacionDetalles(List.of())
					.listaDias(List.of(false, false, false, false, false, false, false))
					.build();
		}
		// El frontend de edición envía idProgramacionDetalle: si corresponde a un detalle,
		// cargamos solo los días activos de ese médico en su programación (no los de otros médicos).
		List<ProgramacionDetalle> listaProgramacionDetalle = List.of();
		var detalleOpt = iProgramacionDetalleRepository.findById(idProgramacion);
		if (detalleOpt.isPresent() && detalleOpt.get().getProgramacion() != null
				&& detalleOpt.get().getEmpleado() != null) {
			var detalle = detalleOpt.get();
			currentUserService.assertCanAccessEmpresa(detalle.getProgramacion().getIdEmpresa());
			listaProgramacionDetalle = iProgramacionDetalleRepository.findActivosByProgramacionAndEmpleado(
					detalle.getProgramacion().getIdProgramacion(), detalle.getEmpleado().getIdEmpleado());
		} else {
			var programacion = iProgramacionRepository.findById(idProgramacion).orElse(null);
			if (programacion != null) {
				currentUserService.assertCanAccessEmpresa(programacion.getIdEmpresa());
			}
			listaProgramacionDetalle = iProgramacionDetalleRepository
					.findByProgramacion(Programacion.builder().idProgramacion(idProgramacion).build());
		}

		Set<Empleado> hsetEmpleado = new HashSet<>();
		List<Boolean> listDias = new ArrayList<>();

		for (int i = 0; i < 7; i++) {
			listDias.add(false);
		}

		for (ProgramacionDetalle pd : listaProgramacionDetalle) {
			hsetEmpleado.add(pd.getEmpleado());

			if (pd.getActivo()) {
				int indice = pd.getNumeroDiaSemana() - 1;
				if (indice >= 0 && indice < 7) {
					listDias.set(indice, true);
				}
			}
		}

		if (hsetEmpleado.size() > 0) {
			List<Empleado> empleados = new ArrayList<>(hsetEmpleado);
			return ProgramacionDetalleHelperResponse.builder().empleado(empleados.get(0))
					.programacionDetalles(listaProgramacionDetalle).listaDias(listDias).build();

		}

		return ProgramacionDetalleHelperResponse.builder()
				.programacionDetalles(listaProgramacionDetalle)
				.listaDias(listDias)
				.build();
	}

	@Override
	public ProgramacionDetalleResponse modificar(@Valid ProgramacionDetalleRequest programacionDetalleRequest) {
		var programacion = iProgramacionRepository.findById(programacionDetalleRequest.getIdProgramacion())
				.orElseThrow(() -> new EntityNotFoundException("Programación no encontrada"));
		if (programacion.getIdEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(programacion.getIdEmpresa());
		}
		LocalDate startLocalDate = programacion.getFechaInicial().toInstant().atZone(ZoneId.systemDefault())
				.toLocalDate();
		LocalDate hoy = LocalDate.now();

		var lista = listarActivosDeProgramacionYEmpleado(
				programacionDetalleRequest.getIdProgramacion(), programacionDetalleRequest.getIdEmpleado());

		var listaAgregar = new ArrayList<String>();
		for (String dia : programacionDetalleRequest.getChecked()) {
			if (StringUtils.hasText(dia)) {
				LocalDate fechaDia = startLocalDate.plusDays(Integer.parseInt(dia.trim()));
				if (!fechaDia.isBefore(hoy)) {
					listaAgregar.add(dia.trim());
				}
			}
		}

		List<ProgramacionDetalle> listProgramacionDetalleDelete = new ArrayList<>();
		for (var pd : lista) {
			listProgramacionDetalleDelete.add(pd);
			for (int x = 0; x < listaAgregar.size(); x++) {
				String numero = listaAgregar.get(x);
				if (pd.getNumeroDiaSemana() - 1 == Integer.parseInt(numero)) {
					listProgramacionDetalleDelete.remove(pd);
					listaAgregar.remove(x);
					break;
				}
			}
		}

		if (!listaAgregar.isEmpty()) {
			programacionDetalleRequest.setChecked(listaAgregar.toArray(String[]::new));
			registrar(programacionDetalleRequest);
		}

		for (ProgramacionDetalle pgdel : listProgramacionDetalleDelete) {
			eliminar(pgdel.getIdProgramacionDetalle());
		}

		var programacionesActualizadas = listarActivosDeProgramacionYEmpleado(
				programacionDetalleRequest.getIdProgramacion(), programacionDetalleRequest.getIdEmpleado());
		if (programacionesActualizadas.isEmpty()) {
			throw new IllegalArgumentException("Seleccione al menos un día desde hoy en adelante");
		}
		return entityToResponse(programacionesActualizadas.get(0));
	}

	@Override
	public void eliminar(Integer id) {
		var programacionDetalle = iProgramacionDetalleRepository.findById(id)
				.orElseThrow(() -> new EntityNotFoundException("Programación detalle no encontrada con ID: " + id));
		if (programacionDetalle.getProgramacion() != null) {
			currentUserService.assertCanAccessEmpresa(programacionDetalle.getProgramacion().getIdEmpresa());
		}
		programacionDetalle.setActivo(Boolean.FALSE);
		iProgramacionDetalleRepository.save(programacionDetalle);
	}

	private List<ProgramacionDetalle> listarActivosDeProgramacionYEmpleado(Integer idProgramacion, Integer idEmpleado) {
		if (idEmpleado != null) {
			return iProgramacionDetalleRepository.findActivosByProgramacionAndEmpleado(idProgramacion, idEmpleado);
		}
		return listarPorProgramacion(idProgramacion);
	}

	private List<ProgramacionDetalle> listarPorProgramacion(Integer idProgramacion) {

		return iProgramacionDetalleRepository
				.findByProgramacion(Programacion.builder().idProgramacion(idProgramacion).build());
	}

	public List<ProgramacionDetalleResponse> getProgramacionEmpleado(ProgramacionDetalleRequest request) {
		Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(request.getIdEmpresa());
		return iProgramacionDetalleRepository
				.getProgramacionEmpleado(request.getIdProgramacion(), idEmpresa, request.getIdEmpleado())
				.stream()
				.map(this::entityToResponse).toList();

	}

	public Boolean existeProgramacionEmpleado(ProgramacionDetalleRequest request) {

		return getProgramacionEmpleado(request).isEmpty();
	}

	public ProgramacionDetalle modificarEntity(ProgramacionDetalle programacionDetalle) {
		return iProgramacionDetalleRepository.save(programacionDetalle);
	}
	@Override
	public List<ProgramacionDetalleResponse> listarDiasProgramados(String numeroDocumento, Integer idEmpresa)
			throws ParseException {

		if (currentUserService.mustReturnEmptyLists()) {
			return List.of();
		}
		Integer restringida = currentUserService.getEmpresaRestringidaParaAdmin();
		Integer idEmpresaEfectiva = restringida != null ? restringida : idEmpresa;

		return iProgramacionDetalleRepository.findByEmpleadoAndEstado(numeroDocumento, idEmpresaEfectiva, true).stream()
				.map(this::entityToResponse).toList();
	}

	@Override
	public List<ProgramacionDetalle> getProgramacionDetalleActivo(Boolean activo) {

		return iProgramacionDetalleRepository.findByActivo(activo);
	}

	@Override
	public List<ProgramacionDetalleResponse> verificaProgramacion(Integer idMedico, String fechaInicial,
			String fechaFinal) {
		return iProgramacionDetalleRepository.verificaProgramacion(idMedico, fechaInicial, fechaFinal).stream()
				.map(this::entityToResponse).toList();

	}

	@Override
	public List<ProgramacionDetalleResponse> citasPendientes(Integer idMedico, Integer numeroDiaSemana) {

		return iProgramacionDetalleRepository.citasPendientes(idMedico, Constants.ACTIVO, numeroDiaSemana).stream()
				.map(this::entityToResponse).toList();
	}

	private ProgramacionDetalleResponse entityToResponse(ProgramacionDetalle entity) {
		var response = new ProgramacionDetalleResponse();
		BeanUtils.copyProperties(entity, response);

		var programacion = new ProgramacionResponse();
		BeanUtils.copyProperties(entity.getProgramacion(), programacion);

		var empleado = new EmpleadoResponse();
		BeanUtils.copyProperties(entity.getEmpleado(), empleado);

		response.setEmpleado(empleado);
		response.setProgramacion(programacion);
		return response;
	}

	private ProgramacionDetalleResponse addTotalentityToResponse(ProgramacionDetalle entity) {
		var response = entityToResponse(entity);
		var total = iCitaRepository.getTotalCitas(entity.getIdProgramacionDetalle());
		response.setRegistrados(total);
		return response;
	}

	public Set<ProgramacionDetalleResponse> registrarAutomaticamente(ProgramacionDetalleRequest request) {
		var programacion = iProgramacionRepository.findById(request.getIdProgramacion()).orElseThrow(null);

		LocalDate startLocalDate = programacion.getFechaInicial().toInstant().atZone(ZoneId.systemDefault())
				.toLocalDate();

		var programacionDetalleList = new HashSet<ProgramacionDetalle>();

		var empleado = iEmpleadoRepository.findById(request.getIdEmpleado())
				.orElseThrow(() -> new EntityNotFoundException("Empleado no encontrado"));

		for (String dia : request.getChecked()) {
			if (StringUtils.hasText(dia)) {
				LocalDate diaProgramado = startLocalDate.plusDays(Integer.parseInt(dia));
				DayOfWeek dayOfWeek = diaProgramado.getDayOfWeek();
				DateTimeFormatter fmtFecha = DateTimeFormatter.ofPattern("dd/MM/yyyy");

				var programacionDetalle = ProgramacionDetalle.builder().programacion(programacion).fecha(diaProgramado)
						.strFecha(diaProgramado.format(fmtFecha))
						.diaSemana(nombreDia(dayOfWeek))
						.numeroDiaSemana(dayOfWeek.getValue()).empleado(empleado).activo(Constants.ACTIVO).build();
				var programacionDetalleSaved = iProgramacionDetalleRepository.save(programacionDetalle);

				log.info("Resultado", programacionDetalleSaved);
				programacionDetalleList.add(programacionDetalleSaved);
			}

		}

		return programacionDetalleList.stream().map(this::entityToResponse).collect(Collectors.toSet());

	}

	public void generarProgramacionAutomaticaCada3Meses() {
		log.info("Iniciando verificación de programación para tercer mes...");
		List<Feriado> feriados = iFeriadoRepository.findAll();
		List<LocalDate> fechasFeriadas = feriados.stream()
				.map(Feriado::getFecha)
				.toList();
		LocalDate hoy = LocalDate.now();
		LocalDate fechaLimite = hoy.plusMonths(2);
		List<Programacion> programacionesActivas = iProgramacionRepository.findByActivo(true);
		// Los días de cada empleado se leen de la empresa de CADA programación (antes era siempre la 2).
		Map<Integer, List<DiasPorEmpleado>> diasPorEmpresa = new HashMap<>();
		for (Programacion prog : programacionesActivas) {
			Integer idEmpresaProg = prog.getIdEmpresa();
			if (idEmpresaProg == null) {
				log.warn("Programación {} sin empresa: se omite en la generación automática",
						prog.getIdProgramacion());
				continue;
			}
			var empleadosPorEmpresa = diasPorEmpresa.computeIfAbsent(idEmpresaProg,
					iDiasPorEmpleadoRepository::findByEmpresa);
			LocalDate fechaInicio = prog.getFechaInicial()
					.toInstant()
					.atZone(ZoneId.systemDefault())
					.toLocalDate();

			LocalDate fechaFin = prog.getFechaFinal()
					.toInstant()
					.atZone(ZoneId.systemDefault())
					.toLocalDate();

			while (!fechaInicio.isAfter(fechaFin)) {

				if (fechaInicio.isAfter(fechaLimite)) {
					break;
				}

				DayOfWeek dia = fechaInicio.getDayOfWeek();
				int numeroDia = dia.getValue();
				boolean esFeriado = fechasFeriadas.contains(fechaInicio);

				// Los domingos también se generan, pero solo para quien lo tenga marcado en DiasPorEmpleado (día 7).
				if (!esFeriado) {
					for (DiasPorEmpleado dpe : empleadosPorEmpresa) {
						Set<Integer> diasHabilitados = dpe.getDias();
						if (diasHabilitados != null && diasHabilitados.contains(numeroDia)) {

							Integer idProgramacion = prog.getIdProgramacion();
							Integer idEmpleado = dpe.getEmpleado().getIdEmpleado();

							var programacionDetalle = iProgramacionDetalleRepository
									.existeProgramacionDetalle(idProgramacion, idEmpleado, numeroDia);
							log.info("programacionDetalle vacio? {}", ObjectUtils.isEmpty(programacionDetalle));
							if (ObjectUtils.isEmpty(programacionDetalle)) {
								DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

								String strFEcha = fechaInicio.format(formatter);
								DayOfWeek dayOfWeek = fechaInicio.getDayOfWeek();
								ProgramacionDetalle programacionDetalle1 = ProgramacionDetalle.builder()
										.programacion(prog)
										.empleado(Empleado.builder().idEmpleado(idEmpleado).build())
										.numeroDiaSemana(numeroDia)
										.fecha(fechaInicio)
										.strFecha(strFEcha)
										.activo(true)
										.diaSemana(nombreDia(dayOfWeek))
										.build();

								log.info("Programar dia: {}", programacionDetalle1);
								iProgramacionDetalleRepository.save(programacionDetalle1);

							} else {
								log.info("ya existe programacionDetalle {}", programacionDetalle);
							}

						}
					}
				}

				fechaInicio = fechaInicio.plusDays(1);
			}

		}

		log.info("Verificación completada.");
	}
}

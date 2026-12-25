package com.gafahtec.consultorio.service.impl;

import com.gafahtec.consultorio.dto.request.CitaRequest;
import com.gafahtec.consultorio.dto.response.*;
import com.gafahtec.consultorio.exception.ResourceNotFoundException;
import com.gafahtec.consultorio.model.consultorio.Cita;
import com.gafahtec.consultorio.model.consultorio.HistoriaClinica;
import com.gafahtec.consultorio.model.consultorio.Horario;
import com.gafahtec.consultorio.model.consultorio.ProgramacionDetalle;
import com.gafahtec.consultorio.repository.ICitaRepository;
import com.gafahtec.consultorio.repository.IHistoriaClinicaRepository;
import com.gafahtec.consultorio.repository.IHorarioRepository;
import com.gafahtec.consultorio.repository.IProgramacionDetalleRepository;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.service.ICitaService;
import com.gafahtec.consultorio.util.Constants;
import lombok.AllArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@AllArgsConstructor
@Transactional
@Service
public class CitaServiceImpl implements ICitaService {

	private ICitaRepository iCitaRepository;
	private IHorarioRepository iHorarioRepository;
	private IProgramacionDetalleRepository iProgramacionDetalleRepository;
	private IHistoriaClinicaRepository iHistoriaClinicaRepository;
	private CurrentUserService currentUserService;

	@Override
	public Page<CitaResponse> listarPageable(Pageable pageable) throws ResourceNotFoundException {
		Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
				Sort.by("programacionDetalle.fecha").descending());

		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(sortedPageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		Page<Cita> citas;
		if (currentUserService.isSuperUser()) {
			citas = iCitaRepository.listarParaSuper(idEmpresa, "", sortedPageable);
		} else if (idEmpresa != null && idMedico != null) {
			citas = iCitaRepository.listarActivasPorEmpresaYEmpleado(idEmpresa, idMedico, sortedPageable);
		} else if (idEmpresa != null) {
			citas = iCitaRepository.listarActivasPorEmpresa(idEmpresa, sortedPageable);
		} else {
			citas = iCitaRepository.listarActivas(sortedPageable);
		}
		return citas.map(this::entityToResponse);
	}

	/** Un médico solo ve sus propias citas; el resto de roles no se filtra. */
	private List<Cita> limitarAlMedico(List<Cita> citas) {
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		if (idMedico == null) {
			return citas;
		}
		return citas.stream().filter(c -> esDelMedico(c, idMedico)).toList();
	}

	private static boolean esDelMedico(Cita cita, Integer idMedico) {
		var detalle = cita.getProgramacionDetalle();
		return detalle != null && detalle.getEmpleado() != null
				&& idMedico.equals(detalle.getEmpleado().getIdEmpleado());
	}

	@Override
	public Page<CitaResponse> buscarCitas(String search, Pageable pageable) throws ResourceNotFoundException {
		Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
				Sort.by("programacionDetalle.fecha").descending());

		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(sortedPageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		Page<Cita> citas;
		if (currentUserService.isSuperUser()) {
			citas = iCitaRepository.listarParaSuper(idEmpresa, search, sortedPageable);
		} else if (idEmpresa != null && idMedico != null) {
			citas = iCitaRepository.buscarCitasPorEmpresaYEmpleado(search, idEmpresa, idMedico, sortedPageable);
		} else if (idEmpresa != null) {
			citas = iCitaRepository.buscarCitasPorEmpresa(search, idEmpresa, sortedPageable);
		} else {
			citas = iCitaRepository.buscarCitas(search, sortedPageable);
		}
		return citas.map(this::entityToResponse);
	}

	public void registrarHorarios(List<ProgramacionDetalle> list) {
		if (list == null || list.isEmpty()) {
			return;
		}
		Integer idEmpresa = list.stream()
				.map(ProgramacionDetalle::getProgramacion)
				.filter(Objects::nonNull)
				.map(p -> p.getIdEmpresa())
				.filter(Objects::nonNull)
				.findFirst()
				.orElse(null);
		List<Horario> horarios = (idEmpresa != null)
				? iHorarioRepository.findByIdEmpresaAndActivoTrue(idEmpresa)
				: iHorarioRepository.findAll();

		for (ProgramacionDetalle programacionDetalle : list) {
			for (Horario horario : horarios) {
				iCitaRepository.save(Cita.builder()
						.programacionDetalle(programacionDetalle)
						.horario(horario)
						.atendido(Constants.ACTIVO)
						.activo(Constants.ACTIVO)
						.build());
			}
		}
	}

	@Override
	public List<CitaResponse> listarCitas(Integer idProgramacionDetalle) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		assertCanAccessProgramacionDetalle(idProgramacionDetalle);
		return limitarAlMedico(iCitaRepository.findByProgramacionDetalleOrderByCita(idProgramacionDetalle))
				.stream().map(this::entityToResponse).toList();
	}

	@Override
	public List<CitaResponse> listaCitados(Integer idEmpresaSolicitada) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.empresaParaListado(idEmpresaSolicitada);
		LocalDate fechaActual = LocalDate.now();
		DateTimeFormatter formato = DateTimeFormatter.ofPattern("dd/MM/yyyy");
		String fechaFormateada = fechaActual.format(formato);

		return limitarAlMedico(iCitaRepository.listaCitadosPorEmpresa(idEmpresa, fechaFormateada, fechaActual))
				.stream().map(this::entityToResponse).toList();
	}

	@Override
	public List<CitaResponse> listaCitados(Integer idEmpresaSolicitada, String desde, String hasta,
			boolean soloPendientes) {
		if ((desde == null || desde.isBlank()) && (hasta == null || hasta.isBlank()) && !soloPendientes) {
			return listaCitados(idEmpresaSolicitada);
		}
		LocalDate hoy = LocalDate.now();
		LocalDate fechaDesde = (desde == null || desde.isBlank()) ? hoy : LocalDate.parse(desde.trim());
		LocalDate fechaHasta = (hasta == null || hasta.isBlank()) ? hoy : LocalDate.parse(hasta.trim());
		if (fechaHasta.isBefore(fechaDesde)) {
			throw new IllegalArgumentException("'hasta' no puede ser anterior a 'desde'");
		}
		if (java.time.temporal.ChronoUnit.DAYS.between(fechaDesde, fechaHasta) > MAX_DIAS_RANGO_AGENDA) {
			throw new IllegalArgumentException("El rango no puede superar " + MAX_DIAS_RANGO_AGENDA + " días");
		}
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.empresaParaListado(idEmpresaSolicitada);
		return limitarAlMedico(iCitaRepository.listaCitadosPorRango(idEmpresa, fechaDesde, fechaHasta, soloPendientes))
				.stream().map(this::entityToResponse).toList();
	}

	@Override
	public Page<CitaResponse> listaHistorialCitaCliente(String numeroDocumento, Pageable paging) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(paging);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		Page<Cita> page;
		if (idMedico != null && idEmpresa != null) {
			page = iCitaRepository.listaHistorialCitaClientePorEmpresaYEmpleado(numeroDocumento, idEmpresa, idMedico,
					paging);
		} else if (idMedico != null) {
			page = iCitaRepository.listaHistorialCitaClientePorEmpleado(numeroDocumento, idMedico, paging);
		} else if (idEmpresa != null) {
			page = iCitaRepository.listaHistorialCitaClientePorEmpresa(numeroDocumento, idEmpresa, paging);
		} else {
			page = iCitaRepository.listaHistorialCitaCliente(numeroDocumento, paging);
		}
		return page.map(this::entityToResponse);
	}

	/** Solo para el Scheduler: corre sin usuario autenticado, por eso no valida empresa. */
	@Override
	public List<Cita> listarNoAtendidos(Integer idProgramacionDetalle, Boolean atendido) {
		return iCitaRepository.getNoAtendidos(idProgramacionDetalle, atendido);
	}

	@Override
	public CitaResponse registrar(CitaRequest request) {
		assertDiaDisponible(assertCanAccessProgramacionDetalle(request.getIdProgramacionDetalle()));
		assertCanAccessHistoriaClinica(request.getIdHistoriaClinica());
		assertCanAccessHorario(request.getIdHorario());
		assertHorarioLibre(request.getIdProgramacionDetalle(), request.getIdHorario(), null);
		var obj = iCitaRepository.save(Cita.builder()
				.horario(Horario.builder().idHorario(request.getIdHorario()).build())
				.programacionDetalle(ProgramacionDetalle.builder()
						.idProgramacionDetalle(request.getIdProgramacionDetalle()).build())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(request.getIdHistoriaClinica()).build())
				.atendido(Constants.DESATENDIDO)
				.activo(Constants.ACTIVO)
				.build());
		return entityToResponse(obj);
	}

	@Override
	public CitaResponse modificar(CitaRequest request) {
		var actual = loadAndAuthorizeCita(request.getIdCita());
		if (!currentUserService.puedeAtenderCitas()) {
			if (Boolean.TRUE.equals(actual.getAtendido()) && actual.getHistoriaClinica() != null) {
				throw new IllegalArgumentException("No se puede modificar una cita ya atendida");
			}
			if (traeDatosDeAtencion(request)) {
				throw new AccessDeniedException("Solo el médico puede atender la cita");
			}
		}
		var detalle = assertCanAccessProgramacionDetalle(request.getIdProgramacionDetalle());
		// Reprogramar a otro día exige que ese día siga vigente; atender tarde la misma cita, no.
		Integer idDetalleActual = actual.getProgramacionDetalle() != null
				? actual.getProgramacionDetalle().getIdProgramacionDetalle()
				: null;
		if (!detalle.getIdProgramacionDetalle().equals(idDetalleActual)) {
			assertDiaDisponible(detalle);
		}
		assertDatosDeAtencionCompletos(request, actual);
		if (request.getIdHistoriaClinica() != null) {
			assertCanAccessHistoriaClinica(request.getIdHistoriaClinica());
		}
		if (request.getIdHorario() != null) {
			assertCanAccessHorario(request.getIdHorario());
			assertHorarioLibre(request.getIdProgramacionDetalle(), request.getIdHorario(), request.getIdCita());
		}
		var obj = iCitaRepository.save(Cita.builder()
				.idCita(request.getIdCita())
				.historiaClinica(HistoriaClinica.builder().idHistoriaClinica(request.getIdHistoriaClinica()).build())
				.programacionDetalle(
						ProgramacionDetalle.builder().idProgramacionDetalle(request.getIdProgramacionDetalle()).build())
				.horario(Horario.builder().idHorario(request.getIdHorario()).build())
				.atendido(request.getAtendido())
				.informe(request.getInforme())
				.motivo(request.getMotivo())
				.diagnostico(request.getDiagnostico())
				.activo(Constants.ACTIVO)
				.motivoCancelacion(actual.getMotivoCancelacion())
				.build());
		return entityToResponse(obj);
	}

	@Override
	public List<CitaResponse> listar() {
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Page<Cita> citas = (idEmpresa != null)
				? iCitaRepository.listarActivasPorEmpresa(idEmpresa, Pageable.unpaged())
				: iCitaRepository.listarActivas(Pageable.unpaged());
		return limitarAlMedico(citas.getContent()).stream().map(this::entityToResponse).toList();
	}

	@Override
	public CitaResponse listarPorId(Integer id) {
		return entityToResponse(loadAndAuthorizeCita(id));
	}

	@Override
	public void eliminar(Integer id) {
		eliminar(id, null);
	}

	@Override
	public void eliminar(Integer id, String motivo) {
		var cita = loadAndAuthorizeCita(id);
		// Los huecos generados por registrarHorarios nacen con atendido=true y sin paciente.
		if (Boolean.TRUE.equals(cita.getAtendido()) && cita.getHistoriaClinica() != null) {
			throw new IllegalArgumentException("No se puede anular una cita ya atendida");
		}
		String motivoLimpio = motivo == null ? "" : motivo.trim();
		if (cita.getHistoriaClinica() != null && motivoLimpio.isEmpty()) {
			throw new IllegalArgumentException("Debe indicar el motivo de cancelación");
		}
		if (motivoLimpio.length() > 500) {
			throw new IllegalArgumentException("El motivo de cancelación no puede superar 500 caracteres");
		}
		cita.setMotivoCancelacion(motivoLimpio.isEmpty() ? null : motivoLimpio);
		cita.setActivo(Boolean.FALSE);
		iCitaRepository.save(cita);
	}

	public Cita modificarToEntity(Cita request) {
		return iCitaRepository.save(request);
	}

	private static final long MAX_DIAS_RANGO_AGENDA = 100;

	@Override
	@Transactional(readOnly = true)
	public List<CitaResponse> listarPorRango(String desde, String hasta) {
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
		LocalDate fechaDesde = LocalDate.parse(desde.trim(), formatter);
		LocalDate fechaHasta = LocalDate.parse(hasta.trim(), formatter);
		if (fechaHasta.isBefore(fechaDesde)) {
			throw new IllegalArgumentException("'hasta' no puede ser anterior a 'desde'");
		}
		if (java.time.temporal.ChronoUnit.DAYS.between(fechaDesde, fechaHasta) > MAX_DIAS_RANGO_AGENDA) {
			throw new IllegalArgumentException("El rango no puede superar " + MAX_DIAS_RANGO_AGENDA + " días");
		}
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		List<Cita> citas = (idEmpresa != null)
				? iCitaRepository.listarPorRangoPorEmpresa(fechaDesde, fechaHasta, idEmpresa)
				: iCitaRepository.listarPorRango(fechaDesde, fechaHasta);
		return limitarAlMedico(citas).stream().map(this::entityToResponse).toList();
	}

	public List<DoctorDisponibleResponse> listarCitados(String fecha) {
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
		LocalDate date = LocalDate.parse(fecha.trim(), formatter);
		List<Cita> citas = citasDelDiaSegunEmpresa(date);

		List<DoctorDisponibleResponse> atenciones = citas
				.stream().map(c -> {

					var list = new ArrayList<CitadosResponse>();
					var hc = c.getHistoriaClinica();
					String nombrePaciente = hc != null
							? String.format("%s %s %s",
									Objects.toString(hc.getApellidoPaterno(), ""),
									Objects.toString(hc.getApellidoMaterno(), ""),
									Objects.toString(hc.getNombres(), "")).trim()
							: "Sin paciente asignado";
					var citado = CitadosResponse.builder()
							.paciente(nombrePaciente)
							.horario(c.getHorario() != null ? c.getHorario().getDescripcion() : "")
							.idCita(c.getIdCita())
							.numeroDocumento(hc != null ? hc.getNumeroDocumento() : null)
							.idHistoriaClinica(hc != null ? hc.getIdHistoriaClinica() : null)
							.atendido(Boolean.TRUE.equals(c.getAtendido()))
							.build();
					list.add(citado);

					return DoctorDisponibleResponse.builder()
							.medico(c.getProgramacionDetalle().getEmpleado().getApellidoPaterno() + " " +
									c.getProgramacionDetalle().getEmpleado().getApellidoMaterno() + " " +
									c.getProgramacionDetalle().getEmpleado().getNombres())
							.citados(list)
							.build();
				}).toList();

		return agruparCitas(atenciones).entrySet().stream()
				.map(entry -> DoctorDisponibleResponse.builder()
						.citados(entry.getValue())
						.medico(entry.getKey())
						.build())
				.toList();
	}

	/** Citas de un día limitadas a la empresa del usuario (SUPER ve todas; sin empresa, ninguna). */
	private List<Cita> citasDelDiaSegunEmpresa(LocalDate date) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Collections.emptyList();
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		List<Cita> citas = (idEmpresa != null)
				? iCitaRepository.listarPacientesHoyPorEmpresa(date, idEmpresa)
				: iCitaRepository.listarPacientesHoy(date);
		return limitarAlMedico(citas);
	}

	public Map<String, List<CitadosResponse>> agruparCitas(List<DoctorDisponibleResponse> atenciones) {
		return atenciones.stream()
				.collect(Collectors.groupingBy(
						DoctorDisponibleResponse::getMedico,
						Collectors.flatMapping(
								d -> d.getCitados().stream(),
								Collectors.toList())));
	}

	private Cita loadAndAuthorizeCita(Integer idCita) {
		if (currentUserService.mustReturnEmptyLists()) {
			throw new ResourceNotFoundException("Cita no encontrada");
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		var cita = (idEmpresa != null)
				? iCitaRepository.findByIdActivaPorEmpresa(idCita, idEmpresa)
				: iCitaRepository.findByIdActiva(idCita);
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		return cita.filter(c -> idMedico == null || esDelMedico(c, idMedico))
				.orElseThrow(() -> new ResourceNotFoundException("Cita no encontrada"));
	}

	private static void assertDiaDisponible(ProgramacionDetalle detalle) {
		if (Boolean.FALSE.equals(detalle.getActivo())
				|| (detalle.getFecha() != null && detalle.getFecha().isBefore(LocalDate.now()))) {
			throw new IllegalArgumentException("El día seleccionado ya no está disponible");
		}
	}

	/** Al atender (o editar una consulta) motivo y diagnóstico son obligatorios; las consultas antiguas sin ellos se respetan. */
	private static void assertDatosDeAtencionCompletos(CitaRequest request, Cita actual) {
		if (!Boolean.TRUE.equals(request.getAtendido()) || request.getIdHistoriaClinica() == null) {
			return;
		}
		boolean yaAtendida = Boolean.TRUE.equals(actual.getAtendido()) && actual.getHistoriaClinica() != null;
		if (!StringUtils.hasText(request.getMotivo()) && (!yaAtendida || StringUtils.hasText(actual.getMotivo()))) {
			throw new IllegalArgumentException("El motivo de la consulta es obligatorio");
		}
		if (!StringUtils.hasText(request.getDiagnostico())
				&& (!yaAtendida || StringUtils.hasText(actual.getDiagnostico()))) {
			throw new IllegalArgumentException("El diagnóstico es obligatorio");
		}
	}

	private ProgramacionDetalle assertCanAccessProgramacionDetalle(Integer idProgramacionDetalle) {
		if (idProgramacionDetalle == null) {
			throw new IllegalArgumentException("idProgramacionDetalle es obligatorio");
		}
		var detalle = iProgramacionDetalleRepository.findById(idProgramacionDetalle)
				.orElseThrow(() -> new ResourceNotFoundException(
						"Programación detalle no encontrada: " + idProgramacionDetalle));
		if (detalle.getProgramacion() != null) {
			currentUserService.assertCanAccessEmpresa(detalle.getProgramacion().getIdEmpresa());
		}
		// Un médico solo agenda y consulta en su propia programación.
		Integer idMedico = currentUserService.getEmpleadoRestringidoParaMedico();
		if (idMedico != null && (detalle.getEmpleado() == null
				|| !idMedico.equals(detalle.getEmpleado().getIdEmpleado()))) {
			throw new IllegalArgumentException("Solo puede gestionar citas de su propia agenda");
		}
		return detalle;
	}

	private void assertHorarioLibre(Integer idProgramacionDetalle, Integer idHorario, Integer idCitaPropia) {
		if (iCitaRepository.horarioOcupado(idProgramacionDetalle, idHorario,
				idCitaPropia != null ? idCitaPropia : 0)) {
			throw new IllegalArgumentException("El horario ya está reservado");
		}
	}

	private static boolean traeDatosDeAtencion(CitaRequest request) {
		return Boolean.TRUE.equals(request.getAtendido())
				|| StringUtils.hasText(request.getInforme())
				|| StringUtils.hasText(request.getMotivo())
				|| StringUtils.hasText(request.getDiagnostico());
	}

	private void assertCanAccessHistoriaClinica(Integer idHistoriaClinica) {
		if (idHistoriaClinica == null) {
			return;
		}
		var historia = iHistoriaClinicaRepository.findById(idHistoriaClinica)
				.orElseThrow(() -> new ResourceNotFoundException(
						"Historia clínica no encontrada: " + idHistoriaClinica));
		if (historia.getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(historia.getEmpresa().getIdEmpresa());
		}
	}

	private void assertCanAccessHorario(Integer idHorario) {
		if (idHorario == null) {
			return;
		}
		var horario = iHorarioRepository.findById(idHorario)
				.orElseThrow(() -> new ResourceNotFoundException("Horario no encontrado: " + idHorario));
		currentUserService.assertCanAccessEmpresa(horario.getIdEmpresa());
	}

	private CitaResponse entityToResponse(Cita entity) {
		var response = new CitaResponse();
		BeanUtils.copyProperties(entity, response);
		if (entity.getHistoriaClinica() != null) {
			var historiaClinica = new HistoriaClinicaResponse();
			BeanUtils.copyProperties(entity.getHistoriaClinica(), historiaClinica);
			response.setHistoriaClinica(historiaClinica);
		} else {
			response.setHistoriaClinica(null);
		}
		if (entity.getHorario() != null) {
			var horarioResponse = new HorarioResponse();
			BeanUtils.copyProperties(entity.getHorario(), horarioResponse);
			response.setHorario(horarioResponse);
		} else {
			response.setHorario(null);
		}
		var programacionDetalleResponse = new ProgramacionDetalleResponse();
		BeanUtils.copyProperties(entity.getProgramacionDetalle(), programacionDetalleResponse);

		if (!Objects.isNull(entity.getProgramacionDetalle().getEmpleado())) {

			var empleado = new EmpleadoResponse();
			BeanUtils.copyProperties(entity.getProgramacionDetalle().getEmpleado(), empleado);

			if (entity.getProgramacionDetalle().getEmpleado().getTipoEmpleado() != null) {
				var tipoEmpleado = new TipoEmpleadoResponse();
				BeanUtils.copyProperties(entity.getProgramacionDetalle().getEmpleado().getTipoEmpleado(), tipoEmpleado);
				empleado.setTipoEmpleado(tipoEmpleado);
			}

			programacionDetalleResponse.setEmpleado(empleado);
		}
		response.setProgramacionDetalle(programacionDetalleResponse);
		return response;
	}

}

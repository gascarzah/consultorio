package com.gafahtec.consultorio.security;

import java.util.Optional;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IUsuarioRepository;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

	public static final String HEADER_EMPRESA = "X-Empresa-Id";

	private final IUsuarioRepository usuarioRepository;

	public Optional<Usuario> getCurrentUsuario() {
		var authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication == null || authentication.getName() == null) {
			return Optional.empty();
		}
		return usuarioRepository.findByEmailWithEmpresa(authentication.getName())
				.or(() -> usuarioRepository.findByEmail(authentication.getName()));
	}

	public boolean hasAuthority(String roleName) {
		return getCurrentUsuario()
				.map(Usuario::getRoles)
				.map(roles -> roles.stream()
						.anyMatch(r -> roleName.equalsIgnoreCase(r.getNombre())))
				.orElse(false);
	}

	public boolean isSuperUser() {
		return hasAuthority("SUPER");
	}

	/**
	 * Empresa por la que se filtran las lecturas.
	 * No-SUPER: su propia empresa ({@code null} si no tiene).
	 * SUPER: la elegida en la cabecera {@value #HEADER_EMPRESA} en peticiones GET; sin cabecera, {@code null} (todas).
	 */
	public Integer getEmpresaRestringidaParaAdmin() {
		if (isSuperUser()) {
			return getEmpresaFiltroSuper();
		}
		return getEmpresaDelUsuario();
	}

	/**
	 * Empresa para un listado que recibe idEmpresa en la ruta o como parámetro.
	 * SUPER: su filtro ({@code null} = todas); ignora el valor enviado, que suele ser su empresa de sistema.
	 * Resto: siempre la suya.
	 */
	public Integer empresaParaListado(Integer solicitada) {
		if (isSuperUser()) {
			return getEmpresaFiltroSuper();
		}
		Integer propia = getEmpresaDelUsuario();
		return propia != null ? propia : solicitada;
	}

	private Integer getEmpresaDelUsuario() {
		return getCurrentUsuario()
				.map(Usuario::getEmpleado)
				.filter(e -> e != null && e.getEmpresa() != null)
				.map(e -> e.getEmpresa().getIdEmpresa())
				.orElse(null);
	}

	/** Solo lecturas: las escrituras del SUPER siguen usando el idEmpresa que envía en el cuerpo. */
	private Integer getEmpresaFiltroSuper() {
		if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs)) {
			return null;
		}
		HttpServletRequest request = attrs.getRequest();
		if (!"GET".equalsIgnoreCase(request.getMethod())) {
			return null;
		}
		String valor = request.getHeader(HEADER_EMPRESA);
		if (valor == null || valor.isBlank()) {
			return null;
		}
		try {
			int id = Integer.parseInt(valor.trim());
			return id > 0 ? id : null;
		} catch (NumberFormatException e) {
			return null;
		}
	}

	/**
	 * Empleado al que queda restringido un médico: ve solo sus propias citas.
	 * Es médico quien tiene un rol de médico/doctor/odontólogo y no es SUPER ni ADMIN.
	 * {@code null} = sin restricción (secretaría, administración, SUPER, o usuario sin empleado).
	 */
	public Integer getEmpleadoRestringidoParaMedico() {
		var usuario = getCurrentUsuario().orElse(null);
		if (usuario == null || usuario.getEmpleado() == null || usuario.getRoles() == null) {
			return null;
		}
		boolean administra = usuario.getRoles().stream()
				.anyMatch(r -> "SUPER".equalsIgnoreCase(r.getNombre()) || "ADMIN".equalsIgnoreCase(r.getNombre()));
		if (administra) {
			return null;
		}
		boolean esMedico = usuario.getRoles().stream()
				.map(r -> r.getNombre() == null ? "" : r.getNombre().toLowerCase())
				.anyMatch(n -> n.contains("medico") || n.contains("médico") || n.contains("doctor")
						|| n.contains("odontolog"));
		return esMedico ? usuario.getEmpleado().getIdEmpleado() : null;
	}

	/** Atender una cita (marcarla atendida, motivo, diagnóstico, informe): médico, SUPER o ADMIN. */
	public boolean puedeAtenderCitas() {
		return isSuperUser() || hasAuthority("ADMIN") || getEmpleadoRestringidoParaMedico() != null;
	}

	/**
	 * True si el usuario no es SUPER y no tiene empresa: no debe ver datos de ninguna clínica.
	 */
	public boolean mustReturnEmptyLists() {
		return !isSuperUser() && getEmpresaDelUsuario() == null;
	}

	/**
	 * Para escrituras: fuerza la empresa del usuario no-SUPER.
	 * SUPER debe enviar idEmpresa.
	 * Sin SecurityContext (p.ej. seed en arranque): acepta el idEmpresa solicitado.
	 */
	public Integer resolveEmpresaIdForWrite(Integer requestedEmpresaId) {
		Integer restricted = isSuperUser() ? null : getEmpresaDelUsuario();
		if (restricted != null) {
			if (requestedEmpresaId != null && !restricted.equals(requestedEmpresaId)) {
				throw new IllegalArgumentException("No puede operar sobre otra empresa");
			}
			return restricted;
		}
		if (!hasAuthenticatedPrincipal()) {
			if (requestedEmpresaId == null) {
				throw new IllegalArgumentException("idEmpresa es obligatorio");
			}
			return requestedEmpresaId;
		}
		if (!isSuperUser()) {
			throw new AccessDeniedException("Usuario sin empresa asociada");
		}
		if (requestedEmpresaId == null) {
			throw new IllegalArgumentException("idEmpresa es obligatorio");
		}
		return requestedEmpresaId;
	}

	private boolean hasAuthenticatedPrincipal() {
		var authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication == null || !authentication.isAuthenticated()) {
			return false;
		}
		String name = authentication.getName();
		return name != null && !name.isBlank() && !"anonymousUser".equalsIgnoreCase(name);
	}

	public void assertCanAccessEmpresa(Integer idEmpresa) {
		if (idEmpresa == null) {
			return;
		}
		if (isSuperUser()) {
			return;
		}
		if (mustReturnEmptyLists()) {
			throw new AccessDeniedException("Usuario sin empresa asociada");
		}
		Integer restricted = getEmpresaDelUsuario();
		if (restricted != null && !restricted.equals(idEmpresa)) {
			throw new IllegalArgumentException("Acceso denegado a datos de otra empresa");
		}
	}
}

package com.gafahtec.consultorio.security;

import java.util.Optional;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IUsuarioRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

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
	 * Empresa a la que queda restringido el usuario.
	 * {@code null} = SUPER (sin restricción) o usuario sin empresa asociada.
	 */
	public Integer getEmpresaRestringidaParaAdmin() {
		if (isSuperUser()) {
			return null;
		}
		return getCurrentUsuario()
				.map(Usuario::getEmpleado)
				.filter(e -> e != null && e.getEmpresa() != null)
				.map(e -> e.getEmpresa().getIdEmpresa())
				.orElse(null);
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

	/**
	 * True si el usuario no es SUPER y no tiene empresa: no debe ver datos de ninguna clínica.
	 */
	public boolean mustReturnEmptyLists() {
		return !isSuperUser() && getEmpresaRestringidaParaAdmin() == null;
	}

	/**
	 * Para escrituras: fuerza la empresa del usuario no-SUPER.
	 * SUPER debe enviar idEmpresa.
	 * Sin SecurityContext (p.ej. seed en arranque): acepta el idEmpresa solicitado.
	 */
	public Integer resolveEmpresaIdForWrite(Integer requestedEmpresaId) {
		Integer restricted = getEmpresaRestringidaParaAdmin();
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
		if (mustReturnEmptyLists()) {
			throw new AccessDeniedException("Usuario sin empresa asociada");
		}
		Integer restricted = getEmpresaRestringidaParaAdmin();
		if (restricted != null && !restricted.equals(idEmpresa)) {
			throw new IllegalArgumentException("Acceso denegado a datos de otra empresa");
		}
	}
}

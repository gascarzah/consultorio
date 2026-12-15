package com.gafahtec.consultorio.security;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.gafahtec.consultorio.model.auth.Rol;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IRolMenuRepository;

import lombok.RequiredArgsConstructor;

@Component("authz")
@RequiredArgsConstructor
public class AuthorizationService {

	private final CurrentUserService currentUserService;
	private final IRolMenuRepository rolMenuRepository;

	public boolean isSuper() {
		return currentUserService.hasAuthority("SUPER");
	}

	public boolean isAdmin() {
		return currentUserService.hasAuthority("ADMIN");
	}

	public boolean isSuperOrAdmin() {
		return isSuper() || isAdmin();
	}

	/** Cualquier usuario autenticado con al menos un rol activo. */
	public boolean canAccessApp() {
		return currentUserService.getCurrentUsuario()
				.map(Usuario::getRoles)
				.map(roles -> roles != null && !roles.isEmpty())
				.orElse(false);
	}

	/**
	 * Acceso si SUPER o si alguno de los roles del usuario tiene alguno de los paths de menú.
	 * Los paths deben coincidir con {@code menu.path} (ej. {@code listar-cita}).
	 */
	public boolean canAccessMenu(String... menuPaths) {
		if (menuPaths == null || menuPaths.length == 0) {
			return false;
		}
		if (isSuper()) {
			return true;
		}
		return currentUserService.getCurrentUsuario()
				.map(Usuario::getRoles)
				.filter(roles -> roles != null && !roles.isEmpty())
				.map(roles -> {
					Set<Integer> roleIds = roles.stream()
							.map(Rol::getIdRol)
							.collect(Collectors.toSet());
					return rolMenuRepository.existsByRoleIdsAndMenuPaths(roleIds, Arrays.asList(menuPaths));
				})
				.orElse(false);
	}

	/** True si el usuario autenticado tiene el rol indicado (por id). */
	public boolean hasRoleId(Integer idRol) {
		if (idRol == null) {
			return false;
		}
		return currentUserService.getCurrentUsuario()
				.map(Usuario::getRoles)
				.map(roles -> roles != null && roles.stream()
						.anyMatch(r -> idRol.equals(r.getIdRol())))
				.orElse(false);
	}

	/** Lectura de rol propio o gestión completa SUPER/ADMIN. */
	public boolean canReadRole(Integer idRol) {
		return isSuperOrAdmin() || hasRoleId(idRol);
	}

	/** True si el email coincide con el usuario autenticado (case-insensitive). */
	public boolean isCurrentUser(String email) {
		if (email == null || email.isBlank()) {
			return false;
		}
		return currentUserService.getCurrentUsuario()
				.map(Usuario::getEmail)
				.map(current -> current.equalsIgnoreCase(email.trim()))
				.orElse(false);
	}
}

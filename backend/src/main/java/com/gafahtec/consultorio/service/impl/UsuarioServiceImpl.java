package com.gafahtec.consultorio.service.impl;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import com.gafahtec.consultorio.repository.IEmpleadoRepository;
import com.gafahtec.consultorio.repository.IEmpresaRepository;
import com.gafahtec.consultorio.repository.IRolRepository;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.repository.IUsuarioRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.beans.BeanUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.config.JwtService;
import com.gafahtec.consultorio.dto.request.AuthenticationRequest;
import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.dto.request.CambiarPasswordRequest;
import com.gafahtec.consultorio.dto.request.UsuarioRequest;
import com.gafahtec.consultorio.dto.response.UsuarioResponse;
import com.gafahtec.consultorio.enums.TokenType;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.auth.Rol;
import com.gafahtec.consultorio.model.auth.Token;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.service.IUsuarioService;
import com.gafahtec.consultorio.security.CurrentUserService;
import com.gafahtec.consultorio.util.Constants;
import com.gafahtec.consultorio.util.DispositivoUtil;
import com.gafahtec.consultorio.util.EmailUtil;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import lombok.extern.log4j.Log4j2;

@Service
@Transactional
@AllArgsConstructor
@Log4j2
public class UsuarioServiceImpl implements IUsuarioService {
	private final IUsuarioRepository iUsuarioRepository;
	private final ITokenRepository iTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final AuthenticationManager authenticationManager;
	private final IEmpresaRepository iEmpresaRepository;
	private final IEmpleadoRepository iEmpleadoRepository;
	private final IRolRepository iRolRepository;
	private final CurrentUserService currentUserService;

	public Usuario register(UsuarioRequest usuarioRequest) {

		var usuarioRegistrado = iUsuarioRepository.findByEmail(usuarioRequest.getEmail());

		if (usuarioRegistrado.isEmpty()) {
			// Flujo usado por el frontend actual: se crea usuario para un empleado ya existente.
			if (usuarioRequest.getIdEmpleado() != null) {
				var empleado = iEmpleadoRepository.findById(usuarioRequest.getIdEmpleado())
						.orElseThrow(() -> new EntityNotFoundException(
								"Empleado no encontrado con ID: " + usuarioRequest.getIdEmpleado()));
				assertEmpleadoActivo(empleado);
				Integer idEmpresaEmpleado = empleado.getEmpresa() != null
						? empleado.getEmpresa().getIdEmpresa()
						: null;
				Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(
						usuarioRequest.getIdEmpresa() != null ? usuarioRequest.getIdEmpresa() : idEmpresaEmpleado);
				if (idEmpresaEmpleado == null || !idEmpresa.equals(idEmpresaEmpleado)) {
					throw new IllegalArgumentException("La empresa seleccionada no corresponde al empleado");
				}

				Set<Rol> hashRoles = new HashSet<>();
				hashRoles.add(iRolRepository.findById(usuarioRequest.getIdRol())
						.orElseThrow(() -> new EntityNotFoundException(
								"Rol no encontrado con ID: " + usuarioRequest.getIdRol())));

				var clave = passwordDeAlta(usuarioRequest);
				var user = Usuario.builder()
						.email(usuarioRequest.getEmail())
						.password(clave.encoded())
						.empleado(empleado)
						.roles(hashRoles)
						.build();

				var savedUser = iUsuarioRepository.save(user);
				savedUser.setPasswordTemporal(clave.rawParaMostrar());
				var jwtToken = jwtService.generateToken(user);
				saveUserToken(savedUser, jwtToken);
				return savedUser;
			}

			Integer idEmpresa = currentUserService.resolveEmpresaIdForWrite(usuarioRequest.getIdEmpresa());
			var empresa = iEmpresaRepository
					.findById(idEmpresa)
					.orElseThrow(() -> new EntityNotFoundException(
							"Empresa no encontrada con ID: " + idEmpresa));

			if (usuarioRequest.getNumeroDocumento() != null && !usuarioRequest.getNumeroDocumento().isBlank()
					&& iEmpleadoRepository.existsByEmpresa_IdEmpresaAndNumeroDocumento(idEmpresa,
							usuarioRequest.getNumeroDocumento())) {
				throw new IllegalArgumentException("Ya existe un empleado con ese documento en la empresa");
			}

			var empleado = Empleado.builder()
					.activo(Constants.ACTIVO)
					.nombres(usuarioRequest.getNombres())
					.apellidoPaterno(usuarioRequest.getApellidoPaterno())
					.apellidoMaterno(usuarioRequest.getApellidoMaterno())
					.numeroDocumento(usuarioRequest.getNumeroDocumento())
					.empresa(empresa)
					.build();

			var savedEmpleado = iEmpleadoRepository.save(empleado);

			Set<Rol> hashRoles = new HashSet<Rol>();
			hashRoles.add(iRolRepository.findById(usuarioRequest.getIdRol()).get());

			var clave = passwordDeAlta(usuarioRequest);
			var user = Usuario.builder()

					.email(usuarioRequest.getEmail())
					.password(clave.encoded())
					.empleado(savedEmpleado)
					.roles(hashRoles).build();

			var savedUser = iUsuarioRepository.save(user);
			savedUser.setPasswordTemporal(clave.rawParaMostrar());
			var jwtToken = jwtService.generateToken(user);
			saveUserToken(savedUser, jwtToken);

			return savedUser;
		}
		log.info("Usuario ya se encuentra regostrado ");
		throw new IllegalArgumentException("Correo ya se encuentra registrado");

	}

	private record ClaveAlta(String encoded, String rawParaMostrar) {
	}

	private ClaveAlta passwordDeAlta(UsuarioRequest usuarioRequest) {
		String password = usuarioRequest.getPassword();
		if (password != null && !password.isBlank()) {
			return new ClaveAlta(passwordEncoder.encode(password), null);
		}
		String temporal = generarPasswordTemporal();
		return new ClaveAlta(passwordEncoder.encode(temporal), temporal);
	}

	private static String generarPasswordTemporal() {
		final String alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
		var random = new SecureRandom();
		var sb = new StringBuilder(10);
		for (int i = 0; i < 10; i++) {
			sb.append(alfabeto.charAt(random.nextInt(alfabeto.length())));
		}
		return sb.toString();
	}

	private static void assertEmpleadoActivo(Empleado empleado) {
		if (Boolean.FALSE.equals(empleado.getActivo())) {
			throw new IllegalArgumentException("Solo se puede asociar un empleado activo");
		}
	}

	@Override
	public void cambiarPassword(CambiarPasswordRequest request) {
		if (request.getPasswordActual() == null || request.getPasswordActual().isBlank()) {
			throw new IllegalArgumentException("La contraseña actual es obligatoria");
		}
		if (request.getNuevaPassword() == null || request.getNuevaPassword().length() < 6) {
			throw new IllegalArgumentException("La nueva contraseña debe tener al menos 6 caracteres");
		}
		if (request.getPasswordActual().equals(request.getNuevaPassword())) {
			throw new IllegalArgumentException("La nueva contraseña no puede ser igual a la actual");
		}

		var authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication == null || authentication.getName() == null) {
			throw new IllegalStateException("Usuario no autenticado");
		}

		var usuario = iUsuarioRepository.findByEmail(authentication.getName())
				.orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));

		if (request.getIdUsuario() != null && !request.getIdUsuario().equals(usuario.getIdUsuario())) {
			throw new IllegalArgumentException("No puede cambiar la contraseña de otro usuario");
		}

		if (!passwordEncoder.matches(request.getPasswordActual(), usuario.getPassword())) {
			throw new IllegalArgumentException("Contraseña actual incorrecta");
		}

		usuario.setPassword(passwordEncoder.encode(request.getNuevaPassword()));
		iUsuarioRepository.save(usuario);
		revokeAllUserTokens(usuario);
		log.info("Contraseña actualizada para usuario id={}", usuario.getIdUsuario());
	}

	// Cada login abre una sesión nueva sin cerrar las anteriores (varios dispositivos, HU004).
	public AuthenticationResponse authenticate(AuthenticationRequest request, HttpServletRequest httpRequest) {
		String email = EmailUtil.normalizar(request.getEmail());
		authenticationManager
				.authenticate(new UsernamePasswordAuthenticationToken(email, request.getPassword()));
		var user = iUsuarioRepository.findByEmail(email).orElseThrow();
		var jwtToken = jwtService.generateToken(user);
		var ahora = LocalDateTime.now();
		iTokenRepository.save(Token.builder().usuario(user).token(jwtToken).tokenType(TokenType.BEARER)
				.expired(false).revoked(false)
				.creadoEn(ahora).ultimaActividad(ahora)
				.expiraEn(ahora.plus(jwtService.getJwtExpiration(), ChronoUnit.MILLIS))
				.ip(ipDe(httpRequest))
				.dispositivo(DispositivoUtil.describir(httpRequest.getHeader(HttpHeaders.USER_AGENT)))
				.build());
		return AuthenticationResponse.builder().accessToken(jwtToken).build();
	}

	// Dato informativo para la lista de sesiones, no se usa para decidir accesos.
	private String ipDe(HttpServletRequest httpRequest) {
		String ip = httpRequest.getHeader("X-Real-IP");
		if (ip == null || ip.isBlank()) {
			ip = httpRequest.getRemoteAddr();
		}
		return ip == null ? null : (ip.length() > 45 ? ip.substring(0, 45) : ip);
	}

	private void saveUserToken(Usuario user, String jwtToken) {
		var token = Token.builder().usuario(user).token(jwtToken).tokenType(TokenType.BEARER).expired(false)
				.revoked(false).build();
		iTokenRepository.save(token);
	}

	private void revokeAllUserTokens(Usuario user) {
		var validUserTokens = iTokenRepository.findAllValidTokenByUser(user.getIdUsuario());
		if (validUserTokens.isEmpty())
			return;
		validUserTokens.forEach(token -> {
			token.setExpired(true);
			token.setRevoked(true);
		});
		iTokenRepository.saveAll(validUserTokens);
	}

	public Optional<Usuario> findByEmail(String email) {

		return iUsuarioRepository.findByEmail(email);
	}

	@Override
	public Page<Usuario> listarPageable(Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		if (idEmpresa != null) {
			return iUsuarioRepository.listarActivosPorEmpresa(idEmpresa, pageable);
		}
		return iUsuarioRepository.listarActivos(pageable);
	}

	@Override
	public Page<Usuario> buscarUsuarios(String search, Pageable pageable) {
		if (currentUserService.mustReturnEmptyLists()) {
			return Page.empty(pageable);
		}
		Integer idEmpresa = currentUserService.getEmpresaRestringidaParaAdmin();
		Page<Usuario> usuarios = (idEmpresa != null)
				? iUsuarioRepository.buscarUsuariosPorEmpresa(search, idEmpresa, pageable)
				: iUsuarioRepository.buscarUsuarios(search, pageable);
		return usuarios;
	}

	@Override
	public Usuario getUsuarioPorId(Integer id) {
		var usuario = iUsuarioRepository.findByIdActivo(id)
				.orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado con ID: " + id));
		if (usuario.getEmpleado() != null && usuario.getEmpleado().getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(usuario.getEmpleado().getEmpresa().getIdEmpresa());
		} else if (!currentUserService.isSuperUser() && currentUserService.mustReturnEmptyLists()) {
			throw new UsernameNotFoundException("Usuario no encontrado con ID: " + id);
		}
		return usuario;
	}

	@Override
	public Usuario modificarUsuario(UsuarioRequest usuarioRequest) {
		var usuario = iUsuarioRepository.findById(usuarioRequest.getIdUsuario())
				.orElseThrow(() -> new UsernameNotFoundException(
						"Usuario no encontrado con email: " + usuarioRequest.getEmail()));
		if (usuario.getEmpleado() != null && usuario.getEmpleado().getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(usuario.getEmpleado().getEmpresa().getIdEmpresa());
		}
		Integer idEmpleadoActual = usuario.getEmpleado() != null ? usuario.getEmpleado().getIdEmpleado() : null;
		if (usuarioRequest.getIdEmpleado() != null && idEmpleadoActual != null
				&& !usuarioRequest.getIdEmpleado().equals(idEmpleadoActual)) {
			throw new IllegalArgumentException("No se puede cambiar el empleado asociado");
		}

		String emailNuevo = EmailUtil.normalizar(usuarioRequest.getEmail());
		if (emailNuevo == null || emailNuevo.isBlank()) {
			throw new IllegalArgumentException("El email es obligatorio");
		}
		iUsuarioRepository.findByEmail(emailNuevo)
				.filter(otro -> !otro.getIdUsuario().equals(usuario.getIdUsuario()))
				.ifPresent(otro -> {
					throw new IllegalArgumentException("Correo ya se encuentra registrado");
				});

		Set<Rol> hashRoles = new HashSet<>();
		hashRoles.add(iRolRepository.findById(usuarioRequest.getIdRol())
				.orElseThrow(() -> new EntityNotFoundException(
						"Rol no encontrado con ID: " + usuarioRequest.getIdRol())));

		usuario.setEmail(emailNuevo);
		usuario.setRoles(hashRoles);
		var userUpdate = iUsuarioRepository.save(usuario);
		log.info("usuario grabado {}", userUpdate.getIdUsuario());
		return userUpdate;
	}

	@Override
	public UsuarioResponse registrar(UsuarioRequest request) {
		var empleado = iEmpleadoRepository.findById(request.getIdEmpleado())
				.orElseThrow(() -> new EntityNotFoundException(
						"Empleado no encontrado con ID: " + request.getIdEmpleado()));
		if (empleado.getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(empleado.getEmpresa().getIdEmpresa());
		} else {
			throw new IllegalArgumentException("El empleado no tiene empresa asociada");
		}
		assertEmpleadoActivo(empleado);
		var rol = iRolRepository.findById(request.getIdRol())
				.orElseThrow(() -> new EntityNotFoundException(
						"Rol no encontrado con ID: " + request.getIdRol()));
		Set<Rol> hashRoles = new HashSet<>();
		hashRoles.add(rol);

		var clave = passwordDeAlta(request);
		var usuario = Usuario.builder()
				.email(request.getEmail())
				.empleado(empleado)
				.password(clave.encoded())
				.roles(hashRoles)
				.build();
		var newUsuario = iUsuarioRepository.save(usuario);
		var response = entityToResponse(newUsuario);
		response.setPasswordTemporal(clave.rawParaMostrar());
		return response;
	}

	@Override
	public UsuarioResponse modificar(UsuarioRequest request) {
		var usuarioModificado = modificarUsuario(request);
		return entityToResponse(usuarioModificado);
	}

	@Override
	public List<UsuarioResponse> listar() {
		return iUsuarioRepository.listarActivos(Pageable.unpaged())
				.stream()
				.map(this::entityToResponse)
				.toList();
	}

	@Override
	public UsuarioResponse listarPorId(Integer id) {
		return entityToResponse(iUsuarioRepository.findByIdActivo(id)
				.orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado con ID: " + id)));
	}

	@Override
	public void eliminar(Integer id) {
		var usuario = iUsuarioRepository.findById(id)
				.orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado con ID: " + id));
		if (usuario.getEmpleado() != null && usuario.getEmpleado().getEmpresa() != null) {
			currentUserService.assertCanAccessEmpresa(usuario.getEmpleado().getEmpresa().getIdEmpresa());
		} else if (!currentUserService.isSuperUser()) {
			throw new UsernameNotFoundException("Usuario no encontrado con ID: " + id);
		}
		assertNoEsUltimoAdministrador(usuario);
		if (usuario.getEmpleado() != null) {
			usuario.getEmpleado().setActivo(Constants.INACTIVO);
			iEmpleadoRepository.save(usuario.getEmpleado());
		}
		revokeAllUserTokens(usuario);
	}

	void assertNoEsUltimoAdministrador(Usuario usuario) {
		if (usuario.getRoles() == null) {
			return;
		}
		boolean esSuper = usuario.getRoles().stream().anyMatch(r -> "SUPER".equalsIgnoreCase(r.getNombre()));
		boolean esAdmin = usuario.getRoles().stream().anyMatch(r -> "ADMIN".equalsIgnoreCase(r.getNombre()));
		if (esSuper && iUsuarioRepository.contarActivosPorRol("SUPER") <= 1) {
			throw new IllegalArgumentException("No se puede desactivar al último SUPER");
		}
		Integer idEmpresa = usuario.getEmpleado() != null && usuario.getEmpleado().getEmpresa() != null
				? usuario.getEmpleado().getEmpresa().getIdEmpresa()
				: null;
		if (esAdmin && idEmpresa != null
				&& iUsuarioRepository.contarActivosPorRolYEmpresa("ADMIN", idEmpresa) <= 1) {
			throw new IllegalArgumentException("No se puede desactivar al último administrador de la empresa");
		}
	}

	private UsuarioResponse entityToResponse(Usuario entity) {
		var response = new UsuarioResponse();
		BeanUtils.copyProperties(entity, response);

		if (entity.getRoles() != null && !entity.getRoles().isEmpty()) {
			response.setIdRol(entity.getRoles().iterator().next().getIdRol());
		}

		return response;
	}

	public UsuarioResponse findUsuarioByEmpleado(Integer id) {
		var usuario = iUsuarioRepository.findUsuarioByEmpleado(id);
		return entityToResponse(usuario);
	}

}
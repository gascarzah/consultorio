package com.gafahtec.consultorio.service.impl;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.gafahtec.consultorio.config.JwtService;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.auth.Empresa;
import com.gafahtec.consultorio.model.auth.Usuario;
import com.gafahtec.consultorio.repository.IEmpleadoRepository;
import com.gafahtec.consultorio.repository.IEmpresaRepository;
import com.gafahtec.consultorio.repository.IRolRepository;
import com.gafahtec.consultorio.repository.ITokenRepository;
import com.gafahtec.consultorio.repository.IUsuarioRepository;
import com.gafahtec.consultorio.security.CurrentUserService;

class UsuarioServiceImplEliminarTest {

	private IUsuarioRepository usuarioRepo;
	private IEmpleadoRepository empleadoRepo;
	private CurrentUserService currentUser;
	private UsuarioServiceImpl service;

	@BeforeEach
	void setUp() {
		usuarioRepo = mock(IUsuarioRepository.class);
		empleadoRepo = mock(IEmpleadoRepository.class);
		currentUser = mock(CurrentUserService.class);
		service = new UsuarioServiceImpl(usuarioRepo, mock(ITokenRepository.class), mock(PasswordEncoder.class),
				mock(JwtService.class), mock(AuthenticationManager.class), mock(IEmpresaRepository.class),
				empleadoRepo, mock(IRolRepository.class), currentUser);
	}

	@Test
	void adminNoDesactivaUsuariosDeOtraEmpresa() {
		var usuario = Usuario.builder().idUsuario(9)
				.empleado(Empleado.builder().idEmpleado(9).activo(true)
						.empresa(Empresa.builder().idEmpresa(1).build()).build())
				.build();
		when(usuarioRepo.findById(9)).thenReturn(Optional.of(usuario));
		doThrow(new IllegalArgumentException("Acceso denegado a datos de otra empresa"))
				.when(currentUser).assertCanAccessEmpresa(1);

		assertThrows(IllegalArgumentException.class, () -> service.eliminar(9));
		verify(empleadoRepo, never()).save(any(Empleado.class));
	}
}

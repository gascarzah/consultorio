package com.gafahtec.consultorio.service;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.gafahtec.consultorio.dto.request.AuthenticationRequest;
import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.dto.request.CambiarPasswordRequest;
import com.gafahtec.consultorio.dto.request.UsuarioRequest;
import com.gafahtec.consultorio.dto.response.UsuarioResponse;
import com.gafahtec.consultorio.model.auth.Usuario;

import jakarta.servlet.http.HttpServletRequest;
public interface IUsuarioService extends ICRUD<UsuarioRequest, UsuarioResponse, Integer> {

	public Usuario register(UsuarioRequest request);

	public Usuario modificarUsuario(UsuarioRequest request);

	public AuthenticationResponse authenticate(AuthenticationRequest request, HttpServletRequest httpRequest);

	void cambiarPassword(CambiarPasswordRequest request);

	Page<Usuario> listarPageable(Pageable pageable);

	Page<Usuario> buscarUsuarios(String search, Pageable pageable);

	Usuario getUsuarioPorId(Integer id);

	public Optional<Usuario> findByEmail(String email);

	public UsuarioResponse findUsuarioByEmpleado(Integer id);
}
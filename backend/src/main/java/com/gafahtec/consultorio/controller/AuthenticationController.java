package com.gafahtec.consultorio.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import com.gafahtec.consultorio.dto.request.AuthenticationRequest;
import com.gafahtec.consultorio.dto.request.OlvidePasswordRequest;
import com.gafahtec.consultorio.dto.request.RestablecerPasswordRequest;
import com.gafahtec.consultorio.dto.response.AuthenticationResponse;
import com.gafahtec.consultorio.service.IPasswordResetService;
import com.gafahtec.consultorio.service.IUsuarioService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Operaciones de autenticación y manejo de tokens JWT")
public class AuthenticationController {

  private final IUsuarioService iUsuarioService;
  private final IPasswordResetService passwordResetService;

  @Operation(summary = "Autenticar usuario", description = "Autentica un usuario y retorna el token JWT.")
  @ApiResponses({
      @ApiResponse(responseCode = "200", description = "Autenticación exitosa"),
      @ApiResponse(responseCode = "400", description = "Credenciales inválidas"),
      @ApiResponse(responseCode = "500", description = "Error interno del servidor")
  })
  @PostMapping("/login")
  public ResponseEntity<AuthenticationResponse> authenticate(
      @RequestBody AuthenticationRequest request,
      HttpServletRequest httpRequest) {
    return ResponseEntity.ok(iUsuarioService.authenticate(request, httpRequest));
  }

  @Operation(summary = "Solicitar enlace para restablecer la contraseña",
      description = "Responde lo mismo exista o no el correo, para no revelar qué cuentas existen.")
  @PostMapping("/forgot-password")
  public ResponseEntity<Map<String, String>> olvidePassword(@RequestBody OlvidePasswordRequest request) {
    passwordResetService.solicitar(request.email());
    return ResponseEntity.ok(Map.of("message",
        "Si el correo está registrado, recibirá un enlace para restablecer su contraseña."));
  }

  @Operation(summary = "Restablecer la contraseña con el enlace del correo",
      description = "El enlace sirve una sola vez; al usarlo se cierran todas las sesiones del usuario.")
  @PostMapping("/reset-password")
  public ResponseEntity<Map<String, String>> restablecerPassword(@RequestBody RestablecerPasswordRequest request) {
    passwordResetService.restablecer(request.token(), request.newPassword());
    return ResponseEntity.ok(Map.of("message", "Contraseña restablecida. Inicie sesión con la nueva."));
  }

}

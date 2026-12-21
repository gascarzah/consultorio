package com.gafahtec.consultorio.controller;

import com.gafahtec.consultorio.dto.request.DiasPorEmpleadoRequest;
import com.gafahtec.consultorio.dto.response.DiasPorEmpleadoResponse;
import com.gafahtec.consultorio.model.auth.Empleado;
import com.gafahtec.consultorio.model.consultorio.DiasPorEmpleado;
import com.gafahtec.consultorio.repository.IEmpleadoRepository;
import com.gafahtec.consultorio.service.IDiasPorEmpleadoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/dias-por-empleado")
@RequiredArgsConstructor
@PreAuthorize("@authz.canAccessMenu('listar-programacion-detalle', 'listar-programacion')")
@Tag(name = "DiasPorEmpleado", description = "Operaciones sobre los días asignados a empleados")
public class DiasPorEmpleadoController {

    private final IDiasPorEmpleadoService diasPorEmpleadoService;
    private final IEmpleadoRepository empleadoRepository;

    @Operation(summary = "Registrar días por empleado", description = "Registra los días asignados a un empleado.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Registro exitoso"),
            @ApiResponse(responseCode = "404", description = "Empleado no encontrado"),
            @ApiResponse(responseCode = "500", description = "Error interno del servidor")
    })
    @PostMapping
    public ResponseEntity<DiasPorEmpleadoResponse> registrarDias(@RequestBody DiasPorEmpleadoRequest request) {
        Empleado empleado = empleadoRepository.findById(request.getIdEmpleado())
                .orElseThrow(() -> new EntityNotFoundException("Empleado no encontrado"));

        DiasPorEmpleado nuevoRegistro = DiasPorEmpleado.builder()
                .empleado(empleado)
                .dias(request.getDias())
                .build();

        return ResponseEntity.ok(diasPorEmpleadoService.guardar(nuevoRegistro));
    }

    @Operation(summary = "Obtener días por empleado", description = "Obtiene los días asignados a un empleado específico.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
            @ApiResponse(responseCode = "404", description = "Empleado no encontrado"),
            @ApiResponse(responseCode = "500", description = "Error interno del servidor")
    })
    @GetMapping("/{idEmpleado}")
    public ResponseEntity<List<DiasPorEmpleadoResponse>> obtenerPorEmpleado(@PathVariable Integer idEmpleado) {
        return ResponseEntity.ok(diasPorEmpleadoService.listarPorEmpleado(idEmpleado));
    }

    @Operation(summary = "Listar días por empresa", description = "Obtiene todos los días asignados a empleados de una empresa.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Consulta exitosa"),
            @ApiResponse(responseCode = "500", description = "Error interno del servidor")
    })
    @GetMapping
    public ResponseEntity<List<DiasPorEmpleadoResponse>> empleadosPorEmpresa(@RequestParam("idEmpresa") Integer idEmpresa) {
        List<DiasPorEmpleadoResponse> lista = diasPorEmpleadoService.empleadosPorEmpresa(idEmpresa);
        return ResponseEntity.ok(lista);
    }
}

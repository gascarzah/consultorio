package com.gafahtec.consultorio.model.auth;

import com.gafahtec.consultorio.model.Auditoria;
import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.*;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Setter
@Getter
@Entity
@Table(name = "tipo_empleado")
@AllArgsConstructor
@NoArgsConstructor
@Builder
@ToString(exclude = { "empleados" })
@EqualsAndHashCode(callSuper = false, exclude = { "empleados" })
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class TipoEmpleado extends Auditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_tipo_empleado")
    private Integer idTipoEmpleado;

    @Column(name = "nombre", nullable = false, length = 100)
    private String nombre;

    @Column(name = "descripcion", length = 255)
    private String descripcion;

    @Column(name = "activo", nullable = false)
    @Builder.Default
    private Boolean activo = true;

    @JsonIgnore
    @Builder.Default
    @OneToMany(mappedBy = "tipoEmpleado", cascade = { CascadeType.ALL }, orphanRemoval = true)
    private Set<Empleado> empleados = new HashSet<>();
}
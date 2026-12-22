package com.gafahtec.consultorio.model.auth;

import com.gafahtec.consultorio.model.Auditoria;
import java.util.HashSet;
import java.util.Set;


import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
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
@Table
@AllArgsConstructor
@NoArgsConstructor
@Builder
@ToString(exclude = "empleados")
@EqualsAndHashCode(callSuper = false, exclude = "empleados")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Empresa extends Auditoria {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idEmpresa;
    
    private String nombre;

    @Column(nullable = false)
    @Builder.Default
    private Boolean activo = true;

    /** Empresa interna (p. ej. gafah / usuario SUPER): no se lista junto a las clínicas. */
    @Column(name = "es_sistema", nullable = false)
    @Builder.Default
    private Boolean esSistema = false;
    
    @JsonIgnore
    @Builder.Default
    @OneToMany(mappedBy = "empresa", cascade = { CascadeType.ALL }, orphanRemoval = true)
    private Set<Empleado> empleados= new HashSet<>();;

}

package com.gafahtec.consultorio.model.consultorio;

import com.gafahtec.consultorio.model.Auditoria;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;

import lombok.*;

@Setter
@Getter
@Entity
@Table
@AllArgsConstructor
@NoArgsConstructor
@Builder
@ToString
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class Cita extends Auditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer idCita;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "historia_clinica", nullable = true, foreignKey = @ForeignKey(name = "FK_cita_cliente"))
    private HistoriaClinica historiaClinica;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_horario", nullable = true, foreignKey = @ForeignKey(name = "FK_cita_horario"))
    private Horario horario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_programacion_detalle", nullable = true, foreignKey = @ForeignKey(name = "FK_cita_programaciondet"))
    private ProgramacionDetalle programacionDetalle;

    private Boolean atendido;

    @Column(length = 8000)
    private String informe;

    /** Motivo y diagnóstico capturados al registrar la consulta (además del informe / dictado). */
    @Column(length = 4000)
    private String motivo;

    @Column(length = 4000)
    private String diagnostico;

    private Integer estado;

    @Column(nullable = false)
    @Builder.Default
    private Boolean activo = true;

    /** Motivo indicado al anular la cita (HU020). */
    @Column(name = "motivo_cancelacion", length = 500)
    private String motivoCancelacion;
}

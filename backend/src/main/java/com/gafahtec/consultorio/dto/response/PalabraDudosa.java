package com.gafahtec.consultorio.dto.response;

/** Palabra transcrita con baja confianza acústica (0 a 1), para que el profesional la revise (HU044). */
public record PalabraDudosa(String palabra, Double probabilidad) {
}

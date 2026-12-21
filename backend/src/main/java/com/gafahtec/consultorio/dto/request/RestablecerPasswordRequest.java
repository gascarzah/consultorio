package com.gafahtec.consultorio.dto.request;

public record RestablecerPasswordRequest(String token, String newPassword) {
}

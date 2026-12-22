package com.gafahtec.consultorio.service.impl;

import java.util.Optional;

import org.springframework.data.domain.AuditorAware;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Usuario que figura como autor de un cambio: el email de quien hace la petición. Si no hay sesión
 * (tarea programada, siembra al arrancar, recuperación de contraseña) queda {@value #SISTEMA}.
 */
public class AuditorAwareService implements AuditorAware<String> {

    public static final String SISTEMA = "system";

    @Override
    public Optional<String> getCurrentAuditor() {
        Authentication autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion == null || !autenticacion.isAuthenticated()
                || autenticacion instanceof AnonymousAuthenticationToken) {
            return Optional.of(SISTEMA);
        }
        String nombre = autenticacion.getName();
        return Optional.of(nombre == null || nombre.isBlank() ? SISTEMA : nombre);
    }
}

package com.gafahtec.consultorio.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

import com.gafahtec.consultorio.service.impl.AuditorAwareService;

/** Activa la auditoría de JPA: sin esto los campos de {@code Auditoria} no se rellenan. */
@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorAware")
public class AuditoriaConfig {

    @Bean
    public AuditorAware<String> auditorAware() {
        return new AuditorAwareService();
    }
}

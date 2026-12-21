package com.gafahtec.consultorio.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.gafahtec.consultorio.model.auth.PasswordResetToken;

@Repository
public interface IPasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Integer> {

	Optional<PasswordResetToken> findByTokenHash(String tokenHash);

	boolean existsByUsuarioIdUsuarioAndUsadoEnIsNullAndCreadoEnAfter(Integer idUsuario, LocalDateTime desde);

	@Modifying
	@Query("""
			update PasswordResetToken p set p.usadoEn = :ahora
			where p.usuario.idUsuario = :idUsuario and p.usadoEn is null
			""")
	int invalidarPendientes(Integer idUsuario, LocalDateTime ahora);
}

package com.gafahtec.consultorio.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import com.gafahtec.consultorio.model.auth.Token;

public interface ITokenRepository extends JpaRepository<Token, Integer> {

  @Query(value = """
      select t from Token t inner join Usuario u\s
      on t.usuario.idUsuario = u.idUsuario\s
      where u.id = :id and (t.expired = false or t.revoked = false)\s
      """)
  List<Token> findAllValidTokenByUser(Integer id);

  Optional<Token> findByToken(String token);

  @Query("""
      select t from Token t
      where t.usuario.idUsuario = :idUsuario
        and t.revoked = false and t.expired = false
        and t.creadoEn is not null and t.expiraEn > :ahora
      order by t.ultimaActividad desc
      """)
  List<Token> findSesionesActivas(Integer idUsuario, LocalDateTime ahora);

  // Actualización puntual: guardar la entidad completa podría pisar un revoked recién puesto.
  @Transactional
  @Modifying
  @Query("update Token t set t.ultimaActividad = :ahora where t.id = :id")
  int actualizarActividad(Integer id, LocalDateTime ahora);
}

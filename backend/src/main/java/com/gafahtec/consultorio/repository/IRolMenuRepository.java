package com.gafahtec.consultorio.repository;

import java.util.Collection;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.gafahtec.consultorio.model.auth.RolMenu;
import com.gafahtec.consultorio.model.auth.RolMenuPK;
import org.springframework.stereotype.Repository;

@Repository
public interface IRolMenuRepository extends IGenericRepository<RolMenu,RolMenuPK>{

	@Query("Select rol from Rol rol, RolMenu rm  "
			+ " left outer join rm.menu menu where rm.rol = rol and rol.idRol = :idRol  " )
	Page<RolMenu> listarPageable(Integer idRol, Pageable pageable);
	
	
	@Query("Select rm from RolMenu rm join rm.rol rol join rm.menu menu  where rol.idRol = :idRol order by menu.nombre  " )
	Set<RolMenu> findByRolMenu(Integer idRol);

	@Query("""
        SELECT rm
        FROM  RolMenu rm 
        WHERE rm.rol.idRol = :idRol
        
        """)
	List<RolMenu> findByRolOrder(Integer idRol);

	@Query("""
			SELECT COUNT(rm) > 0
			FROM RolMenu rm
			JOIN rm.rol r
			JOIN rm.menu m
			WHERE r.idRol IN :roleIds
			  AND m.path IN :paths
			  AND (m.activo IS NULL OR m.activo = true)
			  AND (r.activo IS NULL OR r.activo = true)
			""")
	boolean existsByRoleIdsAndMenuPaths(
			@Param("roleIds") Collection<Integer> roleIds,
			@Param("paths") Collection<String> paths);

}

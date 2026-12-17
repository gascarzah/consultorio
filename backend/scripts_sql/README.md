# Scripts SQL

El backend usa **una** base PostgreSQL. El esquema y los datos iniciales los aplica Flyway (`src/main/resources/db/migration/`).

`monolith/` crea el rol y la base en un servidor nuevo:

1. `01_create_app_role.sql`
2. `02_create_database.sql`
3. `03_post_create_grants.sql`

Detalle y comandos en `monolith/README.md`.

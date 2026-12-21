export const SIN_CATEGORIA = "Sin categoría";

const ordenNumerico = (valor) => (Number.isFinite(valor) ? valor : Number.MAX_SAFE_INTEGER);

/**
 * Agrupa los menús de GET /rolMenus/{idRol} por categoría.
 * Grupos ordenados por orden de categoría (luego nombre); "Sin categoría" va al final.
 * Dentro de cada grupo, por orden de menú y luego nombre.
 */
export function agruparMenusPorCategoria(menus = []) {
  const grupos = new Map();

  for (const menu of menus ?? []) {
    const sinCategoria = menu?.idCategoria == null && !menu?.categoriaNombre;
    const clave = sinCategoria
      ? "sin-categoria"
      : `cat-${menu.idCategoria ?? menu.categoriaNombre}`;
    if (!grupos.has(clave)) {
      grupos.set(clave, {
        clave,
        nombre: sinCategoria ? SIN_CATEGORIA : menu.categoriaNombre || SIN_CATEGORIA,
        orden: sinCategoria ? null : menu.categoriaOrden,
        sinCategoria,
        menus: [],
      });
    }
    grupos.get(clave).menus.push(menu);
  }

  const porNombre = (a, b) =>
    String(a ?? "").localeCompare(String(b ?? ""), "es", { sensitivity: "base" });

  return [...grupos.values()]
    .map((grupo) => ({
      ...grupo,
      menus: [...grupo.menus].sort(
        (a, b) => ordenNumerico(a.orden) - ordenNumerico(b.orden) || porNombre(a.nombre, b.nombre),
      ),
    }))
    .sort(
      (a, b) =>
        Number(a.sinCategoria) - Number(b.sinCategoria) ||
        ordenNumerico(a.orden) - ordenNumerico(b.orden) ||
        porNombre(a.nombre, b.nombre),
    );
}

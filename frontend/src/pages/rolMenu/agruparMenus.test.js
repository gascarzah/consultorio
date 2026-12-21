import { describe, expect, it } from "vitest";
import { agruparMenusPorCategoria, SIN_CATEGORIA } from "./agruparMenus";

describe("agruparMenusPorCategoria", () => {
  it("agrupa por categoría ordenando por orden de categoría y de menú", () => {
    const grupos = agruparMenusPorCategoria([
      {
        idMenu: 1,
        nombre: "Usuarios",
        idCategoria: 2,
        categoriaNombre: "Administración",
        categoriaOrden: 2,
        orden: 5,
      },
      {
        idMenu: 2,
        nombre: "Citas",
        idCategoria: 1,
        categoriaNombre: "Atención",
        categoriaOrden: 1,
        orden: 2,
      },
      {
        idMenu: 3,
        nombre: "Pacientes",
        idCategoria: 1,
        categoriaNombre: "Atención",
        categoriaOrden: 1,
        orden: 1,
      },
      {
        idMenu: 4,
        nombre: "Roles",
        idCategoria: 2,
        categoriaNombre: "Administración",
        categoriaOrden: 2,
        orden: 1,
      },
    ]);

    expect(grupos.map((g) => g.nombre)).toEqual(["Atención", "Administración"]);
    expect(grupos[0].menus.map((m) => m.idMenu)).toEqual([3, 2]);
    expect(grupos[1].menus.map((m) => m.idMenu)).toEqual([4, 1]);
  });

  it("manda los menús sin categoría a un grupo final 'Sin categoría'", () => {
    const grupos = agruparMenusPorCategoria([
      { idMenu: 1, nombre: "Suelto", idCategoria: null, categoriaNombre: null, orden: null },
      {
        idMenu: 2,
        nombre: "Citas",
        idCategoria: 1,
        categoriaNombre: "Atención",
        categoriaOrden: null,
        orden: 1,
      },
    ]);

    expect(grupos.map((g) => g.nombre)).toEqual(["Atención", SIN_CATEGORIA]);
    expect(grupos[1].sinCategoria).toBe(true);
    expect(grupos[1].menus.map((m) => m.idMenu)).toEqual([1]);
  });

  it("menús sin orden van al final de su grupo, por nombre", () => {
    const grupos = agruparMenusPorCategoria([
      { idMenu: 1, nombre: "Zeta", idCategoria: 1, categoriaNombre: "A", orden: null },
      { idMenu: 2, nombre: "Alfa", idCategoria: 1, categoriaNombre: "A", orden: null },
      { idMenu: 3, nombre: "Medio", idCategoria: 1, categoriaNombre: "A", orden: 3 },
    ]);
    expect(grupos[0].menus.map((m) => m.idMenu)).toEqual([3, 2, 1]);
  });

  it("devuelve [] con entrada vacía o nula", () => {
    expect(agruparMenusPorCategoria([])).toEqual([]);
    expect(agruparMenusPorCategoria(null)).toEqual([]);
  });
});

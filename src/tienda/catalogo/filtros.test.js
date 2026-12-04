import { describe, it, expect } from "vitest";
import {
  normalizar, idCategoria, tallasConStock, tieneTalla, estaAgotada,
  coincideCategoria, coincideBusqueda, coincidePrecio, filtrarPrendas, ordenarPrendas, etiquetaCategoria,
  chipsDeCategoria, actualizarQuery, prendasNovedades,
} from "./filtros.js";

const AHORA = new Date("2026-12-04T12:00:00Z").getTime();
const DIA = 24 * 60 * 60 * 1000;
const haceDias = (n) => new Date(AHORA - n * DIA).toISOString();
const FUTURO = "2099-01-01";
const PASADO = "2000-01-01";

const vestido = { id: "v1", nombre: "Vestido Lino Arena", categoria: "Vestido", precioVenta: 120000, fechaIngreso: haceDias(5), stockPorTalla: { XL: 2, "2XL": 0 }, imagen: "v.jpg" };
const blusa = { id: "b1", nombre: "Blusa Seda", categoria: "Blusa", precioVenta: 60000, fechaIngreso: haceDias(40), stockPorTalla: { M: 1, "2XL": 3 }, imagen: "b.jpg" };
const pantalon = { id: "p1", nombre: "Pantalón Palazzo", categoria: "Pantalón", precioVenta: 90000, fechaIngreso: haceDias(60), talla: "3XL", imagenes: ["p.jpg"] };
const falda = { id: "f1", nombre: "Falda Midi", categoria: "Falda", precioVenta: 100001, ofertaActiva: true, precioOferta: 50000, ofertaHasta: FUTURO, fechaIngreso: haceDias(10), stockPorTalla: { L: 1 } };
const TODAS = [vestido, blusa, pantalon, falda];
const ids = (lista) => lista.map((p) => p.id);

describe("normalizar / idCategoria", () => {
  it("quita tildes, mayúsculas y espacios", () => {
    expect(normalizar("  Pantalón ")).toBe("pantalon");
    expect(normalizar(null)).toBe("");
  });

  it("plural y singular dan el mismo id", () => {
    expect(idCategoria("Pantalones")).toBe("pantalon");
    expect(idCategoria("Pantalón")).toBe("pantalon");
    expect(idCategoria("BLUSAS")).toBe("blusa");
    expect(idCategoria("Shorts")).toBe("short");
  });

  it("vacío, 'todo' y 'todas' = sin filtro; especiales quedan igual", () => {
    expect(idCategoria("")).toBe("");
    expect(idCategoria(undefined)).toBe("");
    expect(idCategoria("todas")).toBe("");
    expect(idCategoria("TODO")).toBe("");
    expect(idCategoria("Ofertas")).toBe("ofertas");
    expect(idCategoria("nuevo")).toBe("nuevo");
    expect(idCategoria("otras")).toBe("otras");
  });
});

describe("tallas", () => {
  it("tallasConStock: solo con unidades, en orden XS–4XL y extras al final", () => {
    expect(tallasConStock({ stockPorTalla: { "2XL": 1, M: 2, XL: 0, Unica: 3 } })).toEqual(["M", "2XL", "Unica"]);
  });

  it("tallasConStock: sin stockPorTalla cae al campo talla", () => {
    expect(tallasConStock({ talla: "3XL" })).toEqual(["3XL"]);
    expect(tallasConStock({})).toEqual([]);
  });

  it("tieneTalla usa stockPorTalla y si no existe, el campo talla", () => {
    expect(tieneTalla(vestido, "XL")).toBe(true);
    expect(tieneTalla(vestido, "2XL")).toBe(false);
    expect(tieneTalla(pantalon, "3XL")).toBe(true);
    expect(tieneTalla(pantalon, "XL")).toBe(false);
  });

  it("estaAgotada cuando ninguna talla tiene unidades", () => {
    expect(estaAgotada({ stockPorTalla: { XL: 0 } })).toBe(true);
    expect(estaAgotada(vestido)).toBe(false);
  });
});

describe("coincideCategoria", () => {
  it("sin categoría deja pasar todo", () => {
    expect(coincideCategoria(vestido, "", AHORA)).toBe(true);
    expect(coincideCategoria(vestido, "todas", AHORA)).toBe(true);
  });

  it("compara sin tildes ni plural (chip y enlace viejo ?cat=Blusa)", () => {
    expect(coincideCategoria(pantalon, "pantalon", AHORA)).toBe(true);
    expect(coincideCategoria(blusa, "Blusa", AHORA)).toBe(true);
    expect(coincideCategoria(blusa, "vestido", AHORA)).toBe(false);
  });

  it("ofertas usa la oferta vigente", () => {
    expect(coincideCategoria(falda, "ofertas", AHORA)).toBe(true);
    expect(coincideCategoria({ ...falda, ofertaHasta: PASADO }, "ofertas", AHORA)).toBe(false);
    expect(coincideCategoria(vestido, "ofertas", AHORA)).toBe(false);
  });

  it("nuevo = creada en los últimos 30 días", () => {
    expect(coincideCategoria(vestido, "nuevo", AHORA)).toBe(true);
    expect(coincideCategoria(blusa, "nuevo", AHORA)).toBe(false);
  });

  it("otras = categorías sin chip fijo", () => {
    expect(coincideCategoria(falda, "otras", AHORA)).toBe(true);
    expect(coincideCategoria(vestido, "otras", AHORA)).toBe(false);
  });
});

describe("coincideBusqueda", () => {
  it("vacía deja pasar todo", () => {
    expect(coincideBusqueda(vestido, "")).toBe(true);
    expect(coincideBusqueda(vestido, "   ")).toBe(true);
    expect(coincideBusqueda(vestido, undefined)).toBe(true);
  });

  it("sin tildes, todas las palabras, busca en nombre y categoría", () => {
    expect(coincideBusqueda(pantalon, "pantalon palazzo")).toBe(true);
    expect(coincideBusqueda(pantalon, "pantalon lino")).toBe(false);
    expect(coincideBusqueda({ nombre: "Midi", categoria: "Falda" }, "falda")).toBe(true);
  });

  it("plural encuentra singular", () => {
    expect(coincideBusqueda(vestido, "vestidos")).toBe(true);
  });

  it("cae a descripcion si no hay nombre", () => {
    expect(coincideBusqueda({ descripcion: "Blusa encaje" }, "encaje")).toBe(true);
  });
});

describe("coincidePrecio", () => {
  it("hasta-60 incluye 60.000", () => {
    expect(coincidePrecio({ precioVenta: 60000 }, "hasta-60")).toBe(true);
    expect(coincidePrecio({ precioVenta: 60001 }, "hasta-60")).toBe(false);
  });

  it("60-100 va de 60.001 a 100.000", () => {
    expect(coincidePrecio({ precioVenta: 60000 }, "60-100")).toBe(false);
    expect(coincidePrecio({ precioVenta: 100000 }, "60-100")).toBe(true);
  });

  it("mas-100 desde 100.001", () => {
    expect(coincidePrecio({ precioVenta: 100000 }, "mas-100")).toBe(false);
    expect(coincidePrecio({ precioVenta: 100001 }, "mas-100")).toBe(true);
  });

  it("usa el precio de oferta vigente", () => {
    expect(coincidePrecio(falda, "hasta-60")).toBe(true);
    expect(coincidePrecio(falda, "mas-100")).toBe(false);
  });

  it("rango vacío o desconocido = sin filtro; precio faltante cuenta como 0", () => {
    expect(coincidePrecio(vestido, undefined)).toBe(true);
    expect(coincidePrecio(vestido, "rango-raro")).toBe(true);
    expect(coincidePrecio({}, "hasta-60")).toBe(true);
  });
});

describe("filtrarPrendas", () => {
  it("sin filtros devuelve todo sin mutar", () => {
    const r = filtrarPrendas(TODAS, {}, AHORA);
    expect(ids(r)).toEqual(ids(TODAS));
    expect(r).not.toBe(TODAS);
  });

  it("combina categoría, talla, búsqueda y precio", () => {
    expect(ids(filtrarPrendas(TODAS, { talla: "2XL" }, AHORA))).toEqual(["b1"]);
    expect(ids(filtrarPrendas(TODAS, { cat: "nuevo", talla: "L" }, AHORA))).toEqual(["f1"]);
    expect(ids(filtrarPrendas(TODAS, { q: "seda", precio: "hasta-60" }, AHORA))).toEqual(["b1"]);
    expect(ids(filtrarPrendas(TODAS, { cat: "vestido", precio: "hasta-60" }, AHORA))).toEqual([]);
  });

  it("lista vacía o sin argumentos = []", () => {
    expect(filtrarPrendas([], { cat: "blusa" }, AHORA)).toEqual([]);
    expect(filtrarPrendas()).toEqual([]);
  });
});

describe("ordenarPrendas", () => {
  it("nuevo: más reciente primero; sin fecha al final", () => {
    expect(ids(ordenarPrendas([...TODAS, { id: "x" }], "nuevo"))).toEqual(["v1", "f1", "b1", "p1", "x"]);
  });

  it("menor y mayor usan precio efectivo", () => {
    expect(ids(ordenarPrendas(TODAS, "menor"))).toEqual(["f1", "b1", "p1", "v1"]);
    expect(ids(ordenarPrendas(TODAS, "mayor"))).toEqual(["v1", "p1", "b1", "f1"]);
  });

  it("relevancia sin búsqueda = más reciente; orden desconocido igual", () => {
    expect(ids(ordenarPrendas(TODAS, "relevancia"))).toEqual(["v1", "f1", "b1", "p1"]);
    expect(ids(ordenarPrendas(TODAS, "raro"))).toEqual(["v1", "f1", "b1", "p1"]);
  });

  it("relevancia con búsqueda: nombre que empieza > nombre que contiene > otro campo", () => {
    const a = { id: "a", nombre: "Conjunto Blusa y Falda", fechaIngreso: haceDias(1) };
    const b = { id: "b", nombre: "Blusa Básica", fechaIngreso: haceDias(20) };
    const c = { id: "c", nombre: "Top", descripcion: "x", categoria: "Blusa", fechaIngreso: haceDias(0) };
    expect(ids(ordenarPrendas([c, a, b], "relevancia", "blusa"))).toEqual(["b", "a", "c"]);
  });

  it("no muta la lista original", () => {
    const lista = [...TODAS];
    ordenarPrendas(lista, "menor");
    expect(ids(lista)).toEqual(ids(TODAS));
  });
});

describe("etiquetaCategoria", () => {
  it("chip fijo, todo, otras y categoría libre", () => {
    expect(etiquetaCategoria("Pantalón")).toBe("PANTALONES");
    expect(etiquetaCategoria("")).toBe("TODO");
    expect(etiquetaCategoria("otras")).toBe("OTRAS");
    expect(etiquetaCategoria("Falda")).toBe("FALDA");
    expect(etiquetaCategoria("nuevo")).toBe("NUEVO");
  });
});

describe("chipsDeCategoria", () => {
  const etiquetas = (lista) => lista.map((c) => c.etiqueta);

  it("solo chips con prendas; categorías extra antes de OFERTAS", () => {
    expect(etiquetas(chipsDeCategoria(TODAS, "", AHORA))).toEqual(["TODO", "VESTIDOS", "BLUSAS", "PANTALONES", "FALDA", "OFERTAS", "NUEVO"]);
  });

  it("chip activo se muestra aunque esté vacío", () => {
    const r = chipsDeCategoria(TODAS, "Shorts", AHORA);
    expect(r.find((c) => c.id === "short")).toEqual({ id: "short", etiqueta: "SHORTS" });
  });

  it("activo desconocido se agrega al final", () => {
    const r = chipsDeCategoria(TODAS, "Kimono", AHORA);
    expect(r[r.length - 1]).toEqual({ id: "kimono", etiqueta: "KIMONO" });
  });

  it("sin prendas: solo TODO", () => {
    expect(etiquetas(chipsDeCategoria([], "", AHORA))).toEqual(["TODO"]);
  });
});

describe("actualizarQuery", () => {
  it("aplica cambios y quita vacíos sin mutar", () => {
    const q = { cat: "blusa", talla: "XL" };
    expect(actualizarQuery(q, { talla: "", orden: "menor", vista: null, q: undefined })).toEqual({ cat: "blusa", orden: "menor" });
    expect(q).toEqual({ cat: "blusa", talla: "XL" });
  });
});

describe("prendasNovedades", () => {
  it("últimos 30 días, más nuevas primero", () => {
    expect(prendasNovedades(TODAS, AHORA)).toEqual({ prendas: [vestido, falda], sonRecientes: true });
  });

  it("si no hay nuevas, las N más recientes", () => {
    const r = prendasNovedades([pantalon, blusa], AHORA, 1);
    expect(r).toEqual({ prendas: [blusa], sonRecientes: false });
  });

  it("lista vacía", () => {
    expect(prendasNovedades([], AHORA)).toEqual({ prendas: [], sonRecientes: false });
  });
});

import { describe, it, expect } from "vitest";
import { parseHash, construirHash, migrarUrlAntigua, RUTAS } from "./rutas.js";

const HOME = { nombre: "home", params: {}, query: {} };

describe("parseHash", () => {
  it("home con #/, # y cadena vacía", () => {
    expect(parseHash("#/")).toEqual(HOME);
    expect(parseHash("#")).toEqual(HOME);
    expect(parseHash("")).toEqual(HOME);
  });

  it("valor no string cae a home", () => {
    expect(parseHash(undefined)).toEqual(HOME);
    expect(parseHash(null)).toEqual(HOME);
    expect(parseHash(42)).toEqual(HOME);
  });

  it("rutas de un segmento", () => {
    expect(parseHash("#/novedades").nombre).toBe("novedades");
    expect(parseHash("#/catalogo").nombre).toBe("catalogo");
    expect(parseHash("#/showroom").nombre).toBe("showroom");
    expect(parseHash("#/guia-de-tallas").nombre).toBe("guia_tallas");
    expect(parseHash("#/carrito").nombre).toBe("carrito");
  });

  it("barra final y mayúsculas en el camino se toleran", () => {
    expect(parseHash("#/catalogo/").nombre).toBe("catalogo");
    expect(parseHash("#/Carrito").nombre).toBe("carrito");
  });

  it("catálogo con query; valores vacíos se descartan", () => {
    expect(parseHash("#/catalogo?cat=blusa&talla=2XL&vista=cuerpo")).toEqual({
      nombre: "catalogo", params: {}, query: { cat: "blusa", talla: "2XL", vista: "cuerpo" },
    });
    expect(parseHash("#/catalogo?cat=&talla=&vista=").query).toEqual({});
  });

  it("producto con id, id codificado conserva mayúsculas", () => {
    expect(parseHash("#/p/AbC123")).toEqual({ nombre: "producto", params: { id: "AbC123" }, query: {} });
    expect(parseHash("#/p/a%20b").params.id).toBe("a b");
  });

  it("producto sin id, con segmentos de más o id mal codificado cae a home", () => {
    expect(parseHash("#/p/")).toEqual(HOME);
    expect(parseHash("#/p")).toEqual(HOME);
    expect(parseHash("#/p/a/b")).toEqual(HOME);
    expect(parseHash("#/p/%E0%A4%A")).toEqual(HOME);
  });

  it("showroom con c, p y cat", () => {
    expect(parseHash("#/showroom?c=reloj&p=xyz&cat=vestido").query).toEqual({ c: "reloj", p: "xyz", cat: "vestido" });
  });

  it("desconocido cae a home", () => {
    expect(parseHash("#/no-existe")).toEqual(HOME);
    expect(parseHash("#/catalogo/extra")).toEqual(HOME);
    expect(parseHash("#quienes-somos")).toEqual(HOME);
  });

  it("#/home#ancla devuelve home con ancla", () => {
    expect(parseHash("#/home#quienes-somos")).toEqual({ nombre: "home", params: { ancla: "quienes-somos" }, query: {} });
  });
});

describe("construirHash", () => {
  it("cada ruta sin parámetros", () => {
    expect(construirHash(RUTAS.home)).toBe("#/");
    expect(construirHash(RUTAS.novedades)).toBe("#/novedades");
    expect(construirHash(RUTAS.catalogo)).toBe("#/catalogo");
    expect(construirHash(RUTAS.showroom)).toBe("#/showroom");
    expect(construirHash(RUTAS.guiaTallas)).toBe("#/guia-de-tallas");
    expect(construirHash(RUTAS.carrito)).toBe("#/carrito");
  });

  it("query omite null, undefined y vacío; codifica valores", () => {
    expect(construirHash("catalogo", {}, { cat: "blusa", talla: null, vista: "", q: undefined })).toBe("#/catalogo?cat=blusa");
    expect(construirHash("catalogo", {}, { q: "falda larga" })).toBe("#/catalogo?q=falda+larga");
  });

  it("producto codifica el id; sin id cae a #/", () => {
    expect(construirHash("producto", { id: "a b" })).toBe("#/p/a%20b");
    expect(construirHash("producto")).toBe("#/");
    expect(construirHash("producto", { id: "" })).toBe("#/");
  });

  it("home con ancla", () => {
    expect(construirHash("home", { ancla: "quienes-somos" })).toBe("#/#quienes-somos");
  });

  it("nombre desconocido cae a #/", () => {
    expect(construirHash("perfil")).toBe("#/");
    expect(construirHash(undefined)).toBe("#/");
  });

  it("ida y vuelta con parseHash", () => {
    const casos = [
      ["catalogo", {}, { cat: "blusa", talla: "2XL", vista: "cuerpo" }],
      ["producto", { id: "x/y z" }, {}],
      ["showroom", {}, { c: "pera", p: "id1", cat: "vestido" }],
      ["carrito", {}, {}],
    ];
    casos.forEach(([nombre, params, query]) => {
      expect(parseHash(construirHash(nombre, params, query))).toEqual({ nombre, params, query });
    });
  });
});

describe("migrarUrlAntigua", () => {
  it("/producto/:id pasa a #/p/:id", () => {
    expect(migrarUrlAntigua("/producto/abc", "", "")).toBe("#/p/abc");
    expect(migrarUrlAntigua("/producto/abc/", "", "")).toBe("#/p/abc");
  });

  it("?categoria=x pasa a #/catalogo?cat=x", () => {
    expect(migrarUrlAntigua("/", "?categoria=ofertas", "")).toBe("#/catalogo?cat=ofertas");
  });

  it("si ya hay hash de ruta no migra", () => {
    expect(migrarUrlAntigua("/producto/abc", "", "#/carrito")).toBeNull();
  });

  it("sin nada viejo devuelve null", () => {
    expect(migrarUrlAntigua("/", "", "")).toBeNull();
    expect(migrarUrlAntigua("/", "?tienda", "")).toBeNull();
    expect(migrarUrlAntigua("/admin", "", "")).toBeNull();
  });

  it("id mal codificado no migra", () => {
    expect(migrarUrlAntigua("/producto/%E0%A4%A", "", "")).toBeNull();
  });
});

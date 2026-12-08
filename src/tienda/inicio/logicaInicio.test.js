import { describe, it, expect } from "vitest";
import {
  etiquetaTarjeta, ventasDe, elegirFavoritas, elegirNovedades,
  claveCategoria, categoriasCirculos, pluralCategoria, CATEGORIAS_RESPALDO, sinEmojis, slidesDelSlider, slidesRespaldo, HERO_TALLAS,
  prendaPortadaRespaldo,
} from "./logicaInicio.js";

const HOY = new Date("2026-12-04T12:00:00");
const haceDias = (n) => new Date(HOY.getTime() - n * 24 * 60 * 60 * 1000).toISOString();
const prenda = (id, extra = {}) => ({ id, categoria: "Blusa", imagenes: [`${id}.jpg`], precioVenta: 100000, ...extra });

describe("etiquetaTarjeta", () => {
  const oferta = { ofertaActiva: true, precioOferta: 80000, precioVenta: 100000 };
  it("oferta vigente → -X%", () => {
    expect(etiquetaTarjeta(prenda("a", oferta), HOY)).toEqual({ tipo: "oferta", texto: "-20%" });
  });
  it("la oferta manda sobre Nuevo", () => {
    expect(etiquetaTarjeta(prenda("a", { ...oferta, fechaIngreso: haceDias(2) }), HOY).tipo).toBe("oferta");
  });
  it("oferta vencida y nueva → Nuevo", () => {
    expect(etiquetaTarjeta(prenda("a", { ...oferta, ofertaHasta: "2020-01-01", fechaIngreso: haceDias(2) }), HOY))
      .toEqual({ tipo: "nuevo", texto: "Nuevo" });
  });
  it("oferta con 0 % o precio base 0 → sin etiqueta de oferta", () => {
    expect(etiquetaTarjeta(prenda("a", { ofertaActiva: true, precioOferta: 100000 }), HOY)).toBeNull();
    expect(etiquetaTarjeta(prenda("a", { ofertaActiva: true, precioOferta: 5, precioVenta: 0 }), HOY)).toBeNull();
  });
  it("ni oferta ni nueva → null", () => {
    expect(etiquetaTarjeta(prenda("a", { fechaIngreso: haceDias(90) }), HOY)).toBeNull();
  });
});

describe("ventasDe", () => {
  it("toma el primer campo de ventas numérico positivo", () => {
    expect(ventasDe({ vendidas: 7 })).toBe(7);
    expect(ventasDe({ vendidas: 0, unidadesVendidas: "4" })).toBe(4);
    expect(ventasDe({ ventas: 2 })).toBe(2);
  });
  it("masPedida true sin cifra → 1; sin datos o negativos → 0", () => {
    expect(ventasDe({ masPedida: true })).toBe(1);
    expect(ventasDe({ vendidas: -3 })).toBe(0);
    expect(ventasDe({})).toBe(0);
  });
});

describe("elegirFavoritas", () => {
  it("con ventas: las más vendidas; empate → la más nueva", () => {
    const lista = [
      prenda("a", { vendidas: 3, fechaIngreso: haceDias(50) }),
      prenda("b", { vendidas: 9 }),
      prenda("c", { vendidas: 3, fechaIngreso: haceDias(5) }),
      prenda("d"),
      prenda("e", { vendidas: 1 }),
    ];
    expect(elegirFavoritas(lista, 4).map((p) => p.id)).toEqual(["b", "c", "a", "e"]);
  });
  it("descarta prendas sin foto aunque vendan más", () => {
    const lista = [prenda("a", { vendidas: 1 }), { id: "x", vendidas: 99, imagenes: [] }];
    expect(elegirFavoritas(lista).map((p) => p.id)).toEqual(["a"]);
  });
  it("sin ventas: las más nuevas que no estén en Lo más nuevo", () => {
    const lista = Array.from({ length: 10 }, (_, i) => prenda(`p${i}`, { fechaIngreso: haceDias(i) }));
    const evitar = ["p0", "p1", "p2", "p3", "p4", "p5"];
    expect(elegirFavoritas(lista, 4, evitar).map((p) => p.id)).toEqual(["p6", "p7", "p8", "p9"]);
  });
  it("sin ventas y pocas prendas: repite las más nuevas", () => {
    const lista = Array.from({ length: 5 }, (_, i) => prenda(`p${i}`, { fechaIngreso: haceDias(i) }));
    expect(elegirFavoritas(lista, 4, ["p0", "p1", "p2", "p3", "p4"]).map((p) => p.id)).toEqual(["p0", "p1", "p2", "p3"]);
  });
  it("lista vacía → []", () => {
    expect(elegirFavoritas([])).toEqual([]);
  });
});

describe("elegirNovedades", () => {
  it("las más recientes con foto; sin fecha van al final", () => {
    const lista = [prenda("viejo", { fechaIngreso: haceDias(40) }), prenda("sinFecha"), prenda("nuevo", { fechaIngreso: haceDias(1) }), { id: "sinFoto", fechaIngreso: haceDias(0) }];
    expect(elegirNovedades(lista, 6).map((p) => p.id)).toEqual(["nuevo", "viejo", "sinFecha"]);
  });
  it("respeta la cantidad", () => {
    const lista = Array.from({ length: 9 }, (_, i) => prenda(`p${i}`, { fechaIngreso: haceDias(i) }));
    expect(elegirNovedades(lista, 6)).toHaveLength(6);
  });
});

describe("claveCategoria", () => {
  it("empareja plural, acentos y mayúsculas", () => {
    expect(claveCategoria("Blusas")).toBe(claveCategoria("blusa"));
    expect(claveCategoria("Pantalones")).toBe(claveCategoria("Pantalón"));
    expect(claveCategoria("Camisetas")).toBe("camiseta");
    expect(claveCategoria("Accesorios")).toBe("accesorio");
    expect(claveCategoria(undefined)).toBe("");
  });
});

describe("categoriasCirculos", () => {
  const prendas = [
    prenda("b1", { categoria: "Blusa" }),
    prenda("v1", { categoria: "Vestido", imagenes: [] }),
    prenda("v2", { categoria: "Vestido", imagenes: ["v2.jpg"] }),
    prenda("f1", { categoria: "Falda" }),
  ];

  it("Firestore activas por orden; cat = nombre real en prendas; imagen de la categoría o primera foto", () => {
    const fs = [
      { nombre: "Vestidos", orden: 2 },
      { nombre: "Blusas", orden: 1, imagen: "cat-blusa.png" },
      { nombre: "Oculta", orden: 0, activa: false },
    ];
    expect(categoriasCirculos(fs, prendas)).toEqual([
      { nombre: "Blusas", cat: "Blusa", imagen: "cat-blusa.png" },
      { nombre: "Vestidos", cat: "Vestido", imagen: "v2.jpg" },
    ]);
  });

  it("Firestore sin prendas de esa categoría → cat = nombre de Firestore, sin imagen", () => {
    expect(categoriasCirculos([{ nombre: "Kimonos" }], prendas)).toEqual([{ nombre: "Kimonos", cat: "Kimonos", imagen: "" }]);
  });

  it("sin Firestore: orden de respaldo y luego las demás categorías de las prendas", () => {
    const r = categoriasCirculos([], prendas);
    expect(r.map((c) => c.nombre)).toEqual([...CATEGORIAS_RESPALDO, "Falda"]);
    expect(r[0]).toEqual({ nombre: "Blusas", cat: "Blusa", imagen: "b1.jpg" });
    expect(r[2]).toEqual({ nombre: "Pantalones", cat: "Pantalon", imagen: "" });
  });

  it("sin Firestore ni prendas → solo el respaldo", () => {
    expect(categoriasCirculos([], []).map((c) => c.nombre)).toEqual(CATEGORIAS_RESPALDO);
  });
});

describe("sinEmojis", () => {
  it("quita emojis y espacios sobrantes", () => {
    expect(sinEmojis("🌸 Nueva colección")).toBe("Nueva colección");
    expect(sinEmojis("Hola 💕 Curvy ❤️")).toBe("Hola Curvy");
    expect(sinEmojis(undefined)).toBe("");
  });
});

describe("slidesDelSlider", () => {
  it("sin slides del admin → respaldo con 'Tallas' S - 4XL al catálogo", () => {
    const [primero, ...resto] = slidesDelSlider([], [prenda("a")]);
    expect(primero).toMatchObject({ manuscrita: "Tallas", titular: "S - 4XL", subtitulo: "Siéntete hermosa en tu talla", boton: "Comprar ahora →", enlace: "#/catalogo", imagen: HERO_TALLAS, completa: false });
    expect(resto.map((s) => s.enlace)).toEqual(["#/showroom", "#/novedades"]);
  });

  it("respaldo agrega 'Oferta' solo si hay oferta vigente", () => {
    expect(slidesRespaldo([prenda("a")])).toHaveLength(3);
    const conOferta = slidesRespaldo([prenda("a"), prenda("o", { ofertaActiva: true, precioOferta: 50000 })]);
    expect(conOferta.at(-1)).toMatchObject({ id: "oferta", imagen: "o.jpg", enlace: "#/catalogo?cat=ofertas" });
  });

  it("respaldo sin prendas: 'Tallas' usa la foto fija, el resto queda vacío, no revienta", () => {
    const [tallas, ...resto] = slidesRespaldo([]);
    expect(tallas.imagen).toBe(HERO_TALLAS);
    expect(resto.every((s) => s.imagen === "")).toBe(true);
  });

  it("slides viejos del admin (sin manuscrita): 'Tallas' de la maqueta va primero", () => {
    const r = slidesDelSlider([{ id: "h1", titulo: "A" }, { id: "h2", titulo: "B" }], [prenda("a")]);
    expect(r.map((s) => s.id)).toEqual(["tallas", "h1", "h2"]);
  });

  it("algún slide del admin con manuscrita: solo los del admin", () => {
    const r = slidesDelSlider([{ id: "h1", titulo: "A" }, { id: "h2", manuscrita: "Tallas" }], [prenda("a")]);
    expect(r.map((s) => s.id)).toEqual(["h1", "h2"]);
  });

  it("slide viejo del admin: titulo/textoBton/badge con emoji, imagen móvil y enlace externo", () => {
    const [, s] = slidesDelSlider([{ id: "h1", badge: "🌸 Nueva", titulo: "Tu cuerpo 💕", subtitulo: "Sub", textoBton: "Ver →", accion: "link", accionLink: "https://x.co", imagen: "d.jpg", imagenMobile: "m.jpg", posicion: { x: 1, y: 2 }, posicionMobile: { x: 3, y: 4 } }], []);
    expect(s).toMatchObject({ id: "h1", manuscrita: "", titular: "Tu cuerpo", boton: "Ver →", enlace: "https://x.co", externo: true, imagen: "d.jpg", imagenMovil: "m.jpg", posicionMovil: { x: 3, y: 4 }, completa: true });
  });

  it("slide nuevo del admin: campos de la spec; sin botón ni enlace → 'Comprar ahora →' al catálogo", () => {
    const [s] = slidesDelSlider([{ manuscrita: "Tallas", titular: "S - 4XL", imagen: "d.jpg", accion: "scroll" }], []);
    expect(s).toMatchObject({ id: "slide-0", manuscrita: "Tallas", titular: "S - 4XL", boton: "Comprar ahora →", enlace: "#/catalogo", externo: false, imagenMovil: "d.jpg" });
  });
});

describe("pluralCategoria", () => {
  it("pone en plural los nombres del menú de categorías", () => {
    expect(["Vestido", "Blusa", "Pantalón", "Conjunto", "Short", "Jeans", "Falda", "Body"].map(pluralCategoria))
      .toEqual(["Vestidos", "Blusas", "Pantalones", "Conjuntos", "Shorts", "Jeans", "Faldas", "Bodies"]);
  });
});

describe("prendaPortadaRespaldo", () => {
  it("encuentra el Top Lencero Cacao sin importar mayúsculas y prefiere la que tiene foto en manzana", () => {
    const sinFoto = prenda("a", { nombre: "TOP LENCERO CACAO" });
    const conFoto = prenda("b", { nombre: "Top lencero cacao", formasConFoto: ["manzana"] });
    expect(prendaPortadaRespaldo([prenda("x", { nombre: "Blusa" }), sinFoto, conFoto])?.id).toBe("b");
    expect(prendaPortadaRespaldo([sinFoto])?.id).toBe("a");
  });
  it("null si no está", () => {
    expect(prendaPortadaRespaldo([prenda("x", { nombre: "Top Lencero Negro" })])).toBeNull();
  });
});

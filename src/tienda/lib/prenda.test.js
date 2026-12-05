import { describe, it, expect } from "vitest";
import {
  ORDEN_TALLAS, DIAS_NUEVO, fotoDe, tieneImagen, fechaCreacion, msCreacion, esNueva, tallasDeTarjeta, precioEfectivo, firmaFoto, fotoRecorteDe,
} from "./prenda.js";

const HOY = new Date("2026-12-04T12:00:00Z");
const DIA = 24 * 60 * 60 * 1000;
const haceDias = (n) => new Date(HOY.getTime() - n * DIA).toISOString();

describe("ORDEN_TALLAS", () => {
  it("XS a 4XL", () => {
    expect(ORDEN_TALLAS).toEqual(["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"]);
  });
});

describe("fotoDe / tieneImagen", () => {
  it("primera foto no vacía, luego el campo viejo imagen", () => {
    expect(fotoDe({ imagenes: ["  ", "b.jpg"] })).toBe("b.jpg");
    expect(fotoDe({ imagenes: [], imagen: "v.jpg" })).toBe("v.jpg");
    expect(fotoDe({})).toBe("");
    expect(fotoDe(null)).toBe("");
  });

  it("tieneImagen acepta imagenes o imagen; rechaza vacías o en blanco", () => {
    expect(tieneImagen({ imagenes: ["a.jpg"] })).toBe(true);
    expect(tieneImagen({ imagen: "a.jpg" })).toBe(true);
    expect(tieneImagen({ imagenes: ["  ", "b.jpg"] })).toBe(true);
    expect(tieneImagen({ imagenes: ["  "], imagen: "" })).toBe(false);
    expect(tieneImagen({})).toBe(false);
    expect(tieneImagen(null)).toBe(false);
  });
});

describe("fechaCreacion / msCreacion", () => {
  it("lee Timestamp de Firestore (toDate o toMillis) antes que fechaIngreso", () => {
    const f = new Date("2026-11-01");
    expect(fechaCreacion({ creadoEn: { toDate: () => f } })).toBe(f);
    expect(msCreacion({ creadoEn: { toMillis: () => 42 }, fechaIngreso: haceDias(1) })).toBe(42);
    expect(msCreacion({ creadoEn: { toDate: () => new Date(7) } })).toBe(7);
  });

  it("lee fechaIngreso ISO o creadoEn en texto", () => {
    expect(fechaCreacion({ fechaIngreso: "2026-11-01T00:00:00.000Z" }).toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(msCreacion({ creadoEn: "2026-12-01T00:00:00Z" })).toBe(Date.parse("2026-12-01T00:00:00Z"));
  });

  it("sin fecha o fecha inválida → null / 0", () => {
    expect(fechaCreacion({})).toBeNull();
    expect(fechaCreacion({ fechaIngreso: "no es fecha" })).toBeNull();
    expect(fechaCreacion(undefined)).toBeNull();
    expect(msCreacion({})).toBe(0);
    expect(msCreacion({ fechaIngreso: "no es fecha" })).toBe(0);
  });
});

describe("esNueva", () => {
  it(`menos de ${DIAS_NUEVO} días → true (acepta Date o ms)`, () => {
    expect(esNueva({ fechaIngreso: haceDias(0) }, HOY)).toBe(true);
    expect(esNueva({ fechaIngreso: haceDias(29) }, HOY)).toBe(true);
    expect(esNueva({ fechaIngreso: haceDias(29) }, HOY.getTime())).toBe(true);
  });

  it("30 días o más → false", () => {
    expect(esNueva({ fechaIngreso: haceDias(30) }, HOY)).toBe(false);
    expect(esNueva({ fechaIngreso: haceDias(31) }, HOY.getTime())).toBe(false);
    expect(esNueva({ fechaIngreso: haceDias(200) }, HOY)).toBe(false);
  });

  it("sin fecha o fecha futura → false", () => {
    expect(esNueva({}, HOY)).toBe(false);
    expect(esNueva({ fechaIngreso: haceDias(-3) }, HOY)).toBe(false);
  });
});

describe("tallasDeTarjeta", () => {
  it("S a 4XL siempre, agotadas marcadas sin esconderlas", () => {
    const r = tallasDeTarjeta({ stockPorTalla: { M: 2, XL: 0, "3XL": 1 } });
    expect(r.map((t) => t.talla)).toEqual(["S", "M", "L", "XL", "2XL", "3XL", "4XL"]);
    expect(r.filter((t) => !t.agotada).map((t) => t.talla)).toEqual(["M", "3XL"]);
  });

  it("XS en su lugar y tallas raras al final solo si vienen en el stock", () => {
    const r = tallasDeTarjeta({ stockPorTalla: { XS: 1, Única: 3, L: "0" } });
    expect(r[0]).toEqual({ talla: "XS", agotada: false });
    expect(r.at(-1)).toEqual({ talla: "Única", agotada: false });
    expect(r.find((t) => t.talla === "L")).toEqual({ talla: "L", agotada: true });
    expect(r).toHaveLength(9);
  });

  it("prenda vieja sin stockPorTalla → su talla disponible", () => {
    expect(tallasDeTarjeta({ talla: "2XL" })).toEqual([{ talla: "2XL", agotada: false }]);
  });

  it("sin datos → []", () => {
    expect(tallasDeTarjeta({})).toEqual([]);
    expect(tallasDeTarjeta(null)).toEqual([]);
  });
});

describe("precioEfectivo", () => {
  it("oferta vigente manda; si no, precio normal; sin precio → 0", () => {
    expect(precioEfectivo({ precioVenta: 100000, ofertaActiva: true, precioOferta: 70000, ofertaHasta: "2099-01-01" })).toBe(70000);
    expect(precioEfectivo({ precioVenta: 100000, ofertaActiva: true, precioOferta: 70000, ofertaHasta: "2000-01-01" })).toBe(100000);
    expect(precioEfectivo({})).toBe(0);
  });
});

describe("fotoRecorteDe", () => {
  const foto = "data:image/webp;base64,AAAABBBBCCCC";
  const base = { imagenes: [foto], fotoRecorte: "data:image/webp;base64,RECORTE" };

  it("usa el recorte si salió de la foto principal actual", () => {
    expect(fotoRecorteDe({ ...base, fotoRecorteFuente: firmaFoto(foto) })).toBe(base.fotoRecorte);
  });

  it("ignora el recorte si la foto principal cambió", () => {
    expect(fotoRecorteDe({ ...base, imagenes: ["data:image/webp;base64,OTRA"], fotoRecorteFuente: firmaFoto(foto) })).toBe("");
  });

  it("sin recorte o sin firma devuelve vacío", () => {
    expect(fotoRecorteDe({ imagenes: [foto] })).toBe("");
    expect(fotoRecorteDe(base)).toBe("");
  });
});

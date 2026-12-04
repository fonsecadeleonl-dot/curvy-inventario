import { describe, it, expect } from "vitest";
import { cargarFavoritas, guardarFavoritas, alternarFavorita, prendasFavoritas, CLAVE_FAVORITAS } from "./favoritas.js";

// localStorage falso en memoria; sin navegador.
const storageMemoria = (inicial = {}) => {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
  };
};

describe("alternarFavorita", () => {
  it("agrega si no está, sin mutar", () => {
    const lista = ["a"];
    expect(alternarFavorita(lista, "b")).toEqual(["a", "b"]);
    expect(lista).toEqual(["a"]);
  });
  it("quita si ya está", () => {
    expect(alternarFavorita(["a", "b"], "a")).toEqual(["b"]);
  });
  it("sin id → misma lista", () => {
    const lista = ["a"];
    expect(alternarFavorita(lista, "")).toBe(lista);
    expect(alternarFavorita(lista, undefined)).toBe(lista);
  });
});

describe("cargarFavoritas", () => {
  it("lee la lista guardada sin repetidos ni basura", () => {
    const s = storageMemoria({ [CLAVE_FAVORITAS]: JSON.stringify(["a", "a", 3, null, "", "b"]) });
    expect(cargarFavoritas(s)).toEqual(["a", "b"]);
  });
  it("nada guardado, JSON corrupto o no-lista → []", () => {
    expect(cargarFavoritas(storageMemoria())).toEqual([]);
    expect(cargarFavoritas(storageMemoria({ [CLAVE_FAVORITAS]: "{roto" }))).toEqual([]);
    expect(cargarFavoritas(storageMemoria({ [CLAVE_FAVORITAS]: JSON.stringify({ a: 1 }) }))).toEqual([]);
  });
  it("storage que lanza o no existe → []", () => {
    expect(cargarFavoritas({ getItem: () => { throw new Error("modo privado"); } })).toEqual([]);
    expect(cargarFavoritas(null)).toEqual([]);
  });
});

describe("guardarFavoritas", () => {
  it("guarda en curvy_favoritas", () => {
    const s = storageMemoria();
    expect(guardarFavoritas(["a"], s)).toBe(true);
    expect(s.datos[CLAVE_FAVORITAS]).toBe('["a"]');
  });
  it("cuota llena o sin storage → false", () => {
    expect(guardarFavoritas(["a"], { setItem: () => { throw new Error("QuotaExceeded"); } })).toBe(false);
    expect(guardarFavoritas(["a"], null)).toBe(false);
  });
});

describe("prendasFavoritas", () => {
  const prendas = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("solo las guardadas, en el orden del catálogo", () => {
    expect(prendasFavoritas(prendas, ["c", "a"]).map((p) => p.id)).toEqual(["a", "c"]);
  });

  it("ids que ya no existen se ignoran; sin favoritas → []", () => {
    expect(prendasFavoritas(prendas, ["zz"])).toEqual([]);
    expect(prendasFavoritas(prendas, [])).toEqual([]);
    expect(prendasFavoritas(undefined, ["a"])).toEqual([]);
  });
});

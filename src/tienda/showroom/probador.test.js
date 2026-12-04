import { describe, it, expect } from "vitest";
import {
  CLAVE_CUERPO, FORMAS, formasConFotoDe, guardarForma, leerFormaGuardada, limpiarIdealPara, tieneFotoForma, tieneProbador,
} from "../../probador.js";

// localStorage falso en memoria; sin navegador.
const storageMemoria = (inicial = {}) => {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
    removeItem: (k) => { delete datos[k]; },
  };
};
const storageRoto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("lleno"); }, removeItem: () => { throw new Error("x"); } };

describe("FORMAS", () => {
  it("conserva los ids ya guardados en Firestore y agrega los 2 nuevos", () => {
    expect(FORMAS.map((f) => f.id)).toEqual(["pera", "reloj", "manzana", "rectangulo", "triangulo_invertido"]);
  });
});

describe("tieneProbador / formasConFotoDe", () => {
  it("una sola foto ya cuenta como probador", () => {
    expect(tieneProbador({ formasConFoto: ["manzana"] })).toBe(true);
    expect(tieneProbador({ formasConFoto: ["rectangulo"] })).toBe(true);
  });
  it("sin fotos, lista vacía, ids desconocidos o sin prenda → false", () => {
    expect(tieneProbador({})).toBe(false);
    expect(tieneProbador({ formasConFoto: [] })).toBe(false);
    expect(tieneProbador({ formasConFoto: ["ovalo"] })).toBe(false);
    expect(tieneProbador({ formasConFoto: "pera" })).toBe(false);
    expect(tieneProbador(null)).toBe(false);
  });
  it("formasConFotoDe devuelve en el orden de FORMAS y sin ids raros", () => {
    expect(formasConFotoDe({ formasConFoto: ["triangulo_invertido", "x", "pera"] })).toEqual(["pera", "triangulo_invertido"]);
  });
  it("tieneFotoForma", () => {
    expect(tieneFotoForma({ formasConFoto: ["reloj"] }, "reloj")).toBe(true);
    expect(tieneFotoForma({ formasConFoto: ["reloj"] }, "pera")).toBe(false);
  });
});

describe("limpiarIdealPara", () => {
  it("acepta los 5 cuerpos y descarta lo demás", () => {
    expect(limpiarIdealPara(["triangulo_invertido", "reloj_arena", "rectangulo", "pera"])).toEqual(["pera", "rectangulo", "triangulo_invertido"]);
  });
});

describe("cuerpo guardado", () => {
  it("lee la clave nueva curvy_cuerpo", () => {
    expect(leerFormaGuardada(storageMemoria({ [CLAVE_CUERPO]: "manzana" }))).toBe("manzana");
  });
  it("migra la clave vieja curvy_forma a la nueva y la borra", () => {
    const s = storageMemoria({ curvy_forma: "reloj" });
    expect(leerFormaGuardada(s)).toBe("reloj");
    expect(s.datos).toEqual({ [CLAVE_CUERPO]: "reloj" });
  });
  it("la nueva manda sobre la vieja", () => {
    expect(leerFormaGuardada(storageMemoria({ [CLAVE_CUERPO]: "pera", curvy_forma: "reloj" }))).toBe("pera");
  });
  it("valor desconocido, vacío, sin storage o storage roto → null", () => {
    expect(leerFormaGuardada(storageMemoria({ [CLAVE_CUERPO]: "ovalo" }))).toBeNull();
    expect(leerFormaGuardada(storageMemoria())).toBeNull();
    expect(leerFormaGuardada(null)).toBeNull();
    expect(leerFormaGuardada(storageRoto)).toBeNull();
  });
  it("guardarForma guarda el id normalizado; null lo borra; storage roto no explota", () => {
    const s = storageMemoria();
    guardarForma("reloj_arena", s);
    expect(s.datos[CLAVE_CUERPO]).toBe("reloj");
    guardarForma(null, s);
    expect(s.datos[CLAVE_CUERPO]).toBeUndefined();
    expect(() => guardarForma("pera", storageRoto)).not.toThrow();
  });
});

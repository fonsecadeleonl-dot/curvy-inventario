import { describe, it, expect } from "vitest";
import { moverElemento } from "./utils.jsx";

describe("moverElemento", () => {
  const fotos = ["a", "b", "c", "d"];
  it("hace principal una foto moviéndola al inicio", () => {
    expect(moverElemento(fotos, 2, 0)).toEqual(["c", "a", "b", "d"]);
  });
  it("mueve una foto un lugar a la derecha", () => {
    expect(moverElemento(fotos, 0, 1)).toEqual(["b", "a", "c", "d"]);
  });
  it("no muta el arreglo original", () => {
    moverElemento(fotos, 0, 3);
    expect(fotos).toEqual(["a", "b", "c", "d"]);
  });
  it("ignora posiciones fuera de rango", () => {
    expect(moverElemento(fotos, 0, 4)).toBe(fotos);
    expect(moverElemento(fotos, -1, 0)).toBe(fotos);
  });
});

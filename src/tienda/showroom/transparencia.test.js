import { describe, it, expect } from "vitest";
import { bordeTransparente } from "./transparencia.js";

const imagen = (ancho, alto, alfa) => {
  const d = new Uint8ClampedArray(ancho * alto * 4);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) d[(y * ancho + x) * 4 + 3] = alfa(x, y);
  return d;
};

describe("bordeTransparente", () => {
  it("foto opaca (todo alfa 255): false", () => {
    expect(bordeTransparente(imagen(8, 8, () => 255), 8, 8)).toBe(false);
  });
  it("figura recortada (borde transparente, centro opaco): true", () => {
    const d = imagen(8, 8, (x, y) => (x === 0 || y === 0 || x === 7 || y === 7 ? 0 : 255));
    expect(bordeTransparente(d, 8, 8)).toBe(true);
  });
  it("transparencia solo en una esquina inferior: true", () => {
    expect(bordeTransparente(imagen(8, 8, (x, y) => (x === 7 && y === 7 ? 10 : 255)), 8, 8)).toBe(true);
  });
  it("transparencia solo en el centro (no en el borde): false", () => {
    expect(bordeTransparente(imagen(8, 8, (x, y) => (x === 4 && y === 4 ? 0 : 255)), 8, 8)).toBe(false);
  });
  it("datos vacíos o tamaño inválido: false", () => {
    expect(bordeTransparente(null, 8, 8)).toBe(false);
    expect(bordeTransparente(new Uint8ClampedArray(0), 0, 0)).toBe(false);
  });
});

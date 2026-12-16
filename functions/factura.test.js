import { describe, it, expect, vi } from "vitest";
import { extraerJSONArray, validarEntrada, extraerProductos, GROQ_URL } from "./factura.js";

function respuesta(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe("extraerJSONArray", () => {
  it("saca el array aunque venga con texto alrededor", () => {
    expect(extraerJSONArray('Claro: [{"a":"x]y"}] listo')).toBe('[{"a":"x]y"}]');
  });
  it("devuelve null si no hay array", () => {
    expect(extraerJSONArray("nada")).toBeNull();
  });
});

describe("validarEntrada", () => {
  it("acepta una imagen válida", () => {
    expect(validarEntrada({ base64: "aGVsbG8=", mediaType: "image/jpeg" })).toBeNull();
  });
  it("rechaza lo que falta, lo inválido y lo enorme", () => {
    expect(validarEntrada({})).toMatch(/Falta/);
    expect(validarEntrada({ base64: "no es base64!" })).toMatch(/base64/);
    expect(validarEntrada({ base64: "aGVsbG8=", mediaType: "text/html" })).toMatch(/no permitido/);
    expect(validarEntrada({ base64: "A".repeat(4 * 1024 * 1024 + 1) })).toMatch(/grande/);
  });
});

describe("extraerProductos", () => {
  const productos = [{ sku: "ABC", descripcion: "Blusa", tallas: [{ talla: "XL", cantidad: 2 }], costoUnitario: 38000 }];

  it("manda la clave solo en el servidor y devuelve los productos", async () => {
    const fetchFn = vi.fn(async () => respuesta(200, { choices: [{ message: { content: JSON.stringify(productos) } }] }));
    const r = await extraerProductos({ base64: "aGVsbG8=", mediaType: "image/png", apiKey: "clave-secreta", fetchFn });
    expect(r).toEqual(productos);
    const [url, opts] = fetchFn.mock.calls[0];
    expect(url).toBe(GROQ_URL);
    expect(opts.headers.authorization).toBe("Bearer clave-secreta");
    expect(JSON.parse(opts.body).messages[0].content[0].image_url.url).toBe("data:image/png;base64,aGVsbG8=");
  });

  it("reintenta cuando Groq responde 429", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(respuesta(429, { error: { message: "Rate limit. Please try again in 1.5s" } }))
      .mockResolvedValueOnce(respuesta(200, { choices: [{ message: { content: "[]" } }] }));
    const esperarFn = vi.fn(async () => {});
    const r = await extraerProductos({ base64: "aGVsbG8=", apiKey: "k", fetchFn, esperarFn });
    expect(r).toEqual([]);
    expect(esperarFn).toHaveBeenCalledWith(2000);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("propaga el error de Groq", async () => {
    const fetchFn = vi.fn(async () => respuesta(401, { error: { message: "Invalid API Key" } }));
    await expect(extraerProductos({ base64: "aGVsbG8=", apiKey: "k", fetchFn })).rejects.toThrow("Invalid API Key");
  });

  it("falla si la IA no devuelve JSON", async () => {
    const fetchFn = vi.fn(async () => respuesta(200, { choices: [{ message: { content: "no pude" } }] }));
    await expect(extraerProductos({ base64: "aGVsbG8=", apiKey: "k", fetchFn })).rejects.toThrow("JSON");
  });
});

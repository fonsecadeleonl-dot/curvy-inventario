import { describe, it, expect } from "vitest";
import {
  agregar, quitar, cambiarCantidad, total, cantidadTotal, mensajeWhatsApp,
  cargarCarrito, guardarCarrito, itemDesdePrenda, CLAVE_CARRITO,
  tallasDePrenda, stockDeTalla, cantidadEnCarrito, disponibleParaAgregar, limitarCantidad, sincronizarCarrito,
} from "./carrito.js";

const blusa = { id: "b1", nombre: "Blusa Lino", precio: 80000, talla: "2XL", cantidad: 1, foto: "b.jpg" };
const falda = { id: "f1", nombre: "Falda Midi", precio: 95000, talla: "XL", cantidad: 2, foto: "f.jpg" };

// localStorage falso en memoria; sin navegador.
const storageMemoria = (inicial = {}) => {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
  };
};

describe("agregar", () => {
  it("agrega a carrito vacío sin mutar el original", () => {
    const vacio = [];
    const r = agregar(vacio, blusa);
    expect(r).toEqual([blusa]);
    expect(vacio).toEqual([]);
  });

  it("misma prenda y misma talla suma cantidad", () => {
    const r = agregar(agregar([], blusa), { ...blusa, cantidad: 2 });
    expect(r).toHaveLength(1);
    expect(r[0].cantidad).toBe(3);
  });

  it("misma prenda en otra talla es otra línea", () => {
    const r = agregar(agregar([], blusa), { ...blusa, talla: "3XL" });
    expect(r).toHaveLength(2);
  });

  it("sin cantidad asume 1; cantidad decimal se trunca", () => {
    expect(agregar([], { ...blusa, cantidad: undefined })[0].cantidad).toBe(1);
    expect(agregar([], { ...blusa, cantidad: 2.7 })[0].cantidad).toBe(2);
  });

  it("sin id, sin talla, cantidad 0, negativa o no numérica no cambia nada", () => {
    const base = [falda];
    expect(agregar(base, { ...blusa, id: "" })).toBe(base);
    expect(agregar(base, { ...blusa, talla: "" })).toBe(base);
    expect(agregar(base, { ...blusa, cantidad: 0 })).toBe(base);
    expect(agregar(base, { ...blusa, cantidad: -3 })).toBe(base);
    expect(agregar(base, { ...blusa, cantidad: "abc" })).toBe(base);
    expect(agregar(base, null)).toBe(base);
  });

  it("precio no numérico queda en 0", () => {
    expect(agregar([], { ...blusa, precio: "nada" })[0].precio).toBe(0);
  });

  it("conserva cuerpo cuando viene", () => {
    expect(agregar([], { ...blusa, cuerpo: "reloj" })[0].cuerpo).toBe("reloj");
  });
});

describe("quitar", () => {
  it("quita solo la línea de id + talla", () => {
    const c = [blusa, { ...blusa, talla: "3XL" }, falda];
    expect(quitar(c, "b1", "2XL")).toEqual([{ ...blusa, talla: "3XL" }, falda]);
  });

  it("línea inexistente deja igual", () => {
    expect(quitar([blusa], "zz", "XL")).toEqual([blusa]);
  });
});

describe("cambiarCantidad", () => {
  it("fija la cantidad", () => {
    expect(cambiarCantidad([blusa, falda], "f1", "XL", 5)[1].cantidad).toBe(5);
  });

  it("cero o negativa quita la línea", () => {
    expect(cambiarCantidad([blusa, falda], "f1", "XL", 0)).toEqual([blusa]);
    expect(cambiarCantidad([blusa, falda], "f1", "XL", -1)).toEqual([blusa]);
  });

  it("no numérica deja igual", () => {
    const c = [blusa];
    expect(cambiarCantidad(c, "b1", "2XL", "x")).toBe(c);
    expect(cambiarCantidad(c, "b1", "2XL", undefined)).toBe(c);
  });
});

describe("total y cantidadTotal", () => {
  it("vacío es cero", () => {
    expect(total([])).toBe(0);
    expect(cantidadTotal([])).toBe(0);
  });

  it("suma precio por cantidad", () => {
    expect(total([blusa, falda])).toBe(80000 + 190000);
    expect(cantidadTotal([blusa, falda])).toBe(3);
  });

  it("datos corruptos cuentan como cero", () => {
    expect(total([{ ...blusa, precio: undefined }, falda])).toBe(190000);
    expect(cantidadTotal([{ ...blusa, cantidad: "x" }, falda])).toBe(2);
  });
});

describe("mensajeWhatsApp", () => {
  const formatear = (n) => `$${n}`;

  it("vacío devuelve cadena vacía", () => {
    expect(mensajeWhatsApp([], formatear)).toBe("");
  });

  it("incluye cada prenda con talla, cantidad, subtotal y total", () => {
    const m = mensajeWhatsApp([blusa, falda], formatear);
    expect(m).toContain("*Blusa Lino*\n- Talla: 2XL | x1 | $80000");
    expect(m).toContain("*Falda Midi*\n- Talla: XL | x2 | $190000");
    expect(m).toContain("*TOTAL: $270000*");
  });

  it("agrega el cuerpo solo si existe", () => {
    expect(mensajeWhatsApp([{ ...blusa, cuerpo: "reloj de arena" }], formatear)).toContain("| Cuerpo: reloj de arena");
    expect(mensajeWhatsApp([blusa], formatear)).not.toContain("Cuerpo");
  });

  it("pedido completo: misma prenda en dos tallas sale en dos líneas", () => {
    const m = mensajeWhatsApp([blusa, { ...blusa, talla: "3XL", cantidad: 2 }], formatear);
    expect(m).toContain("- Talla: 2XL | x1 | $80000");
    expect(m).toContain("- Talla: 3XL | x2 | $160000");
    expect(m).toContain("*TOTAL: $240000*");
    expect(m.startsWith("¡Hola *Curvy Vup*!")).toBe(true);
  });

  it("usa formato de pesos por defecto", () => {
    expect(mensajeWhatsApp([blusa])).toMatch(/TOTAL: \$\s?80\.000/);
  });
});

describe("itemDesdePrenda", () => {
  it("toma nombre, precio efectivo y primera foto", () => {
    const prenda = { id: "p1", nombre: "Vestido", precioVenta: 100000, imagenes: ["1.jpg", "2.jpg"] };
    expect(itemDesdePrenda(prenda, "XL")).toEqual({ id: "p1", nombre: "Vestido", precio: 100000, talla: "XL", cantidad: 1, foto: "1.jpg" });
  });

  it("usa precio de oferta vigente, cae a imagen y descripcion viejas, agrega cuerpo", () => {
    const prenda = { id: "p2", descripcion: "Viejo", precioVenta: 100000, ofertaActiva: true, precioOferta: 70000, imagen: "v.jpg" };
    expect(itemDesdePrenda(prenda, "2XL", 2, "pera")).toEqual({ id: "p2", nombre: "Viejo", precio: 70000, talla: "2XL", cantidad: 2, foto: "v.jpg", cuerpo: "pera" });
  });

  it("sin fotos deja foto vacía", () => {
    expect(itemDesdePrenda({ id: "p3", precioVenta: 1 }, "S").foto).toBe("");
  });
});

describe("cargarCarrito", () => {
  it("sin datos guardados devuelve []", () => {
    expect(cargarCarrito(storageMemoria())).toEqual([]);
  });

  it("lee lo guardado", () => {
    const s = storageMemoria({ [CLAVE_CARRITO]: JSON.stringify([blusa]) });
    expect(cargarCarrito(s)).toEqual([blusa]);
  });

  it("JSON corrupto devuelve []", () => {
    expect(cargarCarrito(storageMemoria({ [CLAVE_CARRITO]: "{no es json" }))).toEqual([]);
  });

  it("JSON que no es lista devuelve []", () => {
    expect(cargarCarrito(storageMemoria({ [CLAVE_CARRITO]: '{"id":"b1"}' }))).toEqual([]);
  });

  it("descarta ítems inválidos y conserva los buenos", () => {
    const s = storageMemoria({ [CLAVE_CARRITO]: JSON.stringify([blusa, null, { id: "x" }, { ...falda, cantidad: 0 }]) });
    expect(cargarCarrito(s)).toEqual([blusa]);
  });

  it("getItem que lanza (modo privado) devuelve []", () => {
    const s = { getItem: () => { throw new Error("SecurityError"); } };
    expect(cargarCarrito(s)).toEqual([]);
  });

  it("sin storage devuelve []", () => {
    expect(cargarCarrito(null)).toEqual([]);
  });
});

describe("guardarCarrito", () => {
  it("guarda JSON en la clave curvy_carrito", () => {
    const s = storageMemoria();
    expect(guardarCarrito([blusa], s)).toBe(true);
    expect(JSON.parse(s.datos.curvy_carrito)).toEqual([blusa]);
  });

  it("cuota llena devuelve false sin lanzar", () => {
    const s = { setItem: () => { throw new Error("QuotaExceededError"); } };
    expect(guardarCarrito([blusa], s)).toBe(false);
  });

  it("sin storage devuelve false", () => {
    expect(guardarCarrito([blusa], null)).toBe(false);
  });
});

describe("tallasDePrenda", () => {
  it("ordena por ORDEN_TALLAS, deja las raras al final e incluye agotadas", () => {
    const prenda = { stockPorTalla: { "4XL": 1, Única: 2, XL: 0, M: 3 } };
    expect(tallasDePrenda(prenda)).toEqual([
      { talla: "M", stock: 3 }, { talla: "XL", stock: 0 }, { talla: "4XL", stock: 1 }, { talla: "Única", stock: 2 },
    ]);
  });

  it("unidades no numéricas, negativas o decimales se normalizan", () => {
    expect(tallasDePrenda({ stockPorTalla: { S: "2", M: -1, L: "x", XL: 2.9 } })).toEqual([
      { talla: "S", stock: 2 }, { talla: "M", stock: 0 }, { talla: "L", stock: 0 }, { talla: "XL", stock: 2 },
    ]);
  });

  it("prenda vieja sin stockPorTalla usa talla y stock total", () => {
    expect(tallasDePrenda({ talla: "2XL", stock: 4 })).toEqual([{ talla: "2XL", stock: 4 }]);
    expect(tallasDePrenda({ talla: "2XL" })).toEqual([{ talla: "2XL", stock: 0 }]);
  });

  it("sin datos devuelve []", () => {
    expect(tallasDePrenda(null)).toEqual([]);
    expect(tallasDePrenda({})).toEqual([]);
    expect(tallasDePrenda({ stockPorTalla: {} })).toEqual([]);
  });
});

describe("stockDeTalla", () => {
  const prenda = { id: "b1", stockPorTalla: { XL: 3, "2XL": 0 } };

  it("devuelve las unidades de la talla", () => {
    expect(stockDeTalla(prenda, "XL")).toBe(3);
  });

  it("agotada o inexistente es 0", () => {
    expect(stockDeTalla(prenda, "2XL")).toBe(0);
    expect(stockDeTalla(prenda, "S")).toBe(0);
    expect(stockDeTalla(null, "XL")).toBe(0);
  });
});

describe("cantidadEnCarrito y disponibleParaAgregar", () => {
  const prenda = { id: "b1", stockPorTalla: { "2XL": 3, "3XL": 1 } };

  it("cuenta solo la línea de id + talla", () => {
    expect(cantidadEnCarrito([blusa, falda], "b1", "2XL")).toBe(1);
    expect(cantidadEnCarrito([blusa, falda], "b1", "3XL")).toBe(0);
    expect(cantidadEnCarrito([], "b1", "2XL")).toBe(0);
  });

  it("descuenta lo que ya está en el carrito", () => {
    expect(disponibleParaAgregar([blusa], prenda, "2XL")).toBe(2);
    expect(disponibleParaAgregar([], prenda, "2XL")).toBe(3);
  });

  it("nunca negativo (stock bajó después de agregar)", () => {
    expect(disponibleParaAgregar([{ ...blusa, talla: "3XL", cantidad: 4 }], prenda, "3XL")).toBe(0);
  });

  it("talla sin stock es 0", () => {
    expect(disponibleParaAgregar([], prenda, "S")).toBe(0);
  });
});

describe("limitarCantidad", () => {
  it("deja la cantidad dentro de 1..máximo", () => {
    expect(limitarCantidad(2, 5)).toBe(2);
    expect(limitarCantidad(9, 5)).toBe(5);
    expect(limitarCantidad(5, 5)).toBe(5);
  });

  it("cero, negativa o no numérica sube a 1", () => {
    expect(limitarCantidad(0, 5)).toBe(1);
    expect(limitarCantidad(-2, 5)).toBe(1);
    expect(limitarCantidad("abc", 5)).toBe(1);
    expect(limitarCantidad(undefined, 5)).toBe(1);
  });

  it("decimales se truncan, también el máximo", () => {
    expect(limitarCantidad(2.8, 5)).toBe(2);
    expect(limitarCantidad(9, 3.7)).toBe(3);
  });

  it("sin máximo, máximo 0 o no numérico solo aplica el piso", () => {
    expect(limitarCantidad(7)).toBe(7);
    expect(limitarCantidad(7, 0)).toBe(7);
    expect(limitarCantidad(7, "x")).toBe(7);
  });
});

describe("sincronizarCarrito", () => {
  // Carrito guardado días atrás: precio viejo y cantidad que hoy ya no hay.
  const guardado = [
    { id: "b1", nombre: "Blusa Lino", precio: 80000, talla: "2XL", cantidad: 3, foto: "b.jpg" },
    { id: "f1", nombre: "Falda Midi", precio: 95000, talla: "XL", cantidad: 1, foto: "f.jpg" },
    { id: "zz", nombre: "Vestido retirado", precio: 120000, talla: "L", cantidad: 1, foto: "z.jpg" },
  ];
  const prendas = [
    { id: "b1", precioVenta: 90000, ofertaActiva: true, precioOferta: 60000, ofertaHasta: "2099-01-01", stockPorTalla: { "2XL": 2 } },
    { id: "f1", precioVenta: 99000, stockPorTalla: { XL: 0, "2XL": 4 } },
  ];

  it("vuelve a poner el precio actual (oferta vigente incluida) y topa la cantidad al stock de la talla", () => {
    const [blusaLinea] = sincronizarCarrito(guardado, prendas);
    expect(blusaLinea).toMatchObject({ id: "b1", talla: "2XL", precio: 60000, cantidad: 2, stock: 2, estado: "disponible", ajustada: true });
  });

  it("oferta vencida: precio normal", () => {
    const vencida = [{ ...prendas[0], ofertaHasta: "2000-01-01" }];
    expect(sincronizarCarrito([guardado[0]], vencida)[0].precio).toBe(90000);
  });

  it("cantidad dentro del stock no se marca como ajustada", () => {
    const [linea] = sincronizarCarrito([{ ...guardado[0], cantidad: 1 }], prendas);
    expect(linea).toMatchObject({ cantidad: 1, ajustada: false, estado: "disponible" });
  });

  it("talla sin unidades: agotada, conserva la línea", () => {
    expect(sincronizarCarrito(guardado, prendas)[1]).toMatchObject({ id: "f1", talla: "XL", precio: 99000, cantidad: 1, stock: 0, estado: "agotada" });
  });

  it("prenda que ya no está en el catálogo: no_disponible con sus datos guardados", () => {
    expect(sincronizarCarrito(guardado, prendas)[2]).toMatchObject({ id: "zz", precio: 120000, cantidad: 1, stock: 0, estado: "no_disponible" });
  });

  it("prenda vieja sin stockPorTalla usa su talla y stock total", () => {
    const vieja = [{ id: "v1", talla: "3XL", stock: 1, precioVenta: 50000 }];
    expect(sincronizarCarrito([{ id: "v1", nombre: "V", precio: 1, talla: "3XL", cantidad: 2 }], vieja)[0])
      .toMatchObject({ precio: 50000, cantidad: 1, estado: "disponible" });
  });

  it("carrito vacío o sin lista de prendas", () => {
    expect(sincronizarCarrito([], prendas)).toEqual([]);
    expect(sincronizarCarrito([guardado[0]], undefined)[0].estado).toBe("no_disponible");
  });

  it("total, cantidadTotal y mensajeWhatsApp solo cuentan las disponibles", () => {
    const lineas = sincronizarCarrito(guardado, prendas);
    expect(total(lineas)).toBe(120000);
    expect(cantidadTotal(lineas)).toBe(2);
    const m = mensajeWhatsApp(lineas, (n) => `$${n}`);
    expect(m).toContain("*Blusa Lino*\n- Talla: 2XL | x2 | $120000");
    expect(m).not.toContain("Falda Midi");
    expect(m).not.toContain("Vestido retirado");
    expect(m).toContain("*TOTAL: $120000*");
  });

  it("sin ninguna disponible el mensaje queda vacío", () => {
    expect(mensajeWhatsApp(sincronizarCarrito(guardado.slice(1), prendas))).toBe("");
  });
});

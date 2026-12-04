// Carrito de la tienda pública. Funciones puras (sin React) + persistencia en localStorage.
// Ítem: { id, nombre, precio, talla, cantidad, foto, cuerpo? }. Mismo id + talla = misma línea.

import { fmt, nombreDe } from "../../utils.jsx";
import { ORDEN_TALLAS, precioEfectivo } from "./prenda.js";

export const CLAVE_CARRITO = "curvy_carrito";

const mismaLinea = (item, id, talla) => item.id === id && item.talla === talla;

const cantidadValida = (cantidad) => {
  const n = Math.floor(Number(cantidad));
  return Number.isFinite(n) ? n : NaN;
};

// Arma el ítem del carrito desde una prenda de Firestore (precio con oferta vigente si aplica).
export function itemDesdePrenda(prenda, talla, cantidad = 1, cuerpo = null) {
  const item = {
    id: prenda?.id,
    nombre: nombreDe(prenda),
    precio: precioEfectivo(prenda),
    talla,
    cantidad,
    foto: prenda?.imagenes?.[0] || prenda?.imagen || "",
  };
  return cuerpo ? { ...item, cuerpo } : item;
}

// Agrega un ítem; si ya existe la misma prenda en la misma talla, suma la cantidad.
// Sin id, sin talla o cantidad < 1 → carrito sin cambios.
export function agregar(carrito, item) {
  if (!item?.id || !item?.talla) return carrito;
  const cantidad = item.cantidad === undefined ? 1 : cantidadValida(item.cantidad);
  if (!(cantidad >= 1)) return carrito;
  const existe = carrito.find((i) => mismaLinea(i, item.id, item.talla));
  if (existe) {
    return carrito.map((i) => (mismaLinea(i, item.id, item.talla) ? { ...i, cantidad: i.cantidad + cantidad } : i));
  }
  return [...carrito, { ...item, precio: Number(item.precio) || 0, cantidad }];
}

export function quitar(carrito, id, talla) {
  return carrito.filter((i) => !mismaLinea(i, id, talla));
}

// Cantidad < 1 quita la línea; cantidad no numérica deja el carrito igual.
export function cambiarCantidad(carrito, id, talla, cantidad) {
  const n = cantidadValida(cantidad);
  if (Number.isNaN(n)) return carrito;
  if (n < 1) return quitar(carrito, id, talla);
  return carrito.map((i) => (mismaLinea(i, id, talla) ? { ...i, cantidad: n } : i));
}

// Estado de una línea después de sincronizarCarrito. Líneas sin estado (carrito crudo) cuentan como disponibles.
export const ESTADOS_LINEA = { disponible: "disponible", agotada: "agotada", noDisponible: "no_disponible" };

const seCobra = (i) => !i.estado || i.estado === ESTADOS_LINEA.disponible;

// Total y cantidad solo de lo que se puede pedir (agotadas y retiradas no suman).
export const total = (carrito) => carrito.filter(seCobra).reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.cantidad) || 0), 0);

export const cantidadTotal = (carrito) => carrito.filter(seCobra).reduce((s, i) => s + (Number(i.cantidad) || 0), 0);

// Texto del pedido completo para WhatsApp (mismo formato que el carrito anterior, más el cuerpo si lo eligió).
// Agotadas y retiradas no van; sin ninguna que se pueda pedir → "".
export function mensajeWhatsApp(carrito, formatear = fmt) {
  const pedibles = carrito.filter(seCobra);
  if (!pedibles.length) return "";
  const lineas = pedibles.map((i) => {
    const cuerpo = i.cuerpo ? ` | Cuerpo: ${i.cuerpo}` : "";
    return `*${i.nombre}*\n- Talla: ${i.talla} | x${i.cantidad} | ${formatear(i.precio * i.cantidad)}${cuerpo}`;
  }).join("\n\n");
  return `¡Hola *Curvy Vup*! Quiero hacer este pedido:\n\n${lineas}\n\n*TOTAL: ${formatear(total(carrito))}*\n\n¡Quedo atenta!`;
}

const itemValido = (i) => i && typeof i === "object" && i.id && i.talla && Number(i.cantidad) >= 1;

const storagePorDefecto = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};

// Lee el carrito guardado. Modo privado, JSON corrupto o datos raros → [].
export function cargarCarrito(storage = storagePorDefecto()) {
  try {
    const crudo = storage?.getItem(CLAVE_CARRITO);
    if (!crudo) return [];
    const datos = JSON.parse(crudo);
    return Array.isArray(datos) ? datos.filter(itemValido) : [];
  } catch {
    return [];
  }
}

// Guarda el carrito. Devuelve false si el navegador no deja (modo privado, cuota llena).
export function guardarCarrito(carrito, storage = storagePorDefecto()) {
  try {
    if (!storage) return false;
    storage.setItem(CLAVE_CARRITO, JSON.stringify(carrito));
    return true;
  } catch {
    return false;
  }
}

// ── Compra rápida: tallas, stock y cantidad ──────────────────────────────

const unidades = (v) => Math.max(0, Math.floor(Number(v)) || 0);

// Tallas de la prenda con sus unidades, agotadas incluidas (se muestran tachadas, nunca desaparecen).
// Prendas viejas sin stockPorTalla: su campo `talla` con el `stock` total.
export function tallasDePrenda(prenda) {
  const stock = prenda?.stockPorTalla;
  if (!stock || typeof stock !== "object") {
    return prenda?.talla ? [{ talla: prenda.talla, stock: unidades(prenda.stock) }] : [];
  }
  const extras = Object.keys(stock).filter((t) => !ORDEN_TALLAS.includes(t));
  return [...ORDEN_TALLAS.filter((t) => t in stock), ...extras].map((talla) => ({ talla, stock: unidades(stock[talla]) }));
}

export const stockDeTalla = (prenda, talla) => tallasDePrenda(prenda).find((t) => t.talla === talla)?.stock ?? 0;

export const cantidadEnCarrito = (carrito, id, talla) =>
  carrito.filter((i) => mismaLinea(i, id, talla)).reduce((s, i) => s + (Number(i.cantidad) || 0), 0);

// Unidades que aún se pueden agregar: stock de la talla menos lo que ya está en el carrito (nunca negativo).
export const disponibleParaAgregar = (carrito, prenda, talla) =>
  Math.max(0, stockDeTalla(prenda, talla) - cantidadEnCarrito(carrito, prenda?.id, talla));

// Cantidad entre 1 y `maximo` (entero). Sin máximo o máximo < 1 solo aplica el piso de 1; no numérica → 1.
export function limitarCantidad(cantidad, maximo = Infinity) {
  const n = cantidadValida(cantidad);
  const piso = Number.isNaN(n) ? 1 : Math.max(1, n);
  const tope = Math.floor(Number(maximo));
  return tope >= 1 ? Math.min(piso, tope) : piso;
}

// Carrito guardado frente a las prendas de hoy (todas, también las de stock 0). Cada línea sale con:
// precio actual (oferta vigente incluida), cantidad topada al stock de su talla, `stock`, `ajustada` (se bajó la
// cantidad) y `estado`: disponible · agotada (la talla ya no tiene unidades) · no_disponible (la prenda ya no está).
// Agotadas y no disponibles conservan sus datos guardados; total() y mensajeWhatsApp() no las cuentan.
export function sincronizarCarrito(carrito, prendas) {
  const porId = new Map((prendas || []).filter((p) => p?.id).map((p) => [p.id, p]));
  return carrito.map((i) => {
    const prenda = porId.get(i.id);
    if (!prenda) return { ...i, stock: 0, ajustada: false, estado: ESTADOS_LINEA.noDisponible };
    const stock = stockDeTalla(prenda, i.talla);
    const precio = precioEfectivo(prenda);
    if (stock < 1) return { ...i, precio, stock, ajustada: false, estado: ESTADOS_LINEA.agotada };
    const cantidad = limitarCantidad(i.cantidad, stock);
    return { ...i, precio, cantidad, stock, ajustada: cantidad < Number(i.cantidad), estado: ESTADOS_LINEA.disponible };
  });
}

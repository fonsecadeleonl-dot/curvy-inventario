// Datos de una prenda de Firestore que usan todas las páginas de la tienda (catálogo, home, carrito).
// Puras: sin React ni window (prenda.test.js).

export { precioEfectivo } from "../../utils.jsx";

// Orden de tallas de toda la tienda; las tallas raras de stockPorTalla van al final.
export const ORDEN_TALLAS = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];
// Tallas que la tarjeta muestra siempre (spec: S–4XL), con o sin unidades.
export const TALLAS_TARJETA = ["S", "M", "L", "XL", "2XL", "3XL", "4XL"];
export const DIAS_NUEVO = 30;
const MS_DIA = 24 * 60 * 60 * 1000;

// Primera foto no vacía; prendas viejas traen `imagen` suelta. Sin foto → "".
export const fotoDe = (p) => p?.imagenes?.find((src) => src?.trim?.()) || p?.imagen?.trim?.() || "";

export const tieneImagen = (p) => Boolean(fotoDe(p));

// Firma corta de una foto (largo + final): sirve para saber si fotoRecorte salió de la foto actual.
export const firmaFoto = (src) => (src ? `${src.length}:${src.slice(-32)}` : "");

// Foto de producto sin fondo (rembg) para la tarjeta del probador. Solo vale si se hizo de la foto
// principal actual: si el panel cambia la foto, fotoRecorteFuente deja de coincidir y se usa la normal.
export const fotoRecorteDe = (p) =>
  (p?.fotoRecorte && p.fotoRecorteFuente && p.fotoRecorteFuente === firmaFoto(fotoDe(p)) ? p.fotoRecorte : "");

// Fecha de alta: `creadoEn` (Timestamp de Firestore o texto) o `fechaIngreso` (ISO, la que guarda Inventario).
// Sin fecha válida → null.
export function fechaCreacion(p) {
  const c = p?.creadoEn;
  if (c?.toDate) return c.toDate();
  if (c?.toMillis) return new Date(c.toMillis());
  const crudo = p?.fechaIngreso || c;
  if (!crudo) return null;
  const fecha = crudo instanceof Date ? crudo : new Date(crudo);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

// Fecha de alta en ms para ordenar; sin fecha → 0 (cuenta como la más vieja).
export const msCreacion = (p) => fechaCreacion(p)?.getTime() ?? 0;

// "Nuevo" = creada hace menos de DIAS_NUEVO días (0 ≤ días < 30). Sin fecha o con fecha futura → false.
// `ahora`: ms o Date.
export function esNueva(p, ahora = Date.now()) {
  const fecha = fechaCreacion(p);
  if (!fecha) return false;
  const dias = (Number(ahora) - fecha.getTime()) / MS_DIA;
  return dias >= 0 && dias < DIAS_NUEVO;
}

// Mini-cápsulas de talla de las tarjetas: [{ talla, agotada }]. S–4XL siempre (agotadas marcadas, nunca escondidas);
// XS y tallas raras solo si vienen en stockPorTalla (XS en su lugar, las raras al final).
// Prendas viejas sin stockPorTalla: solo su campo `talla`, disponible.
export function tallasDeTarjeta(p) {
  const stock = p?.stockPorTalla;
  if (!stock || typeof stock !== "object") return p?.talla ? [{ talla: p.talla, agotada: false }] : [];
  const extras = Object.keys(stock).filter((t) => !ORDEN_TALLAS.includes(t));
  const fijas = ORDEN_TALLAS.filter((t) => TALLAS_TARJETA.includes(t) || t in stock);
  return [...fijas, ...extras].map((talla) => ({ talla, agotada: !(Number(stock[talla] || 0) > 0) }));
}

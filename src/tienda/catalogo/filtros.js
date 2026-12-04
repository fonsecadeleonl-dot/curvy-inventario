// Filtros y orden del catálogo (docs/showroom-spec.json → catalogo). Funciones puras: sin window ni React.
// El estado vive en la query del hash: #/catalogo?cat=&talla=&vista=&q=&orden=&precio=
import { nombreDe, ofertaVigente } from "../../utils.jsx";
import { ORDEN_TALLAS, esNueva, msCreacion, precioEfectivo } from "../lib/prenda.js";

// Fila de chips de talla del catálogo (spec: S–4XL).
export const TALLAS_FILA = ["S", "M", "L", "XL", "2XL", "3XL", "4XL"];

// Chips fijos de la fila de categorías. `id` = categoría de Firestore normalizada en singular
// ("Pantalón" → "pantalon"); "ofertas" y "nuevo" son filtros especiales.
export const CATEGORIAS_CHIP = [
  { id: "", etiqueta: "TODO" },
  { id: "vestido", etiqueta: "VESTIDOS" },
  { id: "blusa", etiqueta: "BLUSAS" },
  { id: "camiseta", etiqueta: "CAMISETAS" },
  { id: "pantalon", etiqueta: "PANTALONES" },
  { id: "short", etiqueta: "SHORTS" },
  { id: "conjunto", etiqueta: "CONJUNTOS" },
  { id: "ofertas", etiqueta: "OFERTAS" },
  { id: "nuevo", etiqueta: "NUEVO" },
];
const ESPECIALES = ["ofertas", "nuevo", "otras"];
const SIN_FILTRO = ["", "todo", "todas"];

// Rangos de precio (spec: hasta $60.000 · $60.000-$100.000 · más de $100.000), sobre el precio efectivo.
export const RANGOS_PRECIO = [
  { id: "hasta-60", etiqueta: "Hasta $60.000", min: null, max: 60000 },
  { id: "60-100", etiqueta: "$60.000 a $100.000", min: 60000, max: 100000 },
  { id: "mas-100", etiqueta: "Más de $100.000", min: 100000, max: null },
];

export const ORDENES = [
  { id: "relevancia", etiqueta: "Relevancia" },
  { id: "nuevo", etiqueta: "Lo más nuevo" },
  { id: "menor", etiqueta: "Precio: menor a mayor" },
  { id: "mayor", etiqueta: "Precio: mayor a menor" },
];
export const ORDEN_POR_DEFECTO = "relevancia";

// "Pantalón " → "pantalon". Sin tildes ni mayúsculas.
export const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Plural simple del español a singular: "pantalones" → "pantalon", "blusas" → "blusa".
const singular = (texto) => (/ones$/.test(texto) ? texto.replace(/es$/, "") : texto.replace(/s$/, ""));

// Id de categoría para comparar: "Blusas", "blusa", "BLUSA" → "blusa". Especiales quedan igual; vacío/"todas" → "".
export const idCategoria = (cat) => {
  const n = normalizar(cat);
  if (SIN_FILTRO.includes(n)) return "";
  if (ESPECIALES.includes(n)) return n;
  return singular(n);
};

// Tallas con unidades > 0, en orden XS–4XL y luego cualquier talla rara de stockPorTalla.
// Prendas viejas sin stockPorTalla caen a su campo `talla` (igual que tallasConStock de CatalogoPublico).
export const tallasConStock = (p) => {
  const stock = p?.stockPorTalla;
  if (!stock) return p?.talla ? [p.talla] : [];
  const conUnidades = (t) => Number(stock[t] || 0) > 0;
  const extras = Object.keys(stock).filter((t) => !ORDEN_TALLAS.includes(t) && conUnidades(t));
  return [...ORDEN_TALLAS.filter(conUnidades), ...extras];
};

export const tieneTalla = (p, talla) => (p?.stockPorTalla ? Number(p.stockPorTalla[talla] || 0) > 0 : p?.talla === talla);

export const estaAgotada = (p) => tallasConStock(p).length === 0;

const CHIPS_DE_DATOS = CATEGORIAS_CHIP.map((c) => c.id).filter((id) => id && !ESPECIALES.includes(id));

export const coincideCategoria = (p, cat, ahora = Date.now()) => {
  const id = idCategoria(cat);
  if (!id) return true;
  if (id === "ofertas") return ofertaVigente(p);
  if (id === "nuevo") return esNueva(p, ahora);
  const propia = idCategoria(p?.categoria);
  if (id === "otras") return !CHIPS_DE_DATOS.includes(propia);
  return propia === id;
};

const textoBusqueda = (p) => normalizar([nombreDe(p), p?.descripcion, p?.categoria, p?.codigo].filter(Boolean).join(" "));
const palabras = (q) => normalizar(q).split(/\s+/).filter(Boolean);

// Cada palabra debe aparecer (sin tildes; "vestidos" encuentra "Vestido").
export const coincideBusqueda = (p, q) => {
  const lista = palabras(q);
  if (!lista.length) return true;
  const texto = textoBusqueda(p);
  return lista.every((w) => texto.includes(w) || (w.length > 3 && texto.includes(singular(w))));
};

export const rangoPrecio = (id) => RANGOS_PRECIO.find((r) => r.id === id) || null;

// Límites: "hasta-60" incluye 60.000; "60-100" va de 60.001 a 100.000; "mas-100" desde 100.001. Rango desconocido = sin filtro.
export const coincidePrecio = (p, idRango) => {
  const r = rangoPrecio(idRango);
  if (!r) return true;
  const precio = precioEfectivo(p);
  return (r.min === null || precio > r.min) && (r.max === null || precio <= r.max);
};

// { cat, talla, q, precio } como vienen de la query del hash.
export function filtrarPrendas(prendas = [], { cat, talla, q, precio } = {}, ahora = Date.now()) {
  return prendas.filter((p) =>
    coincideCategoria(p, cat, ahora)
    && (!talla || tieneTalla(p, talla))
    && coincideBusqueda(p, q)
    && coincidePrecio(p, precio));
}

// Puntaje de búsqueda: nombre empieza por la búsqueda 3 · nombre la contiene 2 · solo en categoría/descripción 1.
const puntaje = (p, q) => {
  const busq = normalizar(q);
  if (!busq) return 0;
  const nombre = normalizar(nombreDe(p));
  if (nombre.startsWith(busq)) return 3;
  if (nombre.includes(busq)) return 2;
  return 1;
};

// Devuelve copia ordenada. "relevancia": con búsqueda, por puntaje; empates (y sin búsqueda) por más reciente.
// Orden desconocido = relevancia. Precios sobre el precio efectivo (el de oferta si está vigente).
export function ordenarPrendas(prendas = [], orden = ORDEN_POR_DEFECTO, q = "") {
  const copia = [...prendas];
  const recientes = (a, b) => msCreacion(b) - msCreacion(a);
  if (orden === "menor") return copia.sort((a, b) => precioEfectivo(a) - precioEfectivo(b) || recientes(a, b));
  if (orden === "mayor") return copia.sort((a, b) => precioEfectivo(b) - precioEfectivo(a) || recientes(a, b));
  if (orden === "nuevo") return copia.sort(recientes);
  return copia.sort((a, b) => puntaje(b, q) - puntaje(a, q) || recientes(a, b));
}

// Nombre visible de la categoría activa: chip fijo ("VESTIDOS"), "OTRAS" o la categoría tal cual en mayúsculas.
export const etiquetaCategoria = (cat) => {
  const id = idCategoria(cat);
  if (!id) return "TODO";
  const chip = CATEGORIAS_CHIP.find((c) => c.id === id);
  if (chip) return chip.etiqueta;
  if (id === "otras") return "OTRAS";
  return String(cat).trim().toUpperCase();
};

// Chips de categoría a mostrar: los fijos que tienen prendas (TODO, OFERTAS y NUEVO solo si hay),
// más las categorías reales de los datos que no tienen chip fijo (ej. "Falda"), antes de OFERTAS.
// El chip activo se muestra siempre aunque esté vacío.
export function chipsDeCategoria(prendas = [], catActiva = "", ahora = Date.now()) {
  const activa = idCategoria(catActiva);
  const conPrendas = (id) => !id || id === activa || prendas.some((p) => coincideCategoria(p, id, ahora));
  const extras = [];
  prendas.forEach((p) => {
    const id = idCategoria(p?.categoria);
    if (!id || CHIPS_DE_DATOS.includes(id) || ESPECIALES.includes(id) || extras.some((e) => e.id === id)) return;
    extras.push({ id, etiqueta: String(p.categoria).trim().toUpperCase() });
  });
  const fijos = CATEGORIAS_CHIP.filter((c) => conPrendas(c.id));
  const corte = fijos.findIndex((c) => ESPECIALES.includes(c.id));
  const lista = corte === -1 ? [...fijos, ...extras] : [...fijos.slice(0, corte), ...extras, ...fijos.slice(corte)];
  if (activa && !lista.some((c) => c.id === activa)) lista.push({ id: activa, etiqueta: etiquetaCategoria(catActiva) });
  return lista;
}

// Nueva query con los cambios aplicados; valores vacíos/null se quitan.
export function actualizarQuery(query = {}, cambios = {}) {
  const nueva = { ...query, ...cambios };
  Object.keys(nueva).forEach((k) => {
    if (nueva[k] === undefined || nueva[k] === null || nueva[k] === "") delete nueva[k];
  });
  return nueva;
}

// Novedades: prendas de los últimos 30 días, más nuevas primero. Si no hay, las `respaldo` más recientes.
export function prendasNovedades(prendas = [], ahora = Date.now(), respaldo = 12) {
  const recientes = ordenarPrendas(prendas, "nuevo");
  const nuevas = recientes.filter((p) => esNueva(p, ahora));
  return nuevas.length ? { prendas: nuevas, sonRecientes: true } : { prendas: recientes.slice(0, respaldo), sonRecientes: false };
}

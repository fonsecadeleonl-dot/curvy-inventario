// Lógica pura de la home (tarea 0.4): slides, círculos de categoría, favoritas, novedades y datos de la tarjeta.
// Sin React ni window, para probarla sin navegador (logicaInicio.test.js).

import { ofertaVigente, porcentajeDescuento } from "../../utils.jsx";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { esNueva, fotoDe, msCreacion } from "../lib/prenda.js";
import { normalizarForma, tieneFotoForma, tieneProbador } from "../../probador.js";

const masNuevasPrimero = (a, b) => msCreacion(b) - msCreacion(a);

// Etiqueta de la tarjeta: la oferta manda sobre "Nuevo". null = sin etiqueta.
export function etiquetaTarjeta(p, hoy = new Date()) {
  if (ofertaVigente(p) && Number(p.precioVenta) > 0) {
    const pct = porcentajeDescuento(p);
    if (pct > 0) return { tipo: "oferta", texto: `-${pct}%` };
  }
  if (esNueva(p, hoy)) return { tipo: "nuevo", texto: "Nuevo" };
  return null;
}

// Ventas de la prenda si el documento las trae (no hay campo oficial todavía). Sin dato → 0.
const CAMPOS_VENTAS = ["vendidas", "unidadesVendidas", "ventas", "totalVendidas"];
export function ventasDe(p) {
  for (const campo of CAMPOS_VENTAS) {
    const n = Number(p?.[campo]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return p?.masPedida === true ? 1 : 0;
}

// "Nuestras favoritas": las `cantidad` más vendidas (empate: la más nueva). Solo prendas con foto.
// Si ninguna trae ventas, cae a las más nuevas saltando las que ya salen en "Lo más nuevo"
// (evitarIds) cuando alcanzan; si no alcanzan, repite las más nuevas.
export function elegirFavoritas(prendas = [], cantidad = 4, evitarIds = []) {
  const conFoto = prendas.filter((p) => fotoDe(p));
  if (conFoto.some((p) => ventasDe(p) > 0)) {
    return [...conFoto].sort((a, b) => ventasDe(b) - ventasDe(a) || masNuevasPrimero(a, b)).slice(0, cantidad);
  }
  const nuevas = [...conFoto].sort(masNuevasPrimero);
  const sinRepetir = nuevas.filter((p) => !evitarIds.includes(p.id));
  return (sinRepetir.length >= cantidad ? sinRepetir : nuevas).slice(0, cantidad);
}

// "Lo más nuevo": las `cantidad` más recientes con foto.
export const elegirNovedades = (prendas = [], cantidad = 6) =>
  prendas.filter((p) => fotoDe(p)).sort(masNuevasPrimero).slice(0, cantidad);

// ── Círculos de categoría ─────────────────────────────────────────────

// Orden de la maqueta cuando Firestore no trae categorías.
export const CATEGORIAS_RESPALDO = ["Blusas", "Vestidos", "Pantalones", "Conjuntos", "Camisetas", "Accesorios"];

// "Blusas" / "blusa" / "Pantalón" → "blusa" / "blusa" / "pantalon" (para emparejar plural, acentos y mayúsculas).
export function claveCategoria(nombre) {
  const base = String(nombre || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  if (base.endsWith("es") && /[^aeiou]es$/.test(base) && !base.endsWith("tes") && !base.endsWith("ses")) return base.slice(0, -2);
  if (base.endsWith("s")) return base.slice(0, -1);
  return base;
}

// Nombre real de la categoría en las prendas (para que el filtro exacto del catálogo coincida).
const categoriaReal = (prendas, nombre) =>
  prendas.find((p) => p.categoria && claveCategoria(p.categoria) === claveCategoria(nombre))?.categoria || null;

const fotoDeCategoria = (prendas, cat) => fotoDe(prendas.find((p) => p.categoria === cat && fotoDe(p)));

// Plural del nombre de categoría para el menú "Categorías ▾" de escritorio: Vestido → Vestidos, Pantalón → Pantalones,
// Short → Shorts. Si ya termina en "s" queda igual.
const PLURAL_ESPECIAL = { short: "Shorts", top: "Tops", jean: "Jeans", body: "Bodies" };
export function pluralCategoria(nombre = "") {
  const limpio = String(nombre).trim();
  if (!limpio) return limpio;
  const especial = PLURAL_ESPECIAL[limpio.toLowerCase()];
  if (especial) return especial;
  if (/s$/i.test(limpio)) return limpio;
  if (/ón$/i.test(limpio)) return `${limpio.slice(0, -2)}ones`;
  if (/[aeiouáéó]$/i.test(limpio)) return `${limpio}s`;
  return `${limpio}es`;
}

// Escritorio: foto de modelo para el círculo de la categoría (en vez del ícono del admin).
// Prefiere una prenda con probador (sus fotos son en modelo); si no hay, la primera prenda con foto.
export const fotoModeloDeCategoria = (prendas, cat) =>
  fotoDe(prendas.find((p) => p.categoria === cat && fotoDe(p) && tieneProbador(p))) || fotoDeCategoria(prendas, cat);

// Escritorio: prenda cuya foto en ese cuerpo hace de "modelo base" en la tarjeta del Probador Virtual (null si no hay).
export const prendaBaseDeCuerpo = (prendas, cuerpo) => {
  const forma = normalizarForma(cuerpo);
  return (forma && prendas.find((p) => tieneFotoForma(p, forma))) || null;
};

// Portada de escritorio sin "Foto portada escritorio" en el admin: el Top Lencero Cacao (su foto en cuerpo manzana).
// Prefiere la que tenga esa foto; null si la prenda no está.
const sinAcentos = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const prendaPortadaRespaldo = (prendas = []) => {
  const candidatas = prendas.filter((p) => /top\s+lencero\s+cacao/.test(sinAcentos(p.nombre || p.descripcion)));
  return candidatas.find((p) => tieneFotoForma(p, "manzana")) || candidatas[0] || null;
};

// [{ nombre, cat, imagen }]. Firestore (activas, por orden) si hay; si no, CATEGORIAS_RESPALDO y luego
// las demás categorías que traigan las prendas. Imagen: la de la categoría o la primera foto de una prenda de ella.
export function categoriasCirculos(categoriasFS = [], prendas = []) {
  const activas = categoriasFS.filter((c) => c?.nombre && c.activa !== false)
    .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
  if (activas.length > 0) {
    return activas.map((c) => {
      const cat = categoriaReal(prendas, c.nombre) || c.nombre;
      return { nombre: c.nombre, cat, imagen: c.imagen || fotoDeCategoria(prendas, cat) };
    });
  }
  const respaldo = CATEGORIAS_RESPALDO.map((nombre) => {
    const cat = categoriaReal(prendas, nombre) || claveCategoria(nombre).replace(/^./, (l) => l.toUpperCase());
    return { nombre, cat, imagen: fotoDeCategoria(prendas, cat) };
  });
  const claves = new Set(respaldo.map((c) => claveCategoria(c.cat)));
  const extras = [];
  prendas.forEach((p) => {
    const clave = claveCategoria(p.categoria);
    if (!p.categoria || claves.has(clave)) return;
    claves.add(clave);
    extras.push({ nombre: p.categoria, cat: p.categoria, imagen: fotoDeCategoria(prendas, p.categoria) });
  });
  return [...respaldo, ...extras];
}

// Tipos de cuerpo del Probador (ids = docs/showroom-spec.json → datos_firestore.campos_nuevos.showroom.imagenes).
// El celular muestra los 4 primeros; escritorio los 5.
export const CUERPOS = [
  { id: "reloj_arena", nombre: "Reloj de arena", frase: "Busto y caderas parejos, cintura marcada" },
  { id: "pera", nombre: "Pera", frase: "Mis caderas son más anchas que mis hombros" },
  { id: "manzana", nombre: "Manzana", frase: "Mi volumen está más en el abdomen" },
  { id: "rectangulo", nombre: "Rectángulo", frase: "Hombros, cintura y caderas parecidos" },
  { id: "triangulo_invertido", nombre: "Triángulo invertido", frase: "Mis hombros son más anchos que mis caderas" },
];

// ── Slider principal ──────────────────────────────────────────────────

// Quita emojis (los slides viejos del admin traen "🌸 Nueva colección"). Sin emojis en la UI nueva.
export const sinEmojis = (texto) =>
  String(texto || "").replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u{FE0F}|\u{200D}/gu, "").replace(/\s{2,}/g, " ").trim();

const HASH_CATALOGO = construirHash(RUTAS.catalogo);

// Slide normalizado: { id, manuscrita, titular, subtitulo, boton, enlace, externo, imagen, imagenMovil, posicion, posicionMovil, completa }.
// completa = foto a todo el ancho (slides del admin); false = foto de prenda a la derecha (respaldo).
function desdeAdmin(s, idx) {
  const enlaceExterno = s.accion === "link" && s.accionLink ? s.accionLink : "";
  const enlace = s.enlace || enlaceExterno || HASH_CATALOGO;
  return {
    id: s.id || `slide-${idx}`,
    manuscrita: sinEmojis(s.manuscrita),
    titular: sinEmojis(s.titular || s.titulo),
    subtitulo: sinEmojis(s.subtitulo),
    boton: sinEmojis(s.boton || s.textoBton) || "Comprar ahora →",
    enlace,
    externo: /^https?:/i.test(enlace),
    imagen: s.imagen || s.imagenMobile || "",
    imagenMovil: s.imagenMobile || s.imagenMovil || s.imagen || "",
    posicion: s.posicion || null,
    posicionMovil: (s.imagenMobile ? s.posicionMobile : s.posicion) || null,
    completa: true,
  };
}

// Slides de respaldo (spec home.slides_sugeridos) con fotos de prendas como imágenes de prueba.
// "Oferta de la semana" solo si hay alguna oferta vigente.
// Foto provisional del slide "Tallas S - 4XL" (recorte de la maqueta) hasta que se suba la definitiva desde el admin.
export const HERO_TALLAS = "/inicio/hero-tallas.webp";

export function slidesRespaldo(prendas = []) {
  const nuevas = elegirNovedades(prendas, prendas.length);
  const foto = (i) => fotoDe(nuevas[i % Math.max(nuevas.length, 1)]);
  const oferta = nuevas.find(ofertaVigente);
  const base = (id, imagen, datos) => ({ id, imagen, imagenMovil: imagen, posicion: null, posicionMovil: null, completa: false, externo: false, ...datos });
  const slides = [
    base("tallas", HERO_TALLAS, { posicion: { x: 30, y: 0 }, posicionMovil: { x: 30, y: 0 }, manuscrita: "Tallas", titular: "S - 4XL", subtitulo: "Siéntete hermosa en tu talla", boton: "Comprar ahora →", enlace: HASH_CATALOGO }),
    base("probador", foto(1), { manuscrita: "Pruébatelo", titular: "Probador virtual", subtitulo: "Mira cómo te queda en tu tipo de cuerpo", boton: "Probar ahora →", enlace: construirHash(RUTAS.showroom) }),
    base("nuevo", foto(2), { manuscrita: "Recién llegado", titular: "Lo más nuevo", subtitulo: "Las prendas que acaban de llegar", boton: "Ver novedades →", enlace: construirHash(RUTAS.novedades) }),
  ];
  if (oferta) {
    slides.push(base("oferta", fotoDe(oferta), { manuscrita: "Oferta", titular: "De la semana", subtitulo: "Precios especiales por pocos días", boton: "Ver ofertas →", enlace: construirHash(RUTAS.catalogo, {}, { cat: "ofertas" }) }));
  }
  return slides;
}

// Slides del admin (activos, ya ordenados en Tienda.jsx); sin slides → respaldo.
// Si ningún slide del admin trae palabra manuscrita (formato viejo), "Tallas S - 4XL" de la maqueta va primero.
export function slidesDelSlider(heroSlides = [], prendas = []) {
  if (heroSlides.length === 0) return slidesRespaldo(prendas);
  const delAdmin = heroSlides.map(desdeAdmin);
  return delAdmin.some((s) => s.manuscrita) ? delAdmin : [slidesRespaldo(prendas)[0], ...delAdmin];
}

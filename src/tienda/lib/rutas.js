// Rutas hash de la tienda pública (docs/showroom-spec.json → arquitectura.rutas_hash).
// Hash para que el botón atrás funcione y los enlaces se manden por WhatsApp sin tocar Firebase Hosting.
// Funciones puras: sin window ni React, para poder probarlas sin navegador.

export const RUTAS = {
  home: "home",
  novedades: "novedades",
  catalogo: "catalogo",
  producto: "producto",
  showroom: "showroom",
  guiaTallas: "guia_tallas",
  carrito: "carrito",
};

// Rutas de un solo segmento: "#/novedades" → "novedades"
const SEGMENTOS = {
  novedades: RUTAS.novedades,
  catalogo: RUTAS.catalogo,
  showroom: RUTAS.showroom,
  "guia-de-tallas": RUTAS.guiaTallas,
  carrito: RUTAS.carrito,
};

const RUTA_HOME = () => ({ nombre: RUTAS.home, params: {}, query: {} });

const decodificar = (texto) => {
  try { return decodeURIComponent(texto); } catch { return null; }
};

// "cat=blusa&talla=" → { cat: "blusa" }. Los valores vacíos se descartan.
const leerQuery = (texto) => {
  const query = {};
  new URLSearchParams(texto).forEach((valor, clave) => {
    if (valor !== "") query[clave] = valor;
  });
  return query;
};

// "#/catalogo?cat=blusa" → { nombre: "catalogo", params: {}, query: { cat: "blusa" } }.
// Cualquier hash desconocido o mal formado cae a la home.
export function parseHash(hash) {
  if (typeof hash !== "string") return RUTA_HOME();
  const sinNumeral = hash.replace(/^#/, "");
  // Segundo "#" = ancla dentro de la página ("#/home#quienes-somos")
  const [conQuery, ancla] = sinNumeral.split("#");
  const [ruta, textoQuery = ""] = conQuery.split("?");
  const query = leerQuery(textoQuery);
  const segmentos = ruta.split("/").filter(Boolean);

  if (segmentos.length === 0 || (segmentos.length === 1 && segmentos[0].toLowerCase() === "home")) {
    return { nombre: RUTAS.home, params: ancla ? { ancla } : {}, query };
  }

  const primero = segmentos[0].toLowerCase();
  if (primero === "p" && segmentos.length === 2) {
    const id = decodificar(segmentos[1]);
    return id ? { nombre: RUTAS.producto, params: { id }, query } : RUTA_HOME();
  }
  if (segmentos.length === 1 && SEGMENTOS[primero]) {
    return { nombre: SEGMENTOS[primero], params: {}, query };
  }
  return RUTA_HOME();
}

const escribirQuery = (query = {}) => {
  const qs = new URLSearchParams();
  Object.entries(query).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") qs.append(clave, String(valor));
  });
  const texto = qs.toString();
  return texto ? `?${texto}` : "";
};

const CAMINOS = {
  [RUTAS.home]: "/",
  [RUTAS.novedades]: "/novedades",
  [RUTAS.catalogo]: "/catalogo",
  [RUTAS.showroom]: "/showroom",
  [RUTAS.guiaTallas]: "/guia-de-tallas",
  [RUTAS.carrito]: "/carrito",
};

// Inverso de parseHash: construirHash("producto", { id: "abc" }) → "#/p/abc".
// Nombre desconocido o producto sin id → "#/".
export function construirHash(nombre, params = {}, query = {}) {
  if (nombre === RUTAS.producto) {
    if (!params?.id) return "#/";
    return `#/p/${encodeURIComponent(params.id)}${escribirQuery(query)}`;
  }
  const camino = CAMINOS[nombre];
  if (!camino) return "#/";
  const ancla = nombre === RUTAS.home && params?.ancla ? `#${params.ancla}` : "";
  return `#${camino}${escribirQuery(query)}${ancla}`;
}

// Enlaces viejos compartidos antes de las rutas hash: "/producto/:id" y "?categoria=x".
// Devuelve el hash equivalente o null si no hay nada que migrar.
export function migrarUrlAntigua(pathname = "", search = "", hash = "") {
  if (typeof hash === "string" && hash.startsWith("#/")) return null;
  const producto = String(pathname).match(/^\/producto\/([^/]+)\/?$/);
  if (producto) {
    const id = decodificar(producto[1]);
    return id ? construirHash(RUTAS.producto, { id }) : null;
  }
  const categoria = new URLSearchParams(search).get("categoria");
  if (categoria) return construirHash(RUTAS.catalogo, {}, { cat: categoria });
  return null;
}

// Lógica pura del showroom #/showroom?c=&p=&cat= (docs/showroom-spec.json → showroom_virtual).
// Sin React ni window: se prueba en logica.test.js.
import { fmt, nombreDe } from "../../utils.jsx";
import { FORMAS, formaPorId, normalizarForma, tieneFotoForma, TALLAS_MEDIDAS, CAMPOS_MEDIDA } from "../../probador.js";
import { precioEfectivo } from "../lib/prenda.js";
import { coincideCategoria } from "../catalogo/filtros.js";

export { normalizarForma as normalizarCuerpo };

// Textos de cada cuerpo (spec: tipos_de_cuerpo + elegir_cuerpo_pantalla). Clave = id guardado de probador.js.
const TEXTOS = {
  pera: {
    corto: "Caderas más anchas",
    frase: "Mis caderas son más anchas que mis hombros",
    comoReconocerlo: "Caderas y muslos más anchos que los hombros.",
    teResalta: ["Detalles arriba: mangas trabajadas, escotes, encaje", "Faldas en A y vuelo desde la cintura", "Pantalón recto o bota amplia"],
  },
  reloj: {
    corto: "Cintura marcada",
    frase: "Busto y caderas parejos, cintura marcada",
    comoReconocerlo: "Busto y caderas de ancho parecido y cintura marcada.",
    teResalta: ["Prendas que marcan la cintura", "Escotes en V y cruzados", "Telas con caída que acompañan la curva"],
  },
  manzana: {
    corto: "Volumen en el abdomen",
    frase: "Mi volumen está más en el abdomen",
    comoReconocerlo: "El volumen se concentra en la zona media; piernas proporcionalmente más delgadas.",
    teResalta: ["Escotes en V que alargan", "Corte imperio y telas fluidas", "Mostrar piernas: shorts y vestidos sobre la rodilla"],
  },
  rectangulo: {
    corto: "Figura recta",
    frase: "Hombros, cintura y caderas parecidos",
    comoReconocerlo: "Hombros, cintura y caderas de ancho similar.",
    teResalta: ["Prendas que crean cintura: cinturones, fruncidos, cortes peplum", "Volantes y texturas", "Conjuntos de dos piezas"],
  },
  triangulo_invertido: {
    corto: "Hombros más anchos",
    frase: "Mis hombros son más anchos que mis caderas",
    comoReconocerlo: "Hombros y busto más anchos que las caderas.",
    teResalta: ["Volumen abajo: faldas con vuelo, pantalón palazzo", "Escotes en V profundos", "Hombros limpios, sin hombreras"],
  },
};

// [{ id, idSpec, nombre, texto, corto, frase, comoReconocerlo, teResalta }] en el orden de FORMAS (pera, reloj, manzana primero).
export const CUERPOS = FORMAS.map((f) => ({ ...f, ...TEXTOS[f.id] }));
export const cuerpoPorId = (id) => CUERPOS.find((c) => c.id === id) || null;
export const nombreCuerpo = (id) => formaPorId(id)?.nombre || "";

// ── Cuerpo desde la URL ──
// ?c=todo → ver todo sin cuerpo. ?c=<id o idSpec> → ese cuerpo. Sin ?c= (o inválido) → el guardado.
// Sin nada → hay que elegir. Devuelve { cuerpo, verTodo, elegir }.
export const VALOR_VER_TODO = "todo";
export function cuerpoDesdeQuery(c, guardado = null) {
  if (String(c ?? "").trim().toLowerCase() === VALOR_VER_TODO) return { cuerpo: null, verTodo: true, elegir: false };
  const cuerpo = normalizarForma(c) || normalizarForma(guardado);
  return { cuerpo, verTodo: false, elegir: !cuerpo };
}

// ── Quiz de 3 preguntas (spec: quiz_descubre_tu_cuerpo). `suma` con ids guardados. ──
export const QUIZ = [
  {
    id: "q1",
    texto: "Frente al espejo, ¿qué es más ancho?",
    opciones: [
      { texto: "Mis caderas", suma: { pera: 2 } },
      { texto: "Mis hombros o busto", suma: { triangulo_invertido: 2, manzana: 1 } },
      { texto: "Son parecidos", suma: { reloj: 1, rectangulo: 1 } },
    ],
  },
  {
    id: "q2",
    texto: "¿Tu cintura se marca?",
    opciones: [
      { texto: "Sí, bastante", suma: { reloj: 2, pera: 1 } },
      { texto: "Un poco", suma: { rectangulo: 1, triangulo_invertido: 1 } },
      { texto: "Casi no", suma: { manzana: 2, rectangulo: 1 } },
    ],
  },
  {
    id: "q3",
    texto: "¿Dónde sientes que se acumula más volumen?",
    opciones: [
      { texto: "Caderas y muslos", suma: { pera: 2 } },
      { texto: "Abdomen", suma: { manzana: 2 } },
      { texto: "Busto y espalda", suma: { triangulo_invertido: 2 } },
      { texto: "Parejo en todo el cuerpo", suma: { reloj: 1, rectangulo: 2 } },
    ],
  },
];

// Desempate de la spec: reloj de arena > pera > manzana > rectángulo > triángulo invertido.
export const ORDEN_DESEMPATE = ["reloj", "pera", "manzana", "rectangulo", "triangulo_invertido"];

// Puntos por cuerpo según las respuestas (índice de opción por pregunta; null/undefined = sin responder).
export function puntosQuiz(respuestas = []) {
  const puntos = Object.fromEntries(ORDEN_DESEMPATE.map((id) => [id, 0]));
  QUIZ.forEach((pregunta, i) => {
    const opcion = pregunta.opciones[respuestas[i]];
    if (!opcion) return;
    Object.entries(opcion.suma).forEach(([id, n]) => { puntos[id] += n; });
  });
  return puntos;
}

// Cuerpo ganador; empate → el primero de ORDEN_DESEMPATE. Sin ningún punto → null.
export function resultadoQuiz(respuestas = []) {
  const puntos = puntosQuiz(respuestas);
  const maximo = Math.max(...Object.values(puntos));
  if (maximo <= 0) return null;
  return ORDEN_DESEMPATE.find((id) => puntos[id] === maximo);
}

// ── Prendas ──
const idealPara = (p, cuerpo) => Array.isArray(p?.idealPara) && p.idealPara.includes(cuerpo);
export const esIdealPara = idealPara;

// Primero las que tienen foto en ese cuerpo, luego las "Ideal para" ese cuerpo, luego el resto.
// Dentro de cada grupo se respeta el orden recibido. Sin cuerpo → mismo orden. Devuelve copia.
export function ordenarParaCuerpo(prendas = [], cuerpo = null) {
  if (!cuerpo) return [...prendas];
  const grupo = (p) => (tieneFotoForma(p, cuerpo) ? 0 : idealPara(p, cuerpo) ? 1 : 2);
  return prendas.map((p, i) => ({ p, i, g: grupo(p) })).sort((a, b) => a.g - b.g || a.i - b.i).map((x) => x.p);
}

// Prendas del showroom: filtradas por categoría (mismos ids que el catálogo) y ordenadas para el cuerpo.
export const prendasShowroom = (prendas = [], cat = "", cuerpo = null, ahora = Date.now()) =>
  ordenarParaCuerpo(prendas.filter((p) => coincideCategoria(p, cat, ahora)), cuerpo);

// Índice con vuelta: desde el último, siguiente = primero; desde el primero, anterior = último. Lista vacía → 0.
export function indiceCircular(indice, paso, total) {
  if (!(total > 0)) return 0;
  const base = Number.isInteger(indice) ? indice : 0;
  return (((base + paso) % total) + total) % total;
}

// Riel de cuerpos del celular: orden de la maqueta y etiqueta corta (cabe en 64 px). [{ id, etiqueta }]
const ETIQUETA_RIEL = { reloj: "Reloj", pera: "Pera", manzana: "Manzana", rectangulo: "Rectáng.", triangulo_invertido: "Triáng." };
// Riel del celular: nombre completo, sin abreviar (máx. 2 líneas). etiquetaCorta queda para el botón "Probador".
const NOMBRE_RIEL = { reloj: "Reloj de arena", pera: "Pera", manzana: "Manzana", rectangulo: "Rectángulo", triangulo_invertido: "Triángulo invertido" };
export const CUERPOS_RIEL = ["reloj", "pera", "manzana", "rectangulo", "triangulo_invertido"].map((id) => ({ id, etiqueta: NOMBRE_RIEL[id] }));
export const etiquetaCorta = (id) => ETIQUETA_RIEL[id] || "";

// Puntos de posición bajo el escenario: como mucho `maximo` puntos, ventana centrada en la prenda actual
// y pegada a los bordes al principio y al final. Devuelve { desde, hasta } (hasta exclusivo). Lista vacía → { 0, 0 }.
export function ventanaPuntos(indice, total, maximo = 7) {
  if (!(total > 0) || !(maximo > 0)) return { desde: 0, hasta: 0 };
  const largo = Math.min(total, Math.floor(maximo));
  const actual = Math.min(Math.max(Number.isInteger(indice) ? indice : 0, 0), total - 1);
  const desde = Math.min(Math.max(actual - Math.floor(largo / 2), 0), total - largo);
  return { desde, hasta: desde + largo };
}

// Posición de la prenda pedida (?p=); si no está en la lista, la primera.
export function indiceDePrenda(lista = [], id) {
  const i = lista.findIndex((p) => p.id === id);
  return i === -1 ? 0 : i;
}

// "Te resalta": lista de la spec para ese cuerpo + nota propia de la prenda (prenda.notaHorma[cuerpo]) al final.
export function teResaltaPara(cuerpo, prenda = null) {
  const base = cuerpoPorId(cuerpo)?.teResalta || [];
  const nota = prenda?.notaHorma?.[cuerpo];
  return typeof nota === "string" && nota.trim() ? [...base, nota.trim()] : [...base];
}

// Medidas de la prenda en esa talla: [{ id, texto, valor }] solo de los campos llenos. Sin datos → [].
export function medidasDeTalla(prenda, talla) {
  if (!TALLAS_MEDIDAS.includes(talla)) return [];
  const fila = prenda?.medidas?.[talla];
  if (!fila) return [];
  return CAMPOS_MEDIDA
    .filter(({ id }) => Number(fila[id]) > 0)
    .map(({ id, texto }) => ({ id, texto, valor: Number(fila[id]) }));
}

// ── WhatsApp (spec: mensaje_whatsapp, sin emoji) ──
// Enlace absoluto a la ficha: origen + "/" + hash ("https://curvyvup.com/#/p/abc").
export const enlaceAbsoluto = (origen, hash) => `${String(origen || "").replace(/\/+$/, "")}/${hash}`;

// Con talla: plantilla principal. Sin talla: plantilla_sin_talla. Sin cuerpo: se omite la frase del cuerpo.
export function mensajeShowroom({ prenda, talla = "", cuerpo = null, enlace = "" }) {
  const nombre = nombreDe(prenda);
  const precio = fmt(precioEfectivo(prenda));
  const tipo = nombreCuerpo(cuerpo);
  const cola = enlace ? `\n${enlace}` : "";
  if (talla) {
    const frase = tipo ? ` Mi tipo de cuerpo es *${tipo}*.` : "";
    return `Hola Curvy, vi en el showroom *${nombre}* (${precio}) y la quiero en talla *${talla}*.${frase} ¿Está disponible?${cola}`;
  }
  const frase = tipo ? ` Soy tipo *${tipo}*, ¿me ayudas a elegir la talla?` : " ¿Me ayudas a elegir la talla?";
  return `Hola Curvy, me gustó *${nombre}* (${precio}).${frase}${cola}`;
}

// Celular (pedido de Lau, 5-dic-2026): enlace fijo al probador en curvyvup.web.app con cuerpo y prenda.
export const URL_TIENDA = "https://curvyvup.web.app";
export function enlaceProbador({ prenda, cuerpo = null }) {
  const c = formaPorId(cuerpo)?.idSpec;
  return `${URL_TIENDA}/#/showroom?${c ? `c=${c}&` : ""}p=${encodeURIComponent(prenda.id)}`;
}

// WhatsApp del probador en celular: con talla, texto exacto pedido; sin talla, el mensaje de siempre con 🤍.
export function mensajeShowroomMovil({ prenda, talla = "", cuerpo = null }) {
  const nombre = nombreDe(prenda);
  const precio = fmt(precioEfectivo(prenda));
  const tipo = nombreCuerpo(cuerpo);
  const enlace = `
${enlaceProbador({ prenda, cuerpo })}`;
  if (talla) {
    const frase = tipo ? ` Soy tipo *${tipo}*,` : "";
    return `Hola Curvy 🤍 Me gustó *${nombre}* (${precio}) en talla *${talla}*.${frase} ${tipo ? "¿está" : "¿Está"} disponible?${enlace}`;
  }
  const frase = tipo ? ` Soy tipo *${tipo}*, ¿me ayudas a elegir la talla?` : " ¿Me ayudas a elegir la talla?";
  return `Hola Curvy 🤍 Me gustó *${nombre}* (${precio}).${frase}${enlace}`;
}

// Talla agotada: "¿Te avisamos cuando llegue?".
export const mensajeAvisame = ({ prenda, talla, enlace = "" }) =>
  `Hola Curvy, me gustó *${nombreDe(prenda)}* en talla *${talla}* pero está agotada. ¿Me avisan cuando llegue?${enlace ? `\n${enlace}` : ""}`;

// Prenda sin foto en ese cuerpo: "Pídenos una foto".
// Celular (pedido de Lau, 5-dic-2026): texto exacto, con 🤍 y la talla en blanco para que la clienta la llene.
export function mensajePedirFotoMovil({ prenda, cuerpo }) {
  return `Hola Curvy 🤍 Quiero ver *${nombreDe(prenda)}* en cuerpo tipo *${nombreCuerpo(cuerpo)}*, talla ___`;
}

export function mensajePedirFoto({ prenda, cuerpo = null, enlace = "" }) {
  const tipo = nombreCuerpo(cuerpo);
  const enCuerpo = tipo ? ` en un cuerpo tipo *${tipo}*` : " puesta";
  return `Hola Curvy, quiero ver *${nombreDe(prenda)}*${enCuerpo}. ¿Me mandan una foto?${enlace ? `\n${enlace}` : ""}`;
}

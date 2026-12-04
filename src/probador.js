// Probador por forma de cuerpo: constantes y ayudas compartidas entre el panel
// (Inventario), la ficha (CatalogoPublico) y el showroom (#/showroom). Ver PROBADOR.md.

// Orden fijo: es el orden en que se muestran el selector, los chips y el panel.
// `id` es el que se guarda en Firestore (fotosForma/{prendaId}_{id}, idealPara, formasConFoto):
// "pera", "reloj" y "manzana" ya tienen datos guardados, no se cambian.
// `idSpec` es el id de docs/showroom-spec.json (enlaces ?c=, siluetas, imágenes de public/showroom/cuerpos/).
export const FORMAS = [
  { id: "pera",                idSpec: "pera",                nombre: "Pera",                texto: "Más cadera que busto" },
  { id: "reloj",               idSpec: "reloj_arena",         nombre: "Reloj de arena",      texto: "Cintura marcada" },
  { id: "manzana",             idSpec: "manzana",             nombre: "Manzana",             texto: "Volumen en el abdomen" },
  { id: "rectangulo",          idSpec: "rectangulo",          nombre: "Rectángulo",          texto: "Hombros, cintura y cadera parejos" },
  { id: "triangulo_invertido", idSpec: "triangulo_invertido", nombre: "Triángulo invertido", texto: "Hombros más anchos que la cadera" },
];
export const IDS_FORMAS = FORMAS.map((f) => f.id);
export const formaPorId = (id) => FORMAS.find((f) => f.id === id) || null;

// Id guardado a partir de cualquier forma de escribirlo: "reloj", "reloj_arena", "Reloj-Arena",
// "triangulo invertido". Desconocido o vacío → null.
export const normalizarForma = (valor) => {
  const limpio = String(valor ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!limpio) return null;
  return FORMAS.find((f) => f.id === limpio || f.idSpec === limpio)?.id || null;
};

export const TALLAS_MEDIDAS = ["S", "M", "L", "XL", "2XL", "3XL", "4XL"];
export const CAMPOS_MEDIDA = [
  { id: "busto",   texto: "Busto" },
  { id: "cintura", texto: "Cintura" },
  { id: "cadera",  texto: "Cadera" },
  { id: "largo",   texto: "Largo" },
];

// Una foto por documento (límite de 1 MiB de Firestore): fotosForma/{prendaId}_{forma}.
export const COLECCION_FOTOS_FORMA = "fotosForma";
export const idFotoForma = (prendaId, forma) => `${prendaId}_${forma}`;

// Fotos del probador: 900 px de ancho y ~150 KB.
export const ANCHO_FOTO_PROBADOR = 900;
export const LIMITE_KB_FOTO_PROBADOR = 150;

// Deja solo números > 0 y quita las tallas vacías. Devuelve {} si no hay nada.
export const limpiarMedidas = (medidas) => {
  const limpio = {};
  TALLAS_MEDIDAS.forEach((t) => {
    const fila = {};
    CAMPOS_MEDIDA.forEach(({ id }) => {
      const n = Number(medidas?.[t]?.[id]);
      if (Number.isFinite(n) && n > 0) fila[id] = n;
    });
    if (Object.keys(fila).length > 0) limpio[t] = fila;
  });
  return limpio;
};

export const limpiarIdealPara = (lista) =>
  IDS_FORMAS.filter((id) => Array.isArray(lista) && lista.includes(id));

// La prenda guarda qué formas ya tienen foto (lo mantiene el panel), así la
// tienda sabe qué mostrar sin descargar ninguna foto. Lista en el orden de FORMAS.
export const formasConFotoDe = (p) =>
  Array.isArray(p?.formasConFoto) ? IDS_FORMAS.filter((id) => p.formasConFoto.includes(id)) : [];

export const tieneFotoForma = (p, forma) => formasConFotoDe(p).includes(forma);

// Hay probador = la prenda tiene al menos una foto de forma.
export const tieneProbador = (p) => formasConFotoDe(p).length > 0;

export const tieneMedidas = (p) =>
  TALLAS_MEDIDAS.some((t) => p?.medidas?.[t] && Object.keys(p.medidas[t]).length > 0);

// Forma elegida por la clienta: se recuerda en este navegador (ficha, catálogo y showroom).
// Clave actual "curvy_cuerpo"; la vieja "curvy_forma" se lee una vez y se pasa a la nueva.
export const CLAVE_CUERPO = "curvy_cuerpo";
const CLAVE_FORMA_VIEJA = "curvy_forma";
const storagePorDefecto = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};
export const leerFormaGuardada = (storage = storagePorDefecto()) => {
  try {
    const actual = normalizarForma(storage?.getItem(CLAVE_CUERPO));
    if (actual) return actual;
    const vieja = normalizarForma(storage?.getItem(CLAVE_FORMA_VIEJA));
    if (vieja) {
      storage.setItem(CLAVE_CUERPO, vieja);
      storage.removeItem(CLAVE_FORMA_VIEJA);
    }
    return vieja;
  } catch { return null; }
};
export const guardarForma = (forma, storage = storagePorDefecto()) => {
  try {
    const id = normalizarForma(forma);
    if (id) storage?.setItem(CLAVE_CUERPO, id);
    else storage?.removeItem(CLAVE_CUERPO);
  } catch { /* navegador sin almacenamiento: no se recuerda, no pasa nada */ }
};

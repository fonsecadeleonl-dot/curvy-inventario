// Fotos de la prenda en cada cuerpo (fotosForma/{prendaId}_{forma}, base64, una por documento).
// Se piden una a una y quedan en memoria mientras la clienta navega (ficha y showroom comparten caché).
import { db } from "../../firebase";
import { doc, getDoc } from "firebase/firestore";
import { COLECCION_FOTOS_FORMA, idFotoForma } from "../../probador.js";

const pedidas = new Map();   // clave → Promise<src | null>
const listas = new Map();    // clave → src | null, ya resueltas (lectura sin esperar)

const precargar = (src) => new Promise((ok) => {
  const img = new Image();
  img.onload = img.onerror = () => ok(src);
  img.src = src;
});

// Promise con la foto (data URL) ya decodificada por el navegador, o null si no existe.
export function cargarFotoCuerpo(prendaId, forma) {
  const clave = idFotoForma(prendaId, forma);
  if (!pedidas.has(clave)) {
    pedidas.set(clave, getDoc(doc(db, COLECCION_FOTOS_FORMA, clave))
      .then((s) => (s.exists() && s.data().foto ? precargar(s.data().foto) : null))
      .then((src) => { listas.set(clave, src); return src; })
      .catch(() => { pedidas.delete(clave); return null; }));
  }
  return pedidas.get(clave);
}

// undefined = aún no se sabe; null = no hay foto; string = foto lista.
export const fotoCuerpoLista = (prendaId, forma) => listas.get(idFotoForma(prendaId, forma));

// Hooks del showroom (navegador + Firestore). La lógica pura vive en logica.js.
import { useEffect, useState, useSyncExternalStore } from "react";
import { db } from "../../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { cargarFotoCuerpo, fotoCuerpoLista } from "./fotosCuerpo.js";

// ── Celular / escritorio (mismo corte que los headers de la tienda) ──
const CONSULTA_MOVIL = "(max-width: 768px)";
const suscribirMovil = (fn) => {
  const mq = window.matchMedia(CONSULTA_MOVIL);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};
const leerMovil = () => window.matchMedia(CONSULTA_MOVIL).matches;
export const useEsMovil = () => useSyncExternalStore(suscribirMovil, leerMovil, () => false);

// ── ¿Existe una imagen de public/? (escenario, modelos base). Se prueba una vez por ruta. ──
const existencia = new Map(); // src → Promise<boolean>
const resueltas = new Map();  // src → boolean
function probarImagen(src) {
  if (!existencia.has(src)) {
    existencia.set(src, new Promise((ok) => {
      const img = new Image();
      img.onload = () => ok(img.naturalWidth > 0);
      img.onerror = () => ok(false);
      img.src = src;
    }).then((si) => { resueltas.set(src, si); return si; }));
  }
  return existencia.get(src);
}

// true cuando la imagen cargó; false mientras se prueba o si no existe (se usa el respaldo).
export function useImagenExiste(src) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    if (!src || resueltas.has(src)) return undefined;
    let vigente = true;
    probarImagen(src).then(() => { if (vigente) setVersion((v) => v + 1); });
    return () => { vigente = false; };
  }, [src]);
  return Boolean(src) && resueltas.get(src) === true;
}

// ── Foto de la prenda en un cuerpo ──
// { estado: "sin" | "cargando" | "lista", src }. Sin cuerpo o sin foto marcada → "sin" (no se pide nada).
export function useFotoCuerpo(prendaId, cuerpo, marcada) {
  const pedir = Boolean(prendaId && cuerpo && marcada);
  const [, setVersion] = useState(0);
  const lista = pedir ? fotoCuerpoLista(prendaId, cuerpo) : null;

  useEffect(() => {
    if (!pedir || fotoCuerpoLista(prendaId, cuerpo) !== undefined) return undefined;
    let vigente = true;
    cargarFotoCuerpo(prendaId, cuerpo).then(() => { if (vigente) setVersion((v) => v + 1); });
    return () => { vigente = false; };
  }, [pedir, prendaId, cuerpo]);

  if (!pedir) return { estado: "sin", src: null };
  if (lista === undefined) return { estado: "cargando", src: null };
  return lista ? { estado: "lista", src: lista } : { estado: "sin", src: null };
}

// ── Reseñas reales (colección "resenas", la misma de la ficha). null mientras carga o si falla. ──
const resenasPedidas = new Map(); // prendaId → Promise<{ promedio, cantidad }>
const resenasListas = new Map();
function cargarResenas(prendaId) {
  if (!resenasPedidas.has(prendaId)) {
    resenasPedidas.set(prendaId, getDocs(query(collection(db, "resenas"), where("prendaId", "==", prendaId)))
      .then((snap) => {
        const estrellas = snap.docs.map((d) => Number(d.data().estrellas) || 0).filter((n) => n > 0);
        const cantidad = estrellas.length;
        const res = { cantidad, promedio: cantidad ? estrellas.reduce((s, n) => s + n, 0) / cantidad : 0 };
        resenasListas.set(prendaId, res);
        return res;
      })
      .catch(() => { resenasPedidas.delete(prendaId); return null; }));
  }
  return resenasPedidas.get(prendaId);
}

export function useResenas(prendaId) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    if (!prendaId || resenasListas.has(prendaId)) return undefined;
    let vigente = true;
    cargarResenas(prendaId).then(() => { if (vigente) setVersion((v) => v + 1); });
    return () => { vigente = false; };
  }, [prendaId]);
  return prendaId ? resenasListas.get(prendaId) || null : null;
}

// ── Bandera de una sola vez en localStorage (pista "Desliza para ver otra prenda") ──
export function leerBandera(clave) {
  try { return globalThis.localStorage?.getItem(clave) === "1"; } catch { return true; }
}
export function marcarBandera(clave) {
  try { globalThis.localStorage?.setItem(clave, "1"); } catch { /* sin almacenamiento: la pista vuelve a salir */ }
}

import { useEffect, useMemo, useState } from "react";
import { parseHash } from "./rutas.js";

// Cada navegación interna guarda su posición en history.state.curvyPaso; así volver() sabe
// si hay una página propia atrás (history.back) o si la clienta entró directo por un enlace.
const pasoActual = () => Number(window.history.state?.curvyPaso) || 0;

// Posición de scroll por entrada del historial (sessionStorage, clave paso + hash). Atrás/adelante vuelve a
// donde estaba la clienta; una navegación nueva arranca arriba. Modo privado sin sessionStorage → siempre arriba.
const PREFIJO_SCROLL = "curvy_scroll:";
const claveScroll = () => `${PREFIJO_SCROLL}${pasoActual()}|${window.location.hash}`;
const sesion = () => {
  try { return window.sessionStorage ?? null; } catch { return null; }
};
const leerScroll = () => {
  try { return Number(sesion()?.getItem(claveScroll())) || 0; } catch { return 0; }
};

// Guarda el scroll actual en la entrada actual del historial (Tienda.jsx lo llama al desplazarse).
export function guardarScroll() {
  try { sesion()?.setItem(claveScroll(), String(Math.round(window.scrollY))); } catch { /* modo privado o cuota llena */ }
}

// Destino de scroll de la página actual: lo guardado si se llegó con atrás/adelante (o recargando), null si
// fue una navegación nueva. Se lee en el momento del popstate, antes de que la página nueva mueva el scroll.
let scrollDestino = typeof window === "undefined" ? null : leerScroll();
export const scrollDeHistorial = () => scrollDestino;

// Navega a un hash ("#/catalogo?cat=blusa"; usar construirHash). Por defecto cada llamada = nueva
// entrada en el historial (el botón atrás del celular funciona). Con { reemplazar: true } cambia el
// hash sin nueva entrada: para filtros (talla, precio, orden) que no deben llenar el historial.
export function navegar(destino, { reemplazar = false } = {}) {
  if (window.location.hash === destino) {
    if (!reemplazar) window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (reemplazar) window.history.replaceState(window.history.state, "", destino);
  else {
    guardarScroll();
    window.history.pushState({ curvyPaso: pasoActual() + 1 }, "", destino);
    try { sesion()?.removeItem(claveScroll()); } catch { /* sin sessionStorage */ }
    scrollDestino = null;
  }
  // pushState/replaceState no disparan hashchange; se avisa a mano para que useRuta se entere.
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// Igual que el botón atrás; si la clienta entró directo (sin página propia atrás), va a `respaldo`.
export function volver(respaldo = "#/") {
  if (pasoActual() > 0) window.history.back();
  else navegar(respaldo);
}

// Ruta actual { nombre, params, query }; se actualiza con atrás/adelante y con navegar().
export function useRuta() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const alCambiar = (e) => {
      if (e.type === "popstate") scrollDestino = leerScroll();
      setHash(window.location.hash);
    };
    window.addEventListener("hashchange", alCambiar);
    window.addEventListener("popstate", alCambiar);
    return () => {
      window.removeEventListener("hashchange", alCambiar);
      window.removeEventListener("popstate", alCambiar);
    };
  }, []);
  return useMemo(() => parseHash(hash), [hash]);
}

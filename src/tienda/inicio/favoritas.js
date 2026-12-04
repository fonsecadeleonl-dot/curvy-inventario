// Favoritas de la clienta (♡ de la tarjeta): lista de ids en localStorage "curvy_favoritas".
// Puras + persistencia con try/catch (modo privado, cuota llena, JSON corrupto → [] / false).
// useFavoritas() comparte la lista entre todas las tarjetas sin Provider.

import { useSyncExternalStore } from "react";

export const CLAVE_FAVORITAS = "curvy_favoritas";

const storagePorDefecto = () => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};

export function cargarFavoritas(storage = storagePorDefecto()) {
  try {
    const crudo = storage?.getItem(CLAVE_FAVORITAS);
    if (!crudo) return [];
    const datos = JSON.parse(crudo);
    return Array.isArray(datos) ? [...new Set(datos.filter((id) => typeof id === "string" && id))] : [];
  } catch {
    return [];
  }
}

export function guardarFavoritas(lista, storage = storagePorDefecto()) {
  try {
    if (!storage) return false;
    storage.setItem(CLAVE_FAVORITAS, JSON.stringify(lista));
    return true;
  } catch {
    return false;
  }
}

// Agrega el id si no está; lo quita si ya está. Sin id → lista igual.
export function alternarFavorita(lista, id) {
  if (!id) return lista;
  return lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
}

// Prendas guardadas como favoritas, en el orden de `prendas`. Ids que ya no están en la lista se ignoran.
export function prendasFavoritas(prendas = [], ids = []) {
  const elegidas = new Set(ids);
  return prendas.filter((p) => elegidas.has(p?.id));
}

// ── Store compartido para React ──
let actual = null;
const oyentes = new Set();
const leer = () => (actual ??= cargarFavoritas());
const suscribir = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };

export function useFavoritas() {
  const lista = useSyncExternalStore(suscribir, leer, leer);
  const alternar = (id) => {
    actual = alternarFavorita(leer(), id);
    guardarFavoritas(actual);
    oyentes.forEach((fn) => fn());
  };
  return { favoritas: lista, esFavorita: (id) => lista.includes(id), alternar };
}

import { useEffect } from "react";

export const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Ventana modal (menú, hoja de filtros, compra rápida). Mientras `abierto`:
// foco adentro al abrir (`inicial` = selector preferido dentro del panel; si no, el primer enfocable),
// Esc llama a onCerrar, Tab y Shift+Tab no se salen del panel, la página de atrás no se desplaza.
// Al cerrar devuelve el foco a donde estaba. `onCerrar` debe ser estable (useCallback).
export function useDialogo(ref, { abierto = true, onCerrar, inicial = "" } = {}) {
  useEffect(() => {
    if (!abierto) return undefined;
    const anterior = document.activeElement;
    const panel = ref.current;
    ((inicial && panel?.querySelector(inicial)) || panel?.querySelector(ENFOCABLES))?.focus();

    const alTeclear = (e) => {
      if (e.key === "Escape") { onCerrar?.(); return; }
      if (e.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll(ENFOCABLES)];
      if (!items.length) return;
      const primero = items[0];
      const ultimo = items[items.length - 1];
      if (!panel.contains(document.activeElement)) { e.preventDefault(); primero.focus(); }
      else if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    };
    document.addEventListener("keydown", alTeclear);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflowAnterior;
      if (anterior?.isConnected) anterior.focus?.();
    };
  }, [ref, abierto, onCerrar, inicial]);
}

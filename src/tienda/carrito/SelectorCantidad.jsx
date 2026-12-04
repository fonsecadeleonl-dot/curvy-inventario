// Cápsula "− n +" (compra rápida y carrito). No baja de 1: para quitar la línea está "Quitar".
// `max` = tope por stock; Infinity si no se conoce. Estilos: ESTILOS_SELECTOR_CANTIDAD (carrito/estilos.js), una vez por pantalla.
export default function SelectorCantidad({ valor, max = Infinity, onCambiar, etiqueta }) {
  return (
    <div className="selector-cantidad" role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => onCambiar(valor - 1)} disabled={valor <= 1} aria-label="Quitar una">−</button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => onCambiar(valor + 1)} disabled={valor >= max} aria-label="Agregar una">+</button>
    </div>
  );
}

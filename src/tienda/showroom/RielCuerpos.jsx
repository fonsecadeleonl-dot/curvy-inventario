import { CUERPOS_RIEL, nombreCuerpo } from "./logica.js";
import { formaPorId } from "../../probador.js";
import { SiluetaCuerpo } from "../inicio/siluetas/Siluetas.jsx";

// Riel flotante izquierdo del celular: los 5 tipos de cuerpo (las categorías ya están arriba).
// Un toque cambia el cuerpo al instante (onElegir(id), sin nueva entrada en el historial).
export default function RielCuerpos({ actual, onElegir }) {
  return (
    <nav className="sr-riel" aria-label="Tipo de cuerpo">
      {CUERPOS_RIEL.map((c) => {
        const activo = c.id === actual;
        return (
          <button key={c.id} type="button" className={`sr-riel__cuerpo${activo ? " sr-riel__cuerpo--activo" : ""}`}
            aria-pressed={activo} aria-label={`Ver en cuerpo ${nombreCuerpo(c.id)}`} onClick={() => onElegir(c.id)}>
            <span className="sr-riel__figura" aria-hidden="true"><SiluetaCuerpo cuerpo={formaPorId(c.id)?.idSpec} alto={30} /></span>
            <span className="sr-riel__nombre" aria-hidden="true">{c.etiqueta}</span>
          </button>
        );
      })}
    </nav>
  );
}

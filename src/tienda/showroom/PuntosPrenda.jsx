import { nombreDe } from "../../utils.jsx";
import { ventanaPuntos } from "./logica.js";

// Puntos de posición sobre la barra inferior del celular (máximo 7, ventana alrededor de la prenda actual).
// Cada punto lleva a su prenda (también sirve para volver atrás sin deslizar).
export default function PuntosPrenda({ lista, indice, onElegir }) {
  const { desde, hasta } = ventanaPuntos(indice, lista.length);
  if (hasta - desde < 2) return null;
  return (
    <nav className="sr-puntos" aria-label={`Prenda ${indice + 1} de ${lista.length}`}>
      {lista.slice(desde, hasta).map((p, i) => {
        const activa = desde + i === indice;
        return (
          <button key={p.id} type="button" className={`sr-puntos__punto${activa ? " sr-puntos__punto--activo" : ""}`}
            aria-current={activa} aria-label={`${nombreDe(p)}, prenda ${desde + i + 1} de ${lista.length}`} onClick={() => onElegir(p)}>
            <span />
          </button>
        );
      })}
    </nav>
  );
}

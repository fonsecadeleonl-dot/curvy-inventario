import { RUTAS, construirHash } from "../lib/rutas.js";

// Círculos de categoría (spec home.orden_de_secciones[1]): tarjeta Silk claro que sube sobre el borde
// del slider. Celular: 4 visibles a la vez, el resto deslizando con scroll-snap. Escritorio: 6 en fila.
// items de logicaInicio.categoriasCirculos.
export default function CategoriasCirculos({ items, navegar }) {
  if (!items.length) return null;
  return (
    <nav className="categorias-circ" aria-label="Categorías">
      <ul className="categorias-circ__fila">
        {items.map(({ nombre, cat, imagen }) => {
          const hash = construirHash(RUTAS.catalogo, {}, { cat });
          return (
            <li key={`${nombre}-${cat}`} className="categorias-circ__item">
              <a href={hash} className="categorias-circ__enlace" onClick={(e) => { e.preventDefault(); navegar(hash); }}>
                <span className="categorias-circ__circulo">
                  {imagen && <img src={imagen} alt="" width="160" height="160" loading="lazy" decoding="async" />}
                </span>
                <span className="categorias-circ__nombre">{nombre}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

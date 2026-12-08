import { RUTAS, construirHash } from "../lib/rutas.js";
import { useMedia, MEDIA_ESCRITORIO } from "../lib/useMedia.js";
import CategoriasBarra from "./CategoriasBarra.jsx";

// Círculos de categoría (spec home.orden_de_secciones[1]): tarjeta Silk claro que sube sobre el borde
// del slider. Celular: 4 visibles a la vez, el resto deslizando con scroll-snap. Escritorio: 6 en fila.
// items de logicaInicio.categoriasCirculos. Escritorio (1024px+, inicio.css): sin tarjeta, todas en una fila
// repartidas en partes iguales, círculos de 180px con foto de modelo (fotoModelo; si no hay, la imagen del admin).
export default function CategoriasCirculos({ items, navegar }) {
  const escritorio = useMedia(MEDIA_ESCRITORIO);
  if (!items.length) return null;
  // Escritorio (8-dic-2026): barra de vidrio deslizable sobre la portada (CategoriasBarra.jsx).
  if (escritorio) return <CategoriasBarra items={items} navegar={navegar} />;
  return (
    <nav className="categorias-circ" aria-label="Categorías">
      <ul className="categorias-circ__fila" style={{ "--n-cat": items.length }}>
        {items.map(({ nombre, cat, imagen }) => {
          const src = imagen;
          const hash = construirHash(RUTAS.catalogo, {}, { cat });
          return (
            <li key={`${nombre}-${cat}`} className="categorias-circ__item">
              <a href={hash} className="categorias-circ__enlace" onClick={(e) => { e.preventDefault(); navegar(hash); }}>
                <span className="categorias-circ__circulo">
                  {src && <img src={src} alt="" width="180" height="180" loading="lazy" decoding="async" />}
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

import { RUTAS, construirHash } from "../lib/rutas.js";
import TarjetaProducto from "./TarjetaProducto.jsx";
import { IconoCorazon } from "../iconos.jsx";

// "Lo más nuevo" (spec home.orden_de_secciones[4]): carrusel horizontal de 6 en celular, 4 en fila en escritorio.
export default function SeccionNovedades({ prendas, navegar }) {
  if (!prendas.length) return null;
  const hashTodo = construirHash(RUTAS.catalogo, {}, { cat: "nuevo" });
  return (
    <section className="seccion-home" aria-labelledby="novedades-titulo">
      <div className="seccion-home__cabeza">
        <h2 id="novedades-titulo" className="titulo-seccion">Lo más nuevo<span className="titulo-seccion__corazon"><IconoCorazon size={34} /></span></h2>
        <a href={hashTodo} className="seccion-home__ver" onClick={(e) => { e.preventDefault(); navegar(hashTodo); }}>
          Ver todo <span aria-hidden="true">→</span>
        </a>
      </div>
      <ul className="novedades-carrusel" aria-label="Lo más nuevo">
        {prendas.map((p, idx) => (
          <li key={p.id} className={idx >= 4 ? "novedades-carrusel__item novedades-carrusel__item--movil" : "novedades-carrusel__item"}>
            <TarjetaProducto prenda={p} navegar={navegar} />
          </li>
        ))}
      </ul>
    </section>
  );
}

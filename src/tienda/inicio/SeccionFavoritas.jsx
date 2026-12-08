import { RUTAS, construirHash } from "../lib/rutas.js";
import TarjetaProducto from "./TarjetaProducto.jsx";
import { IconoCorazon } from "../iconos.jsx";

// "Nuestras favoritas" (spec home.orden_de_secciones[3]): 4 prendas, 2x2 en celular y 4x1 en escritorio.
export default function SeccionFavoritas({ prendas, navegar }) {
  if (!prendas.length) return null;
  const hashTodas = construirHash(RUTAS.catalogo);
  return (
    <section className="seccion-home" aria-labelledby="favoritas-titulo">
      <div className="seccion-home__cabeza">
        <h2 id="favoritas-titulo" className="titulo-seccion">
          Nuestras Favoritas<span className="titulo-seccion__corazon"><IconoCorazon size={34} /></span>
        </h2>
        <a href={hashTodas} className="seccion-home__ver" onClick={(e) => { e.preventDefault(); navegar(hashTodas); }}>
          Ver todas <span aria-hidden="true">→</span>
        </a>
      </div>
      <div className="favoritas-grilla">
        {prendas.map((p) => <TarjetaProducto key={p.id} prenda={p} navegar={navegar} />)}
      </div>
    </section>
  );
}

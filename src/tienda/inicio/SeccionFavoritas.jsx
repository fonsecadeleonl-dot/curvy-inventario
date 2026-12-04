import { RUTAS, construirHash } from "../lib/rutas.js";
import TarjetaProducto from "./TarjetaProducto.jsx";

// Subrayado manuscrito Cashmere bajo el título (firma de sección).
export const SubrayadoManuscrito = () => (
  <svg className="titulo-seccion__subrayado" viewBox="0 0 220 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M3 11C52 4 120 2 178 6c14 1 26 3 38 6M168 3c10 2 22 6 30 11" fill="none" stroke="var(--c-cashmere)" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

// "Nuestras favoritas" (spec home.orden_de_secciones[3]): 4 prendas, 2x2 en celular y 4x1 en escritorio.
export default function SeccionFavoritas({ prendas, navegar }) {
  if (!prendas.length) return null;
  const hashTodas = construirHash(RUTAS.catalogo);
  return (
    <section className="seccion-home" aria-labelledby="favoritas-titulo">
      <div className="seccion-home__cabeza">
        <h2 id="favoritas-titulo" className="titulo-seccion">
          Nuestras Favoritas
          <SubrayadoManuscrito />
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

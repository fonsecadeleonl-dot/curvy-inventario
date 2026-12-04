import { useMemo } from "react";
import { RUTAS, construirHash } from "../lib/rutas.js";
import GrillaProductos from "../catalogo/GrillaProductos.jsx";
import { prendasNovedades } from "../catalogo/filtros.js";
import { DIAS_NUEVO, tieneImagen } from "../lib/prenda.js";

// #/novedades — Prendas de los últimos 30 días, más nuevas primero. Si no llegó nada, las 12 más recientes.
export default function PaginaNovedades({ prendas, navegar }) {
  const { prendas: lista, sonRecientes } = useMemo(() => prendasNovedades(prendas.filter(tieneImagen)), [prendas]);
  const irACatalogo = (e) => {
    e.preventDefault();
    navegar(e.currentTarget.getAttribute("href"));
  };

  return (
    <div className="pagina-novedades">
      <header className="novedades-encabezado">
        <h1>Novedades</h1>
        <p>{sonRecientes ? `Lo que llegó en los últimos ${DIAS_NUEVO} días` : "Lo más reciente de la tienda"}</p>
      </header>
      {lista.length > 0 && <GrillaProductos prendas={lista} navegar={navegar} />}
      <div className="novedades-pie">
        <a href={construirHash(RUTAS.catalogo)} onClick={irACatalogo} className="btn btn--secundario">Ver todo el catálogo</a>
      </div>
      <style>{`
        .pagina-novedades { font-family: var(--font-text); color: var(--c-wood); }
        .novedades-encabezado { padding: 24px 16px 16px; text-align: center; }
        .novedades-encabezado h1 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 32px; line-height: 1.1; color: var(--c-wood); }
        .novedades-encabezado p { margin: 6px 0 0; font-size: 15px; color: var(--c-wood-suave); }
        .novedades-pie { display: flex; justify-content: center; padding: 24px 16px 32px; }
        .novedades-pie .btn { text-decoration: none; }
      `}</style>
    </div>
  );
}

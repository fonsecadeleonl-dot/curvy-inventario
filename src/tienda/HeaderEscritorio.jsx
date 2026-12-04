import Logo from "./Logo.jsx";
import { IconoBolsa, IconoCorazon } from "./iconos.jsx";
import { SearchIcon } from "../components/CatalogoPublico.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { RUTAS, construirHash } from "./lib/rutas.js";

const ENLACES = [
  { texto: "NOVEDADES", ruta: RUTAS.novedades },
  { texto: "CATÁLOGO", ruta: RUTAS.catalogo },
  { texto: "PROBADOR", ruta: RUTAS.showroom },
  { texto: "GUÍA DE TALLAS", ruta: RUTAS.guiaTallas },
];

// Header de escritorio (≥769px), una línea, Silk, 72px:
// logo · NOVEDADES · CATÁLOGO · PROBADOR · GUÍA DE TALLAS · lupa · ♡ · carrito con contador.
export default function HeaderEscritorio({ ruta, navegar, onBuscar, onFavoritas }) {
  const { cantidadTotal } = useCarrito();
  const ir = (e, hash) => { e.preventDefault(); navegar(hash); };

  return (
    <header className="header-escritorio">
      <div className="header-escritorio__fila">
        <Logo onClick={(e) => ir(e, construirHash(RUTAS.home))} />
        <nav aria-label="Secciones" className="header-escritorio__nav">
          {ENLACES.map(({ texto, ruta: nombre }) => {
            const hash = construirHash(nombre);
            const activo = ruta.nombre === nombre;
            return (
              <a key={nombre} href={hash} onClick={(e) => ir(e, hash)} aria-current={activo ? "page" : undefined}
                className={`header-escritorio__enlace${activo ? " header-escritorio__enlace--activo" : ""}`}>
                {texto}
              </a>
            );
          })}
        </nav>
        <div className="header-escritorio__acciones">
          <button type="button" onClick={onBuscar} aria-label="Buscar" className="header-escritorio__icono"><SearchIcon size={20} /></button>
          <button type="button" onClick={onFavoritas} aria-label="Mis favoritas" className="header-escritorio__icono"><IconoCorazon size={22} /></button>
          <a href={construirHash(RUTAS.carrito)} onClick={(e) => ir(e, construirHash(RUTAS.carrito))}
            aria-label={`Mi carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "prenda" : "prendas"}`} className="header-escritorio__icono">
            <IconoBolsa size={24} />
            {cantidadTotal > 0 && <span className="header-escritorio__contador">{cantidadTotal}</span>}
          </a>
        </div>
      </div>
      <style>{`
        .header-escritorio { display: none; }
        @media (min-width: 769px) {
          .header-escritorio { display: block; position: sticky; top: 0; z-index: 600; height: 72px; background: var(--c-silk); box-shadow: 0 2px 12px rgba(48,22,15,.06); font-family: var(--font-text); }
        }
        .header-escritorio__fila { max-width: 1400px; height: 100%; margin: 0 auto; padding: 0 32px; box-sizing: border-box; display: flex; align-items: center; gap: 32px; }
        .header-escritorio__nav { display: flex; align-items: center; gap: 8px; flex: 1; justify-content: center; }
        .header-escritorio__enlace { position: relative; display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; color: var(--c-wood); text-decoration: none; font-size: 13px; font-weight: 600; letter-spacing: .08em; white-space: nowrap; }
        .header-escritorio__enlace:hover { color: var(--c-deep); }
        .header-escritorio__enlace--activo { color: var(--c-deep); }
        .header-escritorio__enlace--activo::after { content: ""; position: absolute; left: 14px; right: 14px; bottom: 6px; height: 2px; border-radius: 2px; background: var(--c-cashmere); }
        .header-escritorio__acciones { display: flex; align-items: center; gap: 8px; }
        .header-escritorio__icono { position: relative; width: 44px; height: 44px; border-radius: 50%; border: none; background: none; color: var(--c-wood); display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; text-decoration: none; transition: background var(--t-curvy); }
        .header-escritorio__icono:hover { background: var(--c-silk-claro); }
        .header-escritorio__contador { position: absolute; top: 2px; right: 0; min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: var(--c-deep); color: var(--c-silk); font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
      `}</style>
    </header>
  );
}

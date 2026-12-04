import { IconoBolsa, IconoCasa, IconoPercha, IconoProbador } from "./iconos.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { RUTAS, construirHash } from "./lib/rutas.js";

const ITEMS = [
  { texto: "Inicio", ruta: RUTAS.home, Icono: IconoCasa },
  { texto: "Catálogo", ruta: RUTAS.catalogo, Icono: IconoPercha },
  { texto: "Probador", ruta: RUTAS.showroom, Icono: IconoProbador },
  { texto: "Mi carrito", ruta: RUTAS.carrito, Icono: IconoBolsa },
];

// Alto del menú sin el área segura; Tienda.jsx lo usa para el padding inferior de las páginas.
export const ALTO_MENU_INFERIOR = 68;

// Menú inferior fijo, solo celular (≤768px): Inicio · Catálogo · Probador · Mi carrito (con contador).
export default function MenuInferior({ ruta, navegar }) {
  const { cantidadTotal } = useCarrito();

  return (
    <nav className="menu-inferior" aria-label="Menú principal">
      {ITEMS.map(({ texto, ruta: nombre, Icono }) => {
        const hash = construirHash(nombre);
        const activo = ruta.nombre === nombre;
        const esCarrito = nombre === RUTAS.carrito;
        return (
          <a key={nombre} href={hash} onClick={(e) => { e.preventDefault(); navegar(hash); }}
            aria-current={activo ? "page" : undefined}
            aria-label={esCarrito ? `Mi carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "prenda" : "prendas"}` : undefined}
            className={`menu-inferior__item${activo ? " menu-inferior__item--activo" : ""}`}>
            <span className="menu-inferior__icono">
              <Icono />
              {esCarrito && cantidadTotal > 0 && <span className="menu-inferior__contador" aria-hidden="true">{cantidadTotal}</span>}
            </span>
            <span className="menu-inferior__texto">{texto}</span>
          </a>
        );
      })}
      <style>{`
        .menu-inferior { display: none; }
        @media (max-width: 768px) {
          .menu-inferior { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 650; height: calc(${ALTO_MENU_INFERIOR}px + env(safe-area-inset-bottom, 0px));
            padding: 0 8px env(safe-area-inset-bottom, 0px); box-sizing: border-box; background: var(--c-silk-claro);
            border-radius: var(--r-menu-inferior); box-shadow: var(--sombra-menu-inferior); font-family: var(--font-text); }
        }
        .menu-inferior__item { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
          min-height: 44px; color: var(--c-wood); text-decoration: none; transition: color var(--t-curvy); }
        .menu-inferior__item--activo { color: var(--c-deep); }
        .menu-inferior__item--activo::after { content: ""; position: absolute; bottom: 4px; left: 50%; width: 28px; height: 3px; margin-left: -14px; border-radius: 3px; background: var(--c-deep); }
        .menu-inferior__icono { position: relative; display: flex; }
        .menu-inferior__texto { font-size: 12px; font-weight: 500; line-height: 1; }
        .menu-inferior__contador { position: absolute; top: -4px; right: -10px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 999px;
          background: var(--c-deep); color: var(--c-silk); font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
      `}</style>
    </nav>
  );
}

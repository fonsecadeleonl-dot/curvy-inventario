import { useState } from "react";
import ProductGridItem from "./ProductGridItem.jsx";

// Grilla pegada estilo Mattelsa (spec catalogo.layout): 2 columnas en celular, 4 en escritorio, 2px entre fotos.
export default function GrillaProductos({ prendas, navegar }) {
  // Una sola fecha por montaje para la etiqueta "Nuevo" de todas las tarjetas.
  const [ahora] = useState(() => Date.now());
  return (
    <>
      <div className="grilla-productos">
        {prendas.map((p) => <ProductGridItem key={p.id} prenda={p} navegar={navegar} ahora={ahora} />)}
      </div>
      <style>{CSS_GRILLA}</style>
    </>
  );
}

const CSS_GRILLA = `
  .grilla-productos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; background: var(--c-silk); }
  @media (min-width: 769px) { .grilla-productos { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  .pgi { min-width: 0; display: flex; flex-direction: column; background: var(--c-silk-claro); font-family: var(--font-text); }
  .pgi__marco { position: relative; }
  .pgi__foto { position: relative; display: block; aspect-ratio: 4 / 5; overflow: hidden; background: var(--c-silk-claro); }
  .pgi__foto img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; transition: transform var(--t-curvy); }
  @media (hover: hover) { .pgi__foto:hover img { transform: scale(1.03); } }
  .pgi--agotada .pgi__foto img { opacity: .55; }

  .pgi__etiqueta { position: absolute; top: 10px; left: 10px; padding: 3px 10px; border-radius: var(--r-pastilla); font-size: 12px; font-weight: 700; letter-spacing: .04em; }
  .pgi__etiqueta--oferta { background: var(--c-deep); color: var(--c-silk); }
  .pgi__etiqueta--nuevo { background: var(--c-cashmere); color: var(--c-wood); }

  .pgi__carrito { position: absolute; right: 10px; bottom: 10px; width: 44px; height: 44px; border-radius: 50%; border: none; padding: 0; cursor: pointer;
    display: flex; align-items: center; justify-content: center; background: var(--c-deep); color: var(--c-silk); box-shadow: var(--sombra-boton); transition: background var(--t-curvy); }
  .pgi__carrito:hover { background: var(--c-deep-hover); }
  .pgi__fav { position: absolute; top: 6px; right: 6px; width: 44px; height: 44px; border-radius: 50%; border: none; padding: 0; cursor: pointer;
    display: flex; align-items: center; justify-content: center; background: var(--c-silk-claro); color: var(--c-wood); box-shadow: var(--sombra-tarjeta); }
  .pgi__fav--activa { color: var(--c-deep); }
  .pgi__fav--activa svg { fill: currentColor; }
  .pgi__carrito:focus-visible, .pgi__fav:focus-visible, .pgi__foto:focus-visible { outline: 2px solid var(--c-deep); outline-offset: -2px; }

  .pgi__info { display: block; padding: 10px 12px 14px; color: var(--c-wood); text-decoration: none; }
  .pgi__nombre { margin: 0; font-size: 15px; font-weight: 500; line-height: 1.3; color: var(--c-wood);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pgi__precio { margin: 4px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; font-size: 16px; font-weight: 700; color: var(--c-deep); }
  .pgi__precio s { font-size: 14px; font-weight: 500; color: var(--c-wood-suave); }
  .pgi__tallas { margin: 8px 0 0; display: flex; flex-wrap: wrap; gap: 4px; }
  .pgi__talla { min-width: 28px; padding: 2px 6px; box-sizing: border-box; border: 1px solid var(--c-blush); border-radius: var(--r-pastilla);
    font-size: 12px; font-weight: 600; line-height: 1.4; text-align: center; color: var(--c-wood); }
  .pgi__talla--agotada { color: var(--c-wood-suave); text-decoration: line-through; opacity: .45; }
  .pgi--agotada .pgi__talla--agotada { opacity: 1; border-color: transparent; padding-left: 0; }
`;

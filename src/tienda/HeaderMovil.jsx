import { useEffect, useState } from "react";
import Logo from "./Logo.jsx";
import { IconoBolsa, IconoMenu } from "./iconos.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { navegar } from "./lib/useRuta.js";
import { RUTAS, construirHash } from "./lib/rutas.js";
import { SearchIcon } from "../components/CatalogoPublico.jsx";

// Header móvil (≤768px), 64px, como la maqueta de Lau: ☰ · logo centrado con corazón y firma · lupa y bolsa con contador.
// Mis favoritas queda en el menú ☰.
// transparente = true en la home: va sobre el slider y toma fondo Silk con sombra al bajar.
export default function HeaderMovil({ transparente = false, onAbrirMenu, onBuscar, onInicio }) {
  const { cantidadTotal } = useCarrito();
  const [bajo, setBajo] = useState(() => window.scrollY > 8);

  useEffect(() => {
    const onScroll = () => setBajo(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solido = !transparente || bajo;

  return (
    <header className={`header-movil${solido ? " header-movil--solido" : ""}`}>
      <button type="button" className="header-movil__menu" onClick={onAbrirMenu} aria-label="Abrir menú">
        <IconoMenu />
      </button>
      <Logo conFirma onClick={(e) => { e.preventDefault(); onInicio(); }} />
      <div className="header-movil__acciones">
        <button type="button" className="header-movil__circulo" onClick={onBuscar} aria-label="Buscar">
          <SearchIcon size={20} />
        </button>
        <button type="button" className="header-movil__circulo" onClick={() => navegar(construirHash(RUTAS.carrito))}
          aria-label={`Mi carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "prenda" : "prendas"}`}>
          <IconoBolsa size={22} />
          {cantidadTotal > 0 && <span className="header-movil__contador" aria-hidden="true">{cantidadTotal}</span>}
        </button>
      </div>
      <style>{`
        .header-movil { position: fixed; top: 0; left: 0; right: 0; z-index: 600; height: 64px; box-sizing: border-box;
          display: grid; grid-template-columns: 96px 1fr 96px; align-items: center; gap: 4px; padding: 0 12px; background: transparent; color: var(--c-wood);
          transition: background var(--t-curvy), box-shadow var(--t-curvy); font-family: var(--font-text); }
        .header-movil--solido { background: var(--c-silk); box-shadow: 0 2px 12px color-mix(in srgb, var(--c-wood) 8%, transparent); }
        .header-movil__menu { width: 44px; height: 44px; border: none; background: none; color: var(--c-wood); display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; flex-shrink: 0; }
        .header-movil .tienda-logo { justify-self: center; align-items: center; min-width: 0; }
        .header-movil__acciones { display: flex; gap: 8px; justify-content: flex-end; }
        .header-movil__circulo { width: 44px; height: 44px; border-radius: 50%; border: none; background: var(--c-silk-claro); color: var(--c-wood);
          display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; position: relative; box-shadow: 0 1px 4px color-mix(in srgb, var(--c-wood) 8%, transparent); }
        .header-movil__contador { position: absolute; top: -2px; right: -2px; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 999px;
          background: var(--c-deep); color: var(--c-silk-claro); font-size: 11px; font-weight: 700; line-height: 18px; text-align: center; }
        @media (min-width: 769px) { .header-movil { display: none; } }
      `}</style>
    </header>
  );
}

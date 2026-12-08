import { useEffect, useRef, useState } from "react";
import Logo from "./Logo.jsx";
import { IconoBolsa, IconoCorazon, IconoCamion, IconoCandado, IconoInstagram, IconoTiktok, IconoFacebook } from "./iconos.jsx";
import { IG_URL_BARRA, TIKTOK_URL, FACEBOOK_URL, waLink } from "./lib/contacto.js";
import { useFavoritas } from "./inicio/favoritas.js";
import { pluralCategoria } from "./inicio/logicaInicio.js";
import { SearchIcon } from "../components/CatalogoPublico.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { RUTAS, construirHash } from "./lib/rutas.js";

const ENLACES = [
  { texto: "NOVEDADES", ruta: RUTAS.novedades },
  { texto: "CATÁLOGO", ruta: RUTAS.catalogo },
  { texto: "PROBADOR", ruta: RUTAS.showroom },
  { texto: "GUÍA DE TALLAS", ruta: RUTAS.guiaTallas },
];

// ── Escritorio (8-dic-2026, min-width 1024px; referencia capturas-curvy/referencia-escritorio.png) ──
// Barra superior 36px (avisos + redes) y encabezado 88px: logo con lema, menú con pastilla activa,
// buscador en cápsula y bolsa. Entre 769 y 1023px sigue el header de una línea de siempre.
const AVISOS = [
  { texto: "Envíos a todo el país", Icono: IconoCamion },
  { texto: "Compra segura", Icono: IconoCandado },
  { texto: "Moda que abraza tus curvas", Icono: IconoCorazon },
];
const REDES = [
  { nombre: "Instagram", url: IG_URL_BARRA, Icono: IconoInstagram },
  { nombre: "TikTok", url: TIKTOK_URL, Icono: IconoTiktok },
  { nombre: "Facebook", url: FACEBOOK_URL, Icono: IconoFacebook },
];

function BarraSuperior() {
  return (
    <div className="barra-superior">
      <div className="barra-superior__fila">
        <ul className="barra-superior__avisos">
          {AVISOS.map(({ texto, Icono }) => (
            <li key={texto} className="barra-superior__aviso"><Icono size={16} />{texto}</li>
          ))}
        </ul>
        <div className="barra-superior__redes">
          {REDES.filter(({ url }) => url).map(({ nombre, url, Icono }) => (
            <a key={nombre} href={url} target="_blank" rel="noopener noreferrer" aria-label={nombre} className="barra-superior__red"><Icono size={18} /></a>
          ))}
        </div>
      </div>
    </div>
  );
}

// Menú "Categorías ▾": abre con clic o al pasar el mouse; Escape o clic afuera lo cierra.
function MenuCategorias({ categorias, activo, irA }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null);
  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);
  return (
    <div ref={caja} className="menu-cat" onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button type="button" aria-expanded={abierto} aria-haspopup="true" onClick={() => setAbierto((v) => !v)}
        className={`header-escritorio__enlace-e${activo ? " header-escritorio__enlace-e--activo" : ""}`}>
        Categorías <svg className="menu-cat__flecha" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {abierto && (
        <ul className="menu-cat__lista">
          <li><a href={construirHash(RUTAS.catalogo)} onClick={(e) => { setAbierto(false); irA(e, construirHash(RUTAS.catalogo)); }}>Todo el catálogo</a></li>
          {categorias.map(({ nombre, cat }) => {
            const hash = construirHash(RUTAS.catalogo, {}, { cat });
            return <li key={`${nombre}-${cat}`}><a href={hash} onClick={(e) => { setAbierto(false); irA(e, hash); }}>{pluralCategoria(nombre)}</a></li>;
          })}
        </ul>
      )}
    </div>
  );
}

// Header de escritorio (≥769px), una línea, Silk, 72px:
// logo · NOVEDADES · CATÁLOGO · PROBADOR · GUÍA DE TALLAS · lupa · ♡ · carrito con contador.
export default function HeaderEscritorio({ ruta, navegar, onBuscar, onFavoritas, categorias = [] }) {
  const { cantidadTotal } = useCarrito();
  const { favoritas } = useFavoritas();
  const ir = (e, hash) => { e.preventDefault(); navegar(hash); };
  const hashCarrito = construirHash(RUTAS.carrito);
  const etiquetaCarrito = `Mi carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "prenda" : "prendas"}`;

  const catActual = ruta.nombre === RUTAS.catalogo ? ruta.query?.cat : undefined;
  const hashOfertas = construirHash(RUTAS.catalogo, {}, { cat: "ofertas" });
  const enlacesE = [
    { texto: "Inicio", hash: construirHash(RUTAS.home), activo: ruta.nombre === RUTAS.home },
    { categorias: true, activo: ruta.nombre === RUTAS.catalogo && catActual !== "ofertas" },
    { texto: "Probador Virtual", hash: construirHash(RUTAS.showroom), activo: ruta.nombre === RUTAS.showroom },
    { texto: "Novedades", hash: construirHash(RUTAS.novedades), activo: ruta.nombre === RUTAS.novedades },
    { texto: "Ofertas", hash: hashOfertas, activo: catActual === "ofertas" },
    { texto: "Contacto", hash: waLink("Hola, quiero hacer una consulta"), externo: true },
  ];

  return (
    <>
    <BarraSuperior />
    <header className="header-escritorio">
      <div className="header-escritorio__fila header-escritorio__fila--e">
        <Logo conFirma firma="Moda que abraza tus curvas." onClick={(e) => ir(e, construirHash(RUTAS.home))} />
        <nav aria-label="Secciones" className="header-escritorio__nav">
          {enlacesE.map((l) => (l.categorias
            ? <MenuCategorias key="categorias" categorias={categorias} activo={l.activo} irA={ir} />
            : (
              <a key={l.texto} href={l.hash} aria-current={l.activo ? "page" : undefined}
                {...(l.externo ? { target: "_blank", rel: "noopener noreferrer" } : { onClick: (e) => ir(e, l.hash) })}
                className={`header-escritorio__enlace-e${l.activo ? " header-escritorio__enlace-e--activo" : ""}`}>
                {l.texto}
              </a>
            )))}
        </nav>
        <div className="header-escritorio__acciones">
          <button type="button" onClick={onBuscar} className="header-escritorio__buscador">
            <SearchIcon size={20} /><span>Buscar tu look...</span>
          </button>
          <button type="button" onClick={onFavoritas} className="header-escritorio__icono"
            aria-label={`Mis favoritas, ${favoritas.length} ${favoritas.length === 1 ? "prenda" : "prendas"}`}>
            <IconoCorazon size={20} />
            {favoritas.length > 0 && <span className="header-escritorio__contador">{favoritas.length}</span>}
          </button>
          <a href={hashCarrito} onClick={(e) => ir(e, hashCarrito)} aria-label={etiquetaCarrito} className="header-escritorio__icono">
            <IconoBolsa size={26} />
            {cantidadTotal > 0 && <span className="header-escritorio__contador">{cantidadTotal}</span>}
          </a>
        </div>
      </div>
      <div className="header-escritorio__fila header-escritorio__fila--t">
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
        /* Escritorio (1024px+): barra superior 36px + encabezado 88px. 769-1023px: fila --t de siempre (72px). */
        .barra-superior, .header-escritorio .header-escritorio__fila--e { display: none; }
        @media (min-width: 1024px) {
          .barra-superior { display: block; height: 36px; background: #FBDDE0; color: #54110F; font-family: var(--font-text); }
          .barra-superior__fila { position: relative; max-width: 1600px; height: 100%; margin: 0 auto; padding: 0 clamp(32px, 4vw, 80px); box-sizing: border-box;
            display: flex; align-items: center; justify-content: center; }
          .barra-superior__avisos { list-style: none; margin: 0; padding: 0; display: flex; align-items: center; }
          .barra-superior__aviso { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; }
          .barra-superior__aviso + .barra-superior__aviso::before { content: ""; width: 1px; height: 14px; margin: 0 18px; background: #54110F; opacity: .5; }
          .barra-superior__redes { position: absolute; right: clamp(32px, 4vw, 80px); top: 0; bottom: 0; display: flex; align-items: center; gap: 6px; }
          .barra-superior__red { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; color: #54110F; text-decoration: none; }
          .barra-superior__red:hover { opacity: .7; }

          .header-escritorio { height: 88px; }
          .header-escritorio .header-escritorio__fila--t { display: none; }
          .header-escritorio .header-escritorio__fila--e { display: flex; }
          .header-escritorio__fila--e .tienda-logo__marca { font-size: 28px; }
          .header-escritorio__fila--e .tienda-logo__corazon { width: 24px; height: 22px; }
          .header-escritorio__fila--e .tienda-logo__firma { font-size: 16px; color: #54110F; margin-top: 4px; }
          .header-escritorio__fila--e .header-escritorio__nav { gap: 4px; }
          .header-escritorio__enlace-e { display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 18px; border: none; border-radius: 999px; background: none;
            color: var(--c-wood); font: inherit; font-size: 16px; font-weight: 500; text-decoration: none; white-space: nowrap; cursor: pointer; }
          .header-escritorio__enlace-e:hover { color: #54110F; background: #FBDDE0; }
          .header-escritorio__enlace-e--activo, .header-escritorio__enlace-e--activo:hover { background: #F39FA9; color: #54110F; font-weight: 700; }
          .menu-cat { position: relative; }
          .menu-cat__flecha { transition: transform var(--t-rapida); }
          .menu-cat button[aria-expanded="true"] .menu-cat__flecha { transform: rotate(180deg); }
          .menu-cat__lista { position: absolute; top: 100%; left: 0; z-index: 10; min-width: 220px; margin: 0; padding: 8px; list-style: none; border-radius: 16px;
            background: #fff; box-shadow: 0 12px 32px rgba(84,17,15,.14); }
          .menu-cat__lista a { display: block; padding: 10px 14px; border-radius: 10px; color: var(--c-wood); font-size: 15px; text-decoration: none; }
          .menu-cat__lista a:hover { background: #FBDDE0; color: #54110F; }
          .header-escritorio__fila--e .header-escritorio__acciones { gap: 8px; }
          .header-escritorio__fila--e .header-escritorio__buscador { margin-right: 8px; }
          .header-escritorio__buscador { width: 280px; height: 46px; display: flex; align-items: center; gap: 10px; padding: 0 18px; box-sizing: border-box; border-radius: 999px;
            border: 1px solid color-mix(in srgb, #54110F 22%, transparent); background: #fff; color: #54110F; font: inherit; font-size: 15px; cursor: text; text-align: left; }
          .header-escritorio__buscador span { color: color-mix(in srgb, var(--c-wood) 55%, transparent); }
          .header-escritorio__buscador:hover { border-color: #54110F; }
        }
        .header-escritorio { display: none; }
        @media (min-width: 769px) {
          .header-escritorio { display: block; position: sticky; top: 0; z-index: 600; height: 72px; background: var(--c-silk); box-shadow: 0 2px 12px rgba(48,22,15,.06); font-family: var(--font-text); }
        }
        .header-escritorio__fila { max-width: 1400px; height: 100%; margin: 0 auto; padding: 0 32px; box-sizing: border-box; display: flex; align-items: center; gap: 32px; }
        @media (min-width: 1024px) { .header-escritorio__fila { max-width: 1600px; padding: 0 clamp(32px, 4vw, 80px); } }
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
    </>
  );
}

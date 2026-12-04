import { useRef } from "react";
import Logo from "./Logo.jsx";
import { IconoCerrar } from "./iconos.jsx";
import { RUTAS, construirHash } from "./lib/rutas.js";
import { IG_URL, waLink } from "./lib/contacto.js";
import { useDialogo } from "./lib/useDialogo.js";

// Solo anclas que existen en la home (#como-comprar, #cambios del pie). "Quiénes somos" y "Visítanos" vuelven con la tarea 1.2.
const ENLACES = [
  { texto: "Novedades", hash: construirHash(RUTAS.novedades) },
  { texto: "Guía de tallas", hash: construirHash(RUTAS.guiaTallas) },
  { texto: "Mis favoritas", hash: construirHash(RUTAS.catalogo, {}, { lista: "favoritas" }) },
  { texto: "Cómo comprar", hash: construirHash(RUTAS.home, { ancla: "como-comprar" }) },
  { texto: "Cambios", hash: construirHash(RUTAS.home, { ancla: "cambios" }) },
  { texto: "Instagram", externo: IG_URL },
  { texto: "WhatsApp", externo: waLink("Hola Curvy Vup! Quiero ver el catálogo de ropa plus size") },
];

// Cajón lateral del ☰. Esc y el fondo lo cierran; Tab no se sale del cajón mientras está abierto (useDialogo).
export default function MenuHamburguesa({ abierto, onCerrar, navegar }) {
  const panelRef = useRef(null);

  useDialogo(panelRef, { abierto, onCerrar });

  if (!abierto) return null;

  const ir = (e, hash) => { e.preventDefault(); onCerrar(); navegar(hash); };

  return (
    <>
      <div className="menu-hamburguesa__fondo" onClick={onCerrar} />
      <div ref={panelRef} className="menu-hamburguesa" role="dialog" aria-modal="true" aria-label="Menú">
        <div className="menu-hamburguesa__cabecera">
          <Logo conFirma onClick={(e) => ir(e, construirHash(RUTAS.home))} />
          <button type="button" onClick={onCerrar} aria-label="Cerrar menú" className="menu-hamburguesa__cerrar"><IconoCerrar /></button>
        </div>
        <ul className="menu-hamburguesa__lista">
          {ENLACES.map(({ texto, hash, externo }) => (
            <li key={texto}>
              {externo
                ? <a href={externo} target="_blank" rel="noopener noreferrer" className="menu-hamburguesa__enlace" onClick={onCerrar}>{texto}</a>
                : <a href={hash} onClick={(e) => ir(e, hash)} className="menu-hamburguesa__enlace">{texto}</a>}
            </li>
          ))}
        </ul>
      </div>
      <style>{`
        .menu-hamburguesa__fondo { position: fixed; inset: 0; z-index: 998; background: rgba(48,22,15,.4); animation: fadeInMenu 250ms var(--ease-curvy); }
        .menu-hamburguesa { position: fixed; top: 0; left: 0; bottom: 0; z-index: 999; width: min(300px, 85vw); box-sizing: border-box; overflow-y: auto;
          padding: 16px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: var(--c-silk); box-shadow: var(--sombra-tarjeta);
          font-family: var(--font-text); animation: entrarMenu 250ms var(--ease-curvy); }
        .menu-hamburguesa__cabecera { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px; }
        .menu-hamburguesa__cerrar { width: 44px; height: 44px; border: none; border-radius: 50%; background: var(--c-silk-claro); color: var(--c-wood); display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; flex-shrink: 0; }
        .menu-hamburguesa__lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
        .menu-hamburguesa__enlace { display: flex; align-items: center; min-height: 48px; padding: 0 12px; border-radius: 12px; color: var(--c-wood); text-decoration: none; font-size: 16px; font-weight: 500; }
        .menu-hamburguesa__enlace:hover, .menu-hamburguesa__enlace:focus-visible { background: var(--c-silk-claro); color: var(--c-deep); }
        @keyframes entrarMenu { from { transform: translateX(-100%); } to { transform: translateX(0); } }
        @keyframes fadeInMenu { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </>
  );
}

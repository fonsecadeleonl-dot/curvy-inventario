import { useEffect, useId, useRef, useState } from "react";
import { useDialogo } from "./lib/useDialogo.js";
import { fmt, nombreDe, ofertaVigente, precioEfectivo } from "../utils.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { disponibleParaAgregar, itemDesdePrenda, limitarCantidad, tallasDePrenda } from "./lib/carrito.js";
import { RUTAS, construirHash } from "./lib/rutas.js";
import { navegar } from "./lib/useRuta.js";
import { ALTO_MENU_INFERIOR } from "./MenuInferior.jsx";
import { IconoBolsa, IconoCerrar } from "./iconos.jsx";
import SelectorCantidad from "./carrito/SelectorCantidad.jsx";
import { ESTILOS_SELECTOR_CANTIDAD } from "./carrito/estilos.js";

// Barra de compra rápida (tarea 0.5, docs/showroom-spec.json → home.barra_compra_rapida).
// Se abre con abrirCompraRapida(prenda) desde el botón de carrito de una tarjeta. Talla obligatoria, cantidad
// con tope por stock, "Agregar al carrito". Al agregar se cierra y deja el aviso "Agregado · Ver carrito".
// Siempre montada en Tienda.jsx: el aviso vive aquí para sobrevivir al cierre de la barra.

const DURACION_AVISO = 4000;
// Arrastre hacia abajo (px) que cierra la barra en el celular.
const UMBRAL_DESLIZAR = 80;

// Temblor suave de las tallas cuando falta elegir (sin rebote; nada si la clienta pidió menos movimiento).
function temblar(nodo) {
  if (!nodo?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  nodo.animate([{ transform: "translateX(0)" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(0)" }],
    { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
}

export default function BarraCompraRapida() {
  const { prendaCompraRapida, cerrarCompraRapida } = useCarrito();
  // Cambia en cada agregado para reiniciar el temporizador del aviso; 0 = sin aviso.
  const [aviso, setAviso] = useState(0);

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(0), DURACION_AVISO);
    return () => clearTimeout(t);
  }, [aviso]);

  const irAlCarrito = (e) => {
    e.preventDefault();
    setAviso(0);
    navegar(construirHash(RUTAS.carrito));
  };

  return (
    <>
      {prendaCompraRapida && (
        <Hoja key={prendaCompraRapida.id} prenda={prendaCompraRapida} onCerrar={cerrarCompraRapida}
          onAgregada={() => setAviso((n) => n + 1)} />
      )}
      {/* Región viva siempre presente: los lectores de pantalla anuncian el cambio de contenido. */}
      <div role="status" aria-live="polite" className="compra-rapida-vivo">
        {aviso > 0 && !prendaCompraRapida && (
          <div className="compra-rapida-aviso">
            <span>Agregado</span>
            <a href={construirHash(RUTAS.carrito)} onClick={irAlCarrito}>Ver carrito</a>
          </div>
        )}
      </div>
      <style>{ESTILOS}{ESTILOS_SELECTOR_CANTIDAD}</style>
    </>
  );
}

function Hoja({ prenda, onCerrar, onAgregada }) {
  const { carrito, agregar } = useCarrito();
  const tallas = tallasDePrenda(prenda);
  const conStock = tallas.filter((t) => t.stock > 0);
  // Con una sola talla disponible no hay nada que elegir: queda marcada.
  const [talla, setTalla] = useState(() => (conStock.length === 1 ? conStock[0].talla : ""));
  const [cantidad, setCantidad] = useState(1);
  const [faltaTalla, setFaltaTalla] = useState(false);
  const [arrastre, setArrastre] = useState(0);
  const hojaRef = useRef(null);
  const tallasRef = useRef(null);
  const inicioToque = useRef(null);
  const idTitulo = useId();
  const idAviso = useId();

  const disponible = talla ? disponibleParaAgregar(carrito, prenda, talla) : 0;
  const maxCantidad = talla ? disponible : Math.max(1, ...conStock.map((t) => t.stock));
  const sinStock = conStock.length === 0;
  const todasEnCarrito = Boolean(talla) && disponible < 1;
  const foto = prenda.imagenes?.[0] || prenda.imagen || "";
  const nombre = nombreDe(prenda);

  const enfocarTallas = () => tallasRef.current?.querySelector("button:not(:disabled)")?.focus();

  // Foco: entra a la talla elegida o a la primera con unidades (si no hay, a la X) y vuelve a donde estaba al cerrar.
  // Esc cierra; Tab no se escapa de la barra; la página de atrás no se desplaza.
  useDialogo(hojaRef, { onCerrar, inicial: ".compra-rapida__tallas button[aria-pressed='true'], .compra-rapida__tallas button:not(:disabled)" });

  const elegirTalla = (t) => {
    setTalla(t);
    setFaltaTalla(false);
    setCantidad((c) => limitarCantidad(c, disponibleParaAgregar(carrito, prenda, t)));
  };

  const agregarAlCarrito = () => {
    if (sinStock || todasEnCarrito) return;
    if (!talla) {
      setFaltaTalla(true);
      temblar(tallasRef.current);
      enfocarTallas();
      return;
    }
    agregar(itemDesdePrenda(prenda, talla, limitarCantidad(cantidad, disponible)));
    onAgregada();
    onCerrar();
  };

  const irAGuia = (e) => {
    e.preventDefault();
    onCerrar();
    navegar(construirHash(RUTAS.guiaTallas));
  };

  // Deslizar hacia abajo para cerrar (solo arrastre vertical; la fila de tallas puede desplazarse en horizontal).
  const alTocar = (e) => { inicioToque.current = e.touches[0].clientY; };
  const alMover = (e) => {
    if (inicioToque.current === null) return;
    setArrastre(Math.max(0, e.touches[0].clientY - inicioToque.current));
  };
  const alSoltar = () => {
    inicioToque.current = null;
    if (arrastre > UMBRAL_DESLIZAR) onCerrar();
    else setArrastre(0);
  };

  let mensaje = "";
  if (sinStock) mensaje = "Esta prenda está agotada";
  else if (todasEnCarrito) mensaje = "Ya tienes todas las de esta talla";
  else if (faltaTalla) mensaje = "Elige tu talla";
  const inactivo = !talla || sinStock || todasEnCarrito;

  return (
    <>
      <div className="compra-rapida-fondo" onClick={onCerrar} aria-hidden="true" />
      <div ref={hojaRef} role="dialog" aria-modal="true" aria-labelledby={idTitulo} className="compra-rapida"
        onTouchStart={alTocar} onTouchMove={alMover} onTouchEnd={alSoltar}
        style={arrastre ? { translate: `0 ${arrastre}px`, transition: "none" } : undefined}>
        <span className="compra-rapida__agarre" aria-hidden="true" />
        <button type="button" onClick={onCerrar} className="compra-rapida__cerrar" aria-label="Cerrar">
          <IconoCerrar size={22} />
        </button>

        <div className="compra-rapida__prenda">
          <div className="compra-rapida__foto">{foto && <img src={foto} alt="" />}</div>
          <div className="compra-rapida__datos">
            <p id={idTitulo} className="compra-rapida__nombre">{nombre}</p>
            <p className="compra-rapida__precio">
              {fmt(precioEfectivo(prenda))}
              {ofertaVigente(prenda) && <s>{fmt(prenda.precioVenta)}</s>}
            </p>
          </div>
        </div>

        <div className="compra-rapida__cabecera-tallas">
          <span className="compra-rapida__etiqueta">Talla</span>
          <a href={construirHash(RUTAS.guiaTallas)} onClick={irAGuia} className="compra-rapida__guia">¿Cuál es mi talla?</a>
        </div>
        <div ref={tallasRef} role="group" aria-label="Elige tu talla" aria-describedby={mensaje ? idAviso : undefined}
          className="compra-rapida__tallas">
          {tallas.map((t) => {
            const agotada = t.stock < 1;
            const elegida = t.talla === talla;
            return (
              <button key={t.talla} type="button" disabled={agotada} aria-pressed={elegida}
                aria-label={agotada ? `${t.talla}, agotada` : t.talla} onClick={() => elegirTalla(t.talla)}
                className={`compra-rapida__talla${elegida ? " compra-rapida__talla--elegida" : ""}${agotada ? " compra-rapida__talla--agotada" : ""}`}>
                {t.talla}
              </button>
            );
          })}
        </div>
        <p id={idAviso} className="compra-rapida__mensaje" role={faltaTalla ? "alert" : undefined}>{mensaje}</p>

        <div className="compra-rapida__acciones">
          <SelectorCantidad valor={cantidad} max={maxCantidad} etiqueta={`Cantidad de ${nombre}`}
            onCambiar={(n) => setCantidad(limitarCantidad(n, maxCantidad))} />
          <button type="button" onClick={agregarAlCarrito} aria-disabled={inactivo}
            className={`compra-rapida__agregar${inactivo ? " compra-rapida__agregar--inactivo" : ""}`}>
            <IconoBolsa size={20} />
            Agregar al carrito
          </button>
        </div>
      </div>
    </>
  );
}

const ESTILOS = `
  .compra-rapida-fondo { position: fixed; inset: 0; z-index: 800; background: rgba(48,22,15,.32); animation: compra-rapida-fundido var(--t-curvy); }
  .compra-rapida { position: fixed; z-index: 801; left: 50%; bottom: 24px; width: calc(100% - 48px); max-width: 560px; box-sizing: border-box;
    transform: translateX(-50%); padding: 20px 20px 16px; background: var(--c-silk-claro); border-radius: 22px; box-shadow: var(--sombra-tarjeta);
    font-family: var(--font-text); color: var(--c-wood); animation: compra-rapida-subir var(--t-curvy); transition: transform var(--t-curvy); }
  .compra-rapida__agarre { display: none; }
  .compra-rapida__cerrar { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; border: none; border-radius: 50%; background: none;
    color: var(--c-wood); cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .compra-rapida__cerrar:hover { background: var(--c-cashmere-suave); }
  .compra-rapida__prenda { display: flex; gap: 12px; align-items: center; padding-right: 44px; }
  .compra-rapida__foto { width: 56px; height: 70px; flex-shrink: 0; border-radius: 14px; overflow: hidden; background: var(--c-blush); }
  .compra-rapida__foto img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .compra-rapida__datos { min-width: 0; }
  .compra-rapida__nombre { margin: 0; font-size: 15px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .compra-rapida__precio { margin: 4px 0 0; display: flex; align-items: baseline; gap: 8px; font-size: 17px; font-weight: 700; color: var(--c-deep); }
  .compra-rapida__precio s { font-size: 14px; font-weight: 500; color: var(--c-wood-suave); }
  .compra-rapida__cabecera-tallas { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
  .compra-rapida__etiqueta { font-size: 14px; font-weight: 600; }
  .compra-rapida__guia { min-height: 44px; display: inline-flex; align-items: center; font-size: 14px; color: var(--c-deep); text-decoration: underline; text-underline-offset: 3px; }
  .compra-rapida__tallas { display: flex; gap: 8px; overflow-x: auto; padding: 2px; scrollbar-width: none; }
  .compra-rapida__tallas::-webkit-scrollbar { display: none; }
  .compra-rapida__talla { min-width: 48px; height: 44px; padding: 0 14px; flex-shrink: 0; border-radius: var(--r-pastilla); border: 1px solid var(--c-blush);
    background: var(--c-silk); color: var(--c-wood); font-family: var(--font-text); font-size: 15px; font-weight: 600; cursor: pointer;
    transition: background var(--t-curvy), color var(--t-curvy), border-color var(--t-curvy); }
  .compra-rapida__talla:hover:not(:disabled) { border-color: var(--c-deep); }
  .compra-rapida__talla--elegida { background: var(--c-deep); border-color: var(--c-deep); color: var(--c-silk); }
  .compra-rapida__talla--agotada { color: var(--c-wood-suave); text-decoration: line-through; opacity: .55; cursor: not-allowed; }
  .compra-rapida__mensaje { min-height: 20px; margin: 6px 0 0; font-size: 14px; font-weight: 600; color: var(--c-deep); }
  .compra-rapida__acciones { display: flex; gap: 12px; align-items: center; margin-top: 8px; }
  .compra-rapida__agregar { flex: 1; min-width: 0; height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    border: none; border-radius: var(--r-pastilla); background: var(--c-deep); color: var(--c-silk); box-shadow: var(--sombra-boton);
    font-family: var(--font-text); font-size: 16px; font-weight: 600; cursor: pointer; transition: background var(--t-curvy), opacity var(--t-curvy); }
  .compra-rapida__agregar:hover { background: var(--c-deep-hover); }
  .compra-rapida__agregar--inactivo { opacity: .5; box-shadow: none; }
  .compra-rapida__agregar--inactivo:hover { background: var(--c-deep); }

  .compra-rapida-aviso { position: fixed; z-index: 660; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; align-items: center; gap: 16px;
    padding: 8px 8px 8px 20px; border-radius: var(--r-pastilla); background: var(--c-wood); color: var(--c-silk); box-shadow: var(--sombra-tarjeta);
    font-family: var(--font-text); font-size: 15px; font-weight: 600; white-space: nowrap; animation: compra-rapida-subir var(--t-curvy); }
  .compra-rapida-aviso a { min-height: 44px; display: inline-flex; align-items: center; padding: 0 16px; border-radius: var(--r-pastilla);
    background: var(--c-silk-claro); color: var(--c-deep); text-decoration: none; }

  @media (max-width: 768px) {
    .compra-rapida { left: 0; right: 0; width: auto; max-width: none; transform: none; bottom: calc(${ALTO_MENU_INFERIOR}px + env(safe-area-inset-bottom, 0px));
      border-radius: 22px 22px 0 0; padding-top: 24px; animation-name: compra-rapida-subir-movil; }
    .compra-rapida__agarre { display: block; position: absolute; top: 8px; left: 50%; width: 40px; height: 4px; margin-left: -20px; border-radius: 4px; background: var(--c-blush); }
    .compra-rapida-aviso { bottom: calc(${ALTO_MENU_INFERIOR + 12}px + env(safe-area-inset-bottom, 0px)); }
  }

  @keyframes compra-rapida-fundido { from { opacity: 0; } }
  @keyframes compra-rapida-subir { from { opacity: 0; transform: translate(-50%, 16px); } }
  @keyframes compra-rapida-subir-movil { from { opacity: 0; transform: translateY(16px); } }
  @media (prefers-reduced-motion: reduce) {
    .compra-rapida, .compra-rapida-fondo, .compra-rapida-aviso { animation: none; }
  }
`;

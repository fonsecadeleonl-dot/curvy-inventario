import { useRef, useState } from "react";
import { useDialogo } from "../lib/useDialogo.js";
import { IconoCerrar } from "../iconos.jsx";
import { ORDENES, ORDEN_POR_DEFECTO, RANGOS_PRECIO } from "./filtros.js";

// Hoja "FILTRAR Y ORDENAR": precio y orden. Se elige adentro y se aplica con "Ver N prendas".
// Montarla solo cuando está abierta: toma los valores actuales al abrir. onCerrar estable (useCallback).
// contar(precio) = cuántas prendas quedarían con ese rango y el resto de filtros actuales.
export default function FiltrarOrdenar({ precio = "", orden = ORDEN_POR_DEFECTO, contar, onAplicar, onCerrar }) {
  const [precioSel, setPrecioSel] = useState(precio);
  const [ordenSel, setOrdenSel] = useState(orden);
  const cantidad = contar(precioSel);
  const hojaRef = useRef(null);
  // Foco en la opción elegida, Esc cierra, Tab no se sale, la página no se desplaza; al cerrar el foco vuelve al botón.
  useDialogo(hojaRef, { onCerrar, inicial: "input:checked" });

  const opcion = (grupo, valor, actual, alElegir, etiqueta) => (
    <label key={valor || "todos"} className={`hoja-filtros__opcion${actual === valor ? " hoja-filtros__opcion--activa" : ""}`}>
      <input type="radio" name={grupo} value={valor} checked={actual === valor} onChange={() => alElegir(valor)} />
      {etiqueta}
    </label>
  );

  return (
    <>
      <div className="hoja-filtros__fondo" onClick={onCerrar} aria-hidden="true" />
      <div ref={hojaRef} className="hoja-filtros" role="dialog" aria-modal="true" aria-labelledby="hoja-filtros-titulo">
        <div className="hoja-filtros__cabecera">
          <h2 id="hoja-filtros-titulo">Filtrar y ordenar</h2>
          <button type="button" className="hoja-filtros__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <IconoCerrar size={22} />
          </button>
        </div>
        <div className="hoja-filtros__cuerpo">
          <fieldset>
            <legend>Precio</legend>
            {opcion("precio", "", precioSel, setPrecioSel, "Todos los precios")}
            {RANGOS_PRECIO.map((r) => opcion("precio", r.id, precioSel, setPrecioSel, r.etiqueta))}
          </fieldset>
          <fieldset>
            <legend>Ordenar por</legend>
            {ORDENES.map((o) => opcion("orden", o.id, ordenSel, setOrdenSel, o.etiqueta))}
          </fieldset>
        </div>
        <div className="hoja-filtros__pie">
          <button type="button" className="btn btn--secundario" onClick={() => { setPrecioSel(""); setOrdenSel(ORDEN_POR_DEFECTO); }}>Borrar</button>
          <button type="button" className="btn btn--primario" onClick={() => onAplicar({ precio: precioSel, orden: ordenSel })}>
            Ver {cantidad} {cantidad === 1 ? "prenda" : "prendas"}
          </button>
        </div>
      </div>
      <style>{CSS_HOJA}</style>
    </>
  );
}

const CSS_HOJA = `
  .hoja-filtros__fondo { position: fixed; inset: 0; z-index: 900; background: rgba(48,22,15,.4); }
  .hoja-filtros { position: fixed; z-index: 901; left: 0; right: 0; bottom: 0; max-height: 85vh; display: flex; flex-direction: column;
    background: var(--c-silk-claro); border-radius: 22px 22px 0 0; box-shadow: var(--sombra-flotante); font-family: var(--font-text); color: var(--c-wood);
    padding-bottom: env(safe-area-inset-bottom, 0px); }
  @media (min-width: 769px) {
    .hoja-filtros { left: auto; top: 0; width: 400px; max-height: none; border-radius: 0; }
  }
  .hoja-filtros__cabecera { display: flex; align-items: center; justify-content: space-between; padding: 12px 12px 8px 20px; }
  .hoja-filtros__cabecera h2 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 22px; color: var(--c-wood); }
  .hoja-filtros__cerrar { width: 44px; height: 44px; border: none; background: none; border-radius: 50%; color: var(--c-wood); cursor: pointer;
    display: flex; align-items: center; justify-content: center; padding: 0; }
  .hoja-filtros__cuerpo { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 0 20px 8px; }
  .hoja-filtros fieldset { border: none; margin: 0 0 16px; padding: 0; }
  .hoja-filtros legend { padding: 0; margin-bottom: 6px; font-size: 13px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--c-wood-suave); }
  .hoja-filtros__opcion { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 12px; margin-bottom: 4px; border-radius: 12px;
    border: 1px solid var(--c-blush); background: var(--c-silk-claro); font-size: 16px; cursor: pointer; }
  .hoja-filtros__opcion--activa { border-color: var(--c-deep); font-weight: 700; }
  .hoja-filtros__opcion input { width: 20px; height: 20px; margin: 0; accent-color: var(--c-deep); }
  .hoja-filtros__pie { display: flex; gap: 12px; padding: 12px 20px 16px; border-top: 1px solid var(--c-blush); }
  .hoja-filtros__pie .btn { flex: 1; }
  .hoja-filtros__pie .btn--secundario { flex: 0 0 auto; }
`;

import { useMemo } from "react";
import { fmt } from "../../utils.jsx";
import { WhatsappIcon } from "../../components/CatalogoPublico.jsx";
import { useCarrito } from "../lib/carritoContexto.js";
import { ESTADOS_LINEA, cantidadTotal, limitarCantidad, mensajeWhatsApp, sincronizarCarrito, total } from "../lib/carrito.js";
import { waLink } from "../lib/contacto.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { ALTO_MENU_INFERIOR } from "../MenuInferior.jsx";
import SelectorCantidad from "../carrito/SelectorCantidad.jsx";
import IlustracionPercha from "../carrito/IlustracionPercha.jsx";
import { ESTILOS_SELECTOR_CANTIDAD } from "../carrito/estilos.js";

// Alto de la barra fija de total en el celular (total + botón); la página deja ese espacio al final.
const ALTO_BARRA_TOTAL = 132;

// #/carrito (tarea 0.5, docs/showroom-spec.json → arquitectura.paginas.carrito).
// Prendas con foto, talla, cantidad − n + (tope = stock actual de la talla), precio y Quitar; total y
// "Pedir por WhatsApp" con todo el pedido (mensajeWhatsApp). En el celular el total queda fijo sobre el menú inferior.
// Cada línea se compara con las prendas de hoy (sincronizarCarrito): precio actual, cantidad topada al stock;
// talla sin unidades = "Agotada" tachada, prenda retirada = "Ya no está disponible"; ninguna de las dos suma ni va al pedido.
export default function PaginaCarrito({ prendasTodas, navegar }) {
  const { carrito, quitar, cambiarCantidad } = useCarrito();
  const lineas = useMemo(() => sincronizarCarrito(carrito, prendasTodas), [carrito, prendasTodas]);
  const totalPedido = total(lineas);
  const prendasPedido = cantidadTotal(lineas);
  const mensaje = mensajeWhatsApp(lineas);
  const hashCatalogo = construirHash(RUTAS.catalogo);
  const irACatalogo = (e) => { e.preventDefault(); navegar(hashCatalogo); };

  if (!carrito.length) {
    return (
      <section className="pagina-carrito pagina-carrito--vacio">
        <IlustracionPercha />
        <h1 className="pagina-carrito__titulo">Tu carrito está esperando</h1>
        <p className="pagina-carrito__sub">Elige tus prendas y pídelas por WhatsApp.</p>
        <a href={hashCatalogo} onClick={irACatalogo} className="pagina-carrito__boton">Ver catálogo</a>
        <style>{ESTILOS}</style>
      </section>
    );
  }

  return (
    <section className="pagina-carrito">
      <h1 className="pagina-carrito__titulo">Mi carrito</h1>
      <p className="pagina-carrito__sub">{prendasPedido} {prendasPedido === 1 ? "prenda" : "prendas"}</p>
      <ul className="pagina-carrito__lista">
        {lineas.map((i) => {
          const disponible = i.estado === ESTADOS_LINEA.disponible;
          const aviso = i.estado === ESTADOS_LINEA.agotada ? "Agotada" : "Ya no está disponible";
          return (
            <li key={`${i.id}-${i.talla}`} className={`pagina-carrito__item${disponible ? "" : " pagina-carrito__item--fuera"}`}>
              <div className="pagina-carrito__foto">{i.foto && <img src={i.foto} alt="" />}</div>
              <div className="pagina-carrito__info">
                <p className="pagina-carrito__nombre">{disponible ? i.nombre : <s>{i.nombre}</s>}</p>
                <p className="pagina-carrito__talla">Talla {i.talla}{i.cuerpo ? ` · Cuerpo ${i.cuerpo}` : ""}</p>
                {disponible ? (
                  <>
                    <SelectorCantidad valor={i.cantidad} max={i.stock} etiqueta={`Cantidad de ${i.nombre}, talla ${i.talla}`}
                      onCambiar={(n) => cambiarCantidad(i.id, i.talla, limitarCantidad(n, i.stock))} />
                    {i.ajustada && <p className="pagina-carrito__nota">Solo {i.stock === 1 ? "queda 1" : `quedan ${i.stock}`} en esta talla</p>}
                  </>
                ) : (
                  <p className="pagina-carrito__estado">{aviso}</p>
                )}
              </div>
              <div className="pagina-carrito__derecha">
                {disponible && <p className="pagina-carrito__precio">{fmt(i.precio * i.cantidad)}</p>}
                {disponible && i.cantidad > 1 && <p className="pagina-carrito__unidad">{fmt(i.precio)} c/u</p>}
                <button type="button" onClick={() => quitar(i.id, i.talla)} className="pagina-carrito__quitar"
                  aria-label={`Quitar ${i.nombre}, talla ${i.talla}`}>Quitar</button>
              </div>
            </li>
          );
        })}
      </ul>
      <a href={hashCatalogo} onClick={irACatalogo} className="pagina-carrito__seguir">Seguir comprando</a>

      <div className="pagina-carrito__resumen">
        <p className="pagina-carrito__total" aria-live="polite">
          <span>Total</span><span>{fmt(totalPedido)}</span>
        </p>
        {mensaje ? (
          <a href={waLink(mensaje)} target="_blank" rel="noopener noreferrer" className="pagina-carrito__boton pagina-carrito__pedir">
            <WhatsappIcon size={20} />
            Pedir por WhatsApp
          </a>
        ) : (
          <p className="pagina-carrito__sin-pedido">Ninguna prenda de tu carrito está disponible. Quítalas y elige otras.</p>
        )}
      </div>
      <style>{ESTILOS}{ESTILOS_SELECTOR_CANTIDAD}</style>
    </section>
  );
}

const ESTILOS = `
  .pagina-carrito { max-width: 640px; margin: 0 auto; padding: 24px 16px 32px; font-family: var(--font-text); color: var(--c-wood); }
  .pagina-carrito--vacio { min-height: 55vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; }
  .pagina-carrito__titulo { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 28px; line-height: 1.05; color: var(--c-wood); }
  .pagina-carrito__sub { margin: 4px 0 16px; font-size: 15px; color: var(--c-wood-suave); }
  .pagina-carrito--vacio .pagina-carrito__sub { margin: 0 0 8px; }
  .pagina-carrito__lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .pagina-carrito__item { display: flex; gap: 12px; align-items: flex-start; padding: 12px; background: var(--c-silk-claro); border: var(--borde-tarjeta);
    border-radius: var(--r-tarjeta); box-shadow: var(--sombra-tarjeta); }
  .pagina-carrito__foto { width: 72px; height: 90px; border-radius: 14px; overflow: hidden; background: var(--c-blush); flex-shrink: 0; }
  .pagina-carrito__foto img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .pagina-carrito__info { flex: 1; min-width: 0; }
  .pagina-carrito__nombre { margin: 0; font-size: 15px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pagina-carrito__talla { margin: 2px 0 8px; font-size: 14px; color: var(--c-wood-suave); }
  .pagina-carrito__item--fuera .pagina-carrito__foto { opacity: .5; }
  .pagina-carrito__item--fuera .pagina-carrito__nombre { color: var(--c-wood-suave); }
  .pagina-carrito__estado { margin: 0; font-size: 14px; font-weight: 700; color: var(--c-deep); }
  .pagina-carrito__nota { margin: 6px 0 0; font-size: 13px; color: var(--c-wood-suave); }
  .pagina-carrito__sin-pedido { margin: 0; font-size: 15px; text-align: center; color: var(--c-wood-suave); }
  .pagina-carrito__derecha { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
  .pagina-carrito__precio { margin: 0; font-size: 17px; font-weight: 700; color: var(--c-deep); white-space: nowrap; }
  .pagina-carrito__unidad { margin: 0; font-size: 13px; color: var(--c-wood-suave); white-space: nowrap; }
  .pagina-carrito__quitar { min-height: 44px; border: none; background: none; color: var(--c-wood-suave); font-family: var(--font-text); font-size: 14px;
    text-decoration: underline; text-underline-offset: 3px; cursor: pointer; padding: 0 4px; }
  .pagina-carrito__quitar:hover { color: var(--c-deep); }
  .pagina-carrito__seguir { display: flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 12px; font-size: 15px; font-weight: 600;
    color: var(--c-deep); text-decoration: underline; text-underline-offset: 4px; }
  .pagina-carrito__resumen { margin-top: 16px; padding: 16px; background: var(--c-silk-claro); border: var(--borde-tarjeta); border-radius: var(--r-tarjeta); box-shadow: var(--sombra-tarjeta); }
  .pagina-carrito__total { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 12px; font-size: 18px; font-weight: 700; }
  .pagina-carrito__total span:last-child { color: var(--c-deep); font-size: 20px; }
  .pagina-carrito__boton { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 28px; box-sizing: border-box;
    border-radius: var(--r-pastilla); background: var(--c-deep); color: var(--c-silk); box-shadow: var(--sombra-boton); font-family: var(--font-text);
    font-size: 16px; font-weight: 600; text-decoration: none; transition: background var(--t-curvy); }
  .pagina-carrito__boton:hover { background: var(--c-deep-hover); }
  .pagina-carrito__pedir { width: 100%; }

  @media (max-width: 768px) {
    .pagina-carrito:not(.pagina-carrito--vacio) { padding-bottom: ${ALTO_BARRA_TOTAL + 16}px; }
    .pagina-carrito__resumen { position: fixed; left: 0; right: 0; bottom: calc(${ALTO_MENU_INFERIOR}px + env(safe-area-inset-bottom, 0px)); z-index: 640;
      margin: 0; padding: 12px 16px; border: none; border-radius: 22px 22px 0 0; box-shadow: var(--sombra-menu-inferior); }
    .pagina-carrito__total { margin-bottom: 8px; }
  }
`;

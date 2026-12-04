import { fmt, nombreDe, ofertaVigente } from "../../utils.jsx";
import { useCarrito } from "../lib/carritoContexto.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { IconoBolsa, IconoCorazon } from "../iconos.jsx";
import { etiquetaTarjeta } from "./logicaInicio.js";
import { fotoDe, tallasDeTarjeta } from "../lib/prenda.js";
import { useFavoritas } from "./favoritas.js";

// Tarjeta de producto de la home (docs/showroom-spec.json → tokens_ui.componentes.tarjeta_producto).
// Silk claro, radio 18, foto 4:5, ♡ arriba a la derecha, etiqueta -X% / Nuevo, precio, tallas en mini-cápsulas
// y botón redondo Deep que abre la barra de compra rápida. Tocar foto o nombre abre la ficha.
export default function TarjetaProducto({ prenda, navegar, cargaInmediata = false }) {
  const { abrirCompraRapida } = useCarrito();
  const { esFavorita, alternar } = useFavoritas();
  const nombre = nombreDe(prenda);
  const foto = fotoDe(prenda);
  const etiqueta = etiquetaTarjeta(prenda);
  const enOferta = ofertaVigente(prenda);
  const favorita = esFavorita(prenda.id);
  const irAFicha = () => navegar(construirHash(RUTAS.producto, { id: prenda.id }));

  return (
    <article className="tarjeta-prod">
      <div className="tarjeta-prod__figura">
        <a href={construirHash(RUTAS.producto, { id: prenda.id })} className="tarjeta-prod__foto-enlace" aria-label={`Ver ${nombre}`}
          onClick={(e) => { e.preventDefault(); irAFicha(); }}>
          {foto
            ? <img src={foto} alt={nombre} width="400" height="500" loading={cargaInmediata ? "eager" : "lazy"} decoding="async" className="tarjeta-prod__img" />
            : <span className="tarjeta-prod__sin-foto" aria-hidden="true" />}
        </a>
        {etiqueta && <span className={`tarjeta-prod__etiqueta tarjeta-prod__etiqueta--${etiqueta.tipo}`}>{etiqueta.texto}</span>}
        <button type="button" className={`tarjeta-prod__fav${favorita ? " tarjeta-prod__fav--activa" : ""}`} aria-pressed={favorita}
          aria-label={favorita ? `Quitar ${nombre} de favoritas` : `Guardar ${nombre} en favoritas`} onClick={() => alternar(prenda.id)}>
          <IconoCorazon size={20} />
        </button>
      </div>

      <div className="tarjeta-prod__info">
        <a href={construirHash(RUTAS.producto, { id: prenda.id })} className="tarjeta-prod__nombre" onClick={(e) => { e.preventDefault(); irAFicha(); }}>{nombre}</a>
        <p className="tarjeta-prod__precios">
          <span className="tarjeta-prod__precio">{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
          {enOferta && <s className="tarjeta-prod__antes">{fmt(prenda.precioVenta)}</s>}
        </p>
        <ul className="tarjeta-prod__tallas" aria-label="Tallas">
          {tallasDeTarjeta(prenda).map(({ talla, agotada }) => (
            <li key={talla} className={agotada ? "tarjeta-prod__talla--agotada" : ""}>
              {agotada ? <><s>{talla}</s><span className="sr-solo"> agotada</span></> : talla}
            </li>
          ))}
        </ul>
        <button type="button" className="tarjeta-prod__carrito" aria-label={`Comprar ${nombre}`} onClick={() => abrirCompraRapida(prenda)}>
          <IconoBolsa size={22} />
        </button>
      </div>
    </article>
  );
}


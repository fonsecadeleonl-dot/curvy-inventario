import { fmt, nombreDe, ofertaVigente, porcentajeDescuento } from "../../utils.jsx";
import { useCarrito } from "../lib/carritoContexto.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { IconoBolsa, IconoCorazon } from "../iconos.jsx";
import { useFavoritas } from "../inicio/favoritas.js";
import { esNueva, fotoDe, tallasDeTarjeta } from "../lib/prenda.js";
import { estaAgotada } from "./filtros.js";

// Tarjeta de la grilla pegada (spec tokens_ui.componentes.tarjeta_producto): foto 4:5, nombre, precio Deep + tachado,
// mini-cápsulas de talla (agotadas tachadas, nunca escondidas), ♡ de favoritas (mismo store que la home) y botón
// de carrito que abre la compra rápida. Estilos en GrillaProductos.jsx.
export default function ProductGridItem({ prenda, navegar, ahora }) {
  const { abrirCompraRapida } = useCarrito();
  const { esFavorita, alternar } = useFavoritas();
  const favorita = esFavorita(prenda.id);
  const href = construirHash(RUTAS.producto, { id: prenda.id });
  const foto = fotoDe(prenda);
  const enOferta = ofertaVigente(prenda);
  const agotada = estaAgotada(prenda);
  const tallas = tallasDeTarjeta(prenda);
  const nombre = nombreDe(prenda);

  const abrirFicha = (e) => {
    e.preventDefault();
    navegar(href);
  };

  return (
    <article className={`pgi${agotada ? " pgi--agotada" : ""}`}>
      <div className="pgi__marco">
        <a href={href} onClick={abrirFicha} className="pgi__foto" aria-label={nombre}>
          {foto && <img src={foto} alt={nombre} loading="lazy" decoding="async" />}
          {enOferta && !agotada && <span className="pgi__etiqueta pgi__etiqueta--oferta">-{porcentajeDescuento(prenda)}%</span>}
          {!enOferta && !agotada && esNueva(prenda, ahora) && <span className="pgi__etiqueta pgi__etiqueta--nuevo">Nuevo</span>}
        </a>
        <button type="button" className={`pgi__fav${favorita ? " pgi__fav--activa" : ""}`} aria-pressed={favorita}
          aria-label={favorita ? `Quitar ${nombre} de favoritas` : `Guardar ${nombre} en favoritas`} onClick={() => alternar(prenda.id)}>
          <IconoCorazon size={20} />
        </button>
        {!agotada && (
          <button type="button" className="pgi__carrito" aria-label={`Agregar ${nombre} al carrito`} onClick={() => abrirCompraRapida(prenda)}>
            <IconoBolsa size={20} />
          </button>
        )}
      </div>
      {/* Segundo enlace a la ficha (nombre y precio); fuera del orden de tabulación para no repetir. */}
      <a href={href} onClick={abrirFicha} className="pgi__info" tabIndex={-1}>
        <p className="pgi__nombre">{nombre}</p>
        <p className="pgi__precio">
          {enOferta && <s>{fmt(prenda.precioVenta)}</s>}
          <span>{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
        </p>
        {agotada ? (
          <p className="pgi__tallas"><span className="pgi__talla pgi__talla--agotada">Agotada</span></p>
        ) : (
          <p className="pgi__tallas" aria-label={`Tallas: ${tallas.filter((t) => !t.agotada).map((t) => t.talla).join(", ")}`}>
            {tallas.map(({ talla, agotada: sinUnidades }) => (
              <span key={talla} className={`pgi__talla${sinUnidades ? " pgi__talla--agotada" : ""}`}>{talla}</span>
            ))}
          </p>
        )}
      </a>
    </article>
  );
}

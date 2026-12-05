import { fmt, nombreDe, ofertaVigente } from "../../utils.jsx";
import { fotoDe, fotoRecorteDe } from "../lib/prenda.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { useFavoritas } from "../inicio/favoritas.js";
import { IconoCorazon } from "../iconos.jsx";
import { esIdealPara } from "./logica.js";
import { IconoSiguiente } from "./IconosShowroom.jsx";

// Tarjeta flotante derecha del celular: foto, ♡ (favoritas), nombre, precio (+ oferta) y "›" = prenda siguiente.
// Tocar foto o nombre abre la ficha. Sin puntos de color: las prendas no traen datos de color.
export default function TarjetaFlotante({ prenda, cuerpo, total = 1, onSiguiente, navegar }) {
  const { esFavorita, alternar } = useFavoritas();
  const nombre = nombreDe(prenda);
  const favorita = esFavorita(prenda.id);
  const enOferta = ofertaVigente(prenda);
  const recorte = fotoRecorteDe(prenda);
  const foto = recorte || fotoDe(prenda);
  const hashFicha = construirHash(RUTAS.producto, { id: prenda.id });
  const abrirFicha = (e) => { e.preventDefault(); navegar(hashFicha); };

  return (
    <article className="sr-flotante" aria-label={nombre}>
      <div className="sr-flotante__figura">
        <a href={hashFicha} onClick={abrirFicha} tabIndex={-1} aria-hidden="true">
          {foto ? <img src={foto} alt="" className={recorte ? "sr-flotante__recorte" : undefined} /> : <span className="sr-prenda__sin-foto" />}
        </a>
        <button type="button" className={`sr-flotante__fav${favorita ? " sr-flotante__fav--activa" : ""}`} aria-pressed={favorita}
          aria-label={favorita ? `Quitar ${nombre} de favoritas` : `Guardar ${nombre} en favoritas`} onClick={() => alternar(prenda.id)}>
          <IconoCorazon size={18} />
        </button>
      </div>
      <a href={hashFicha} onClick={abrirFicha} className="sr-flotante__nombre">{nombre}</a>
      <div className="sr-flotante__pie">
        <p className="sr-flotante__precios">
          <span className="sr-flotante__precio">{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
          {enOferta && <s className="sr-prenda__antes">{fmt(prenda.precioVenta)}</s>}
        </p>
        {total > 1 && (
          <button type="button" className="sr-flotante__siguiente" aria-label="Prenda siguiente" onClick={onSiguiente}>
            <IconoSiguiente size={18} />
          </button>
        )}
      </div>
      {cuerpo && esIdealPara(prenda, cuerpo) && <span className="sr-insignia sr-flotante__ideal">Ideal para tu cuerpo</span>}
    </article>
  );
}

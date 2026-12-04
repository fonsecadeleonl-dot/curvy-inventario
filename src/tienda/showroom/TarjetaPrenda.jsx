import { fmt, nombreDe, ofertaVigente } from "../../utils.jsx";
import { fotoDe } from "../lib/prenda.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { useFavoritas } from "../inicio/favoritas.js";
import { IconoCorazon } from "../iconos.jsx";
import { useResenas } from "./hooks.js";
import { IconoEstrella } from "./IconosShowroom.jsx";

// Fotos del producto (prenda.imagenes; prendas viejas: prenda.imagen), sin vacías ni repetidas.
const fotosDe = (p) => [...new Set([...(p?.imagenes || []), p?.imagen].filter((s) => s?.trim?.()))];

// Estrellas solo con reseñas reales (colección "resenas"); sin reseñas no se muestra nada.
function Calificacion({ prendaId }) {
  const resenas = useResenas(prendaId);
  if (!resenas?.cantidad) return null;
  const promedio = Math.round(resenas.promedio * 10) / 10;
  const texto = String(promedio).replace(".", ",");
  return (
    <p className="sr-calificacion" aria-label={`${texto} de 5 estrellas, ${resenas.cantidad} ${resenas.cantidad === 1 ? "reseña" : "reseñas"}`}>
      <span className="sr-calificacion__estrellas" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <IconoEstrella key={i} id={`sr-estrella-${i}`} relleno={Math.max(0, Math.min(1, promedio - i))} />
        ))}
      </span>
      <span aria-hidden="true">{texto} ({resenas.cantidad} {resenas.cantidad === 1 ? "reseña" : "reseñas"})</span>
    </p>
  );
}

// Nombre y precio para pantallas medianas, donde la tarjeta izquierda no cabe (showroom.css la oculta arriba de 1180 px).
export function NombrePrecio({ prenda }) {
  const enOferta = ofertaVigente(prenda);
  return (
    <div className="sr-nombre-precio">
      <p className="sr-nombre-precio__nombre">{nombreDe(prenda)}</p>
      <p className="sr-prenda__precios">
        <span className="sr-prenda__precio">{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
        {enOferta && <s className="sr-prenda__antes">{fmt(prenda.precioVenta)}</s>}
      </p>
    </div>
  );
}

// Tarjeta izquierda del escritorio: foto, ♡, nombre, precio (+ oferta), calificación real y "Vistas del producto".
// Tocar una vista la muestra en el escenario (onVista(src)); "En mi cuerpo" vuelve a la foto del cuerpo.
export default function TarjetaPrenda({ prenda, vista, onVista, hayCuerpo, navegar }) {
  const { esFavorita, alternar } = useFavoritas();
  const nombre = nombreDe(prenda);
  const favorita = esFavorita(prenda.id);
  const enOferta = ofertaVigente(prenda);
  const fotos = fotosDe(prenda);
  const hashFicha = construirHash(RUTAS.producto, { id: prenda.id });

  return (
    <div className="sr-izquierda">
      <article className="sr-tarjeta sr-prenda">
        <div className="sr-prenda__figura">
          {fotoDe(prenda) ? <img src={fotoDe(prenda)} alt="" /> : <span className="sr-prenda__sin-foto" />}
          <button type="button" className={`sr-prenda__fav${favorita ? " sr-prenda__fav--activa" : ""}`} aria-pressed={favorita}
            aria-label={favorita ? `Quitar ${nombre} de favoritas` : `Guardar ${nombre} en favoritas`} onClick={() => alternar(prenda.id)}>
            <IconoCorazon size={20} />
          </button>
        </div>
        <h2 className="sr-prenda__nombre">
          <a href={hashFicha} onClick={(e) => { e.preventDefault(); navegar(hashFicha); }}>{nombre}</a>
        </h2>
        <p className="sr-prenda__precios">
          <span className="sr-prenda__precio">{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
          {enOferta && <s className="sr-prenda__antes">{fmt(prenda.precioVenta)}</s>}
        </p>
        <Calificacion prendaId={prenda.id} />
      </article>

      {fotos.length > 0 && (
        <div className="sr-tarjeta sr-vistas">
          <p className="sr-subtitulo">Vistas del producto</p>
          <div className="sr-vistas__fila">
            {hayCuerpo && (
              <button type="button" className={`sr-vistas__mini sr-vistas__mini--cuerpo${!vista ? " sr-vistas__mini--activa" : ""}`}
                aria-pressed={!vista} onClick={() => onVista(null)}>
                En mi cuerpo
              </button>
            )}
            {fotos.map((src, i) => {
              const activa = vista ? vista === src : !hayCuerpo && i === 0;
              return (
                <button key={src} type="button" className={`sr-vistas__mini${activa ? " sr-vistas__mini--activa" : ""}`}
                  aria-pressed={activa} aria-label={`Ver foto ${i + 1} de ${nombre}`} onClick={() => onVista(src)}>
                  <img src={src} alt="" loading="lazy" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

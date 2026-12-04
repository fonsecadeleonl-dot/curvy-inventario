import { useEffect, useId, useRef, useState } from "react";
import { WhatsappIcon } from "../../components/CatalogoPublico.jsx";
import { useCarrito } from "../lib/carritoContexto.js";
import { itemDesdePrenda } from "../lib/carrito.js";
import { tallasDeTarjeta } from "../lib/prenda.js";
import { waLink } from "../lib/contacto.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { navegar } from "../lib/useRuta.js";
import { medidasDeTalla, mensajeAvisame, mensajeShowroom, nombreCuerpo } from "./logica.js";
import { IconoBolsa } from "../iconos.jsx";

const cm = (n) => `${String(n).replace(".", ",")} cm`;

// Tallas (agotadas tachadas → "¿Te avisamos cuando llegue?"), medidas de la talla elegida,
// "Tu talla la confirmamos con tus medidas", AGREGAR AL CARRITO (talla obligatoria) y PEDIR POR WHATSAPP.
// Usar con key={prenda.id}: al cambiar de prenda vuelve a empezar sin talla.
export default function CompraShowroom({ prenda, cuerpo, enlace, compacto = false }) {
  const { agregar } = useCarrito();
  const [talla, setTalla] = useState("");
  const [agotada, setAgotada] = useState("");
  const [aviso, setAviso] = useState(null); // "falta-talla" | "agregada"
  const idTallas = useId();
  const estado = useRef(null);
  const tallas = tallasDeTarjeta(prenda);
  const medidas = medidasDeTalla(prenda, talla);

  // El aviso queda a la vista aunque el panel tenga scroll.
  useEffect(() => { if (aviso) estado.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [aviso]);

  const elegir = (t) => {
    if (t.agotada) { setAgotada(t.talla); setTalla(""); setAviso(null); return; }
    setTalla(t.talla);
    setAgotada("");
    setAviso(null);
  };

  const alAgregar = () => {
    if (!talla) {
      setAviso("falta-talla");
      document.getElementById(idTallas)?.querySelector("button:not([aria-disabled='true'])")?.focus();
      return;
    }
    agregar(itemDesdePrenda(prenda, talla, 1, nombreCuerpo(cuerpo) || null));
    setAviso("agregada");
  };

  return (
    <div className={`sr-compra${compacto ? " sr-compra--compacta" : ""}`}>
      {tallas.length > 0 && (
        <div>
          {!compacto && <p className="sr-subtitulo" id={`${idTallas}-t`}>Elige tu talla</p>}
          <div className="sr-tallas" id={idTallas} role="group" aria-label="Tallas">
            {tallas.map((t) => (
              <button key={t.talla} type="button" onClick={() => elegir(t)}
                className={`sr-talla${t.agotada ? " sr-talla--agotada" : ""}${talla === t.talla ? " sr-talla--activa" : ""}`}
                aria-pressed={talla === t.talla} aria-disabled={t.agotada}
                aria-label={t.agotada ? `Talla ${t.talla}, agotada` : `Talla ${t.talla}`}>
                {t.talla}
              </button>
            ))}
          </div>
        </div>
      )}

      {agotada && (
        <p className="sr-nota sr-nota--agotada" role="status">
          La talla {agotada} está agotada. ¿Te avisamos cuando llegue?{" "}
          <a href={waLink(mensajeAvisame({ prenda, talla: agotada, enlace }))} target="_blank" rel="noopener noreferrer">Avísame por WhatsApp</a>
        </p>
      )}

      {!compacto && medidas.length > 0 && (
        <ul className="sr-medidas" aria-label={`Medidas de la prenda en talla ${talla}`}>
          {medidas.map((m) => <li key={m.id}><span>{m.texto}</span> {cm(m.valor)}</li>)}
        </ul>
      )}

      <p className="sr-nota">Tu talla la confirmamos con tus medidas.</p>

      <div ref={estado} role="status" aria-live="polite" className="sr-compra__estado">
        {aviso === "falta-talla" && <p className="sr-nota sr-nota--error">Elige tu talla para agregarla al carrito.</p>}
        {aviso === "agregada" && (
          <p className="sr-nota sr-nota--ok">
            Agregada a tu bolsa (talla {talla}).{" "}
            <button type="button" className="sr-enlace" onClick={() => navegar(construirHash(RUTAS.carrito))}>Ver bolsa</button>
          </p>
        )}
      </div>

      <div className="sr-compra__botones">
        <button type="button" className="sr-boton sr-boton--primario" onClick={alAgregar}>
          <IconoBolsa size={20} /> Agregar al carrito
        </button>
        <a className="sr-boton sr-boton--secundario" target="_blank" rel="noopener noreferrer"
          href={waLink(mensajeShowroom({ prenda, talla, cuerpo, enlace }))}>
          <span className="sr-boton__wa"><WhatsappIcon size={20} /></span> Pedir por WhatsApp
        </a>
      </div>
    </div>
  );
}

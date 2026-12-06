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
// compacto (barra inferior del celular): una fila con `children` (miniatura, nombre, precio), tallas disponibles, ⓘ y "Agregar";
// sin medidas ni botón de WhatsApp (lo lleva el flotante). onTalla(talla) avisa la talla elegida.
export default function CompraShowroom({ prenda, cuerpo, enlace, compacto = false, onTalla, children }) {
  const { agregar } = useCarrito();
  const [talla, setTalla] = useState("");
  const [agotada, setAgotada] = useState("");
  const [aviso, setAviso] = useState(null); // "falta-talla" | "agregada"
  const [info, setInfo] = useState(false); // ⓘ de la barra del celular
  const idTallas = useId();
  const estado = useRef(null);
  const tallas = tallasDeTarjeta(prenda);
  const medidas = medidasDeTalla(prenda, talla);

  // El aviso queda a la vista aunque el panel tenga scroll.
  useEffect(() => { if (aviso) estado.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [aviso]);

  const elegir = (t) => {
    const nueva = t.agotada ? "" : t.talla;
    setTalla(nueva);
    setAgotada(t.agotada ? t.talla : "");
    setAviso(null);
    onTalla?.(nueva);
  };

  const alAgregar = () => {
    if (!talla) {
      setAviso("falta-talla");
      // Las tallas tiemblan en cada intento (Web Animations: se repite aunque el aviso ya esté puesto)
      if (compacto && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        document.getElementById(idTallas)?.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
          { duration: 400, easing: "ease-in-out" },
        );
      }
      document.getElementById(idTallas)?.querySelector("button:not([aria-disabled='true'])")?.focus();
      return;
    }
    agregar(itemDesdePrenda(prenda, talla, 1, nombreCuerpo(cuerpo) || null));
    setAviso("agregada");
  };

  const botonAgregar = (
    <button type="button" className="sr-boton sr-boton--primario" onClick={alAgregar}>
      <IconoBolsa size={20} /> {compacto ? "Agregar" : "Agregar al carrito"}
    </button>
  );

  if (compacto) {
    // Barra inferior del celular en UNA fila: miniatura · nombre + precio · tallas disponibles · ⓘ · Agregar.
    const disponibles = tallas.filter((t) => !t.agotada);
    return (
      <div className="sr-compra sr-compra--compacta">
        <div className="sr-compra__fila">
          {children}
          {disponibles.length > 0 && (
            <div className={`sr-tallas${aviso === "falta-talla" ? " sr-tallas--falta" : ""}`} id={idTallas} role="group" aria-label="Tallas disponibles">
              {disponibles.map((t) => (
                <button key={t.talla} type="button" onClick={() => elegir(t)}
                  className={`sr-talla${talla === t.talla ? " sr-talla--activa" : ""}`} aria-pressed={talla === t.talla} aria-label={`Talla ${t.talla}`}>
                  {t.talla}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="sr-info" aria-expanded={info} aria-controls={`${idTallas}-info`} aria-label="Información de la imagen y la talla"
            onClick={() => setInfo((v) => !v)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="7.5" r="1.3" fill="currentColor" /></svg>
          </button>
          {botonAgregar}
        </div>
        {info && (
          <p className="sr-info__texto" id={`${idTallas}-info`} role="note">
            Imagen de referencia generada con IA. Tu talla la confirmamos con tus medidas.
          </p>
        )}
        <div ref={estado} role="status" aria-live="polite" className="sr-compra__estado">
          {aviso === "falta-talla" && <p className="sr-nota sr-nota--error">Elige tu talla</p>}
          {aviso === "agregada" && (
            <p className="sr-nota sr-nota--ok">
              Agregada (talla {talla}).{" "}
              <button type="button" className="sr-enlace" onClick={() => navegar(construirHash(RUTAS.carrito))}>Ver bolsa</button>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="sr-compra">
      {tallas.length > 0 && (
        <div>
          <p className="sr-subtitulo" id={`${idTallas}-t`}>Elige tu talla</p>
          <div className={`sr-tallas${aviso === "falta-talla" ? " sr-tallas--falta" : ""}`} id={idTallas} role="group" aria-label="Tallas">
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

      {medidas.length > 0 && (
        <ul className="sr-medidas" aria-label={`Medidas de la prenda en talla ${talla}`}>
          {medidas.map((m) => <li key={m.id}><span>{m.texto}</span> {cm(m.valor)}</li>)}
        </ul>
      )}

      <p className="sr-nota sr-compra__confirma">Tu talla la confirmamos con tus medidas.</p>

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
        {botonAgregar}
        <a className="sr-boton sr-boton--secundario" target="_blank" rel="noopener noreferrer"
          href={waLink(mensajeShowroom({ prenda, talla, cuerpo, enlace }))}>
          <span className="sr-boton__wa"><WhatsappIcon size={20} /></span> Pedir por WhatsApp
        </a>
      </div>
    </div>
  );
}

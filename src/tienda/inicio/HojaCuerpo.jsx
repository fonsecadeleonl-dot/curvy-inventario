import { useEffect, useRef } from "react";
import { CUERPOS } from "./logicaInicio.js";
import SiluetaIlustrada from "../showroom/SiluetaIlustrada.jsx";

// Orden de la hoja (pedido de Lau, 6-dic-2026): pera, reloj de arena, manzana, rectángulo, triángulo invertido.
const ORDEN = ["pera", "reloj_arena", "manzana", "rectangulo", "triangulo_invertido"];
const OPCIONES = ORDEN.map((id) => CUERPOS.find((c) => c.id === id));

// Hoja inferior "¿Cómo es tu cuerpo?" del banner de la home (celular, sin cuerpo guardado):
// 5 cuerpos en frase + "No sé, ayúdame" (quiz del probador). onElegir(idSpec) · onQuiz() · onCerrar().
export default function HojaCuerpo({ onElegir, onQuiz, onCerrar }) {
  const hoja = useRef(null);
  useEffect(() => {
    hoja.current?.querySelector("button")?.focus();
    const alTeclear = (e) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", alTeclear);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", alTeclear); document.body.style.overflow = previo; };
  }, [onCerrar]);

  return (
    <div className="hoja-cuerpo" role="presentation" onClick={onCerrar}>
      <div className="hoja-cuerpo__panel" role="dialog" aria-modal="true" aria-labelledby="hoja-cuerpo-titulo" ref={hoja}
        onClick={(e) => e.stopPropagation()}>
        <span className="hoja-cuerpo__agarre" aria-hidden="true" />
        <h2 id="hoja-cuerpo-titulo" className="hoja-cuerpo__titulo">¿Cómo es tu cuerpo?</h2>
        <ul className="hoja-cuerpo__lista">
          {OPCIONES.map(({ id, nombre, frase }) => (
            <li key={id}>
              <button type="button" className="hoja-cuerpo__opcion" onClick={() => onElegir(id)} aria-label={`${frase}: ${nombre}`}>
                <span className="hoja-cuerpo__figura" aria-hidden="true"><SiluetaIlustrada cuerpo={id} alto={36} /></span>
                <span className="hoja-cuerpo__textos" aria-hidden="true">
                  <span className="hoja-cuerpo__frase">{frase}</span>
                  <span className="hoja-cuerpo__nombre">{nombre}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="hoja-cuerpo__ayuda" onClick={onQuiz}>No sé, ayúdame</button>
      </div>
    </div>
  );
}

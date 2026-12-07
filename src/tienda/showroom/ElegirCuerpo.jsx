import { useEffect, useRef, useState } from "react";
import { CUERPOS, QUIZ, cuerpoPorId, resultadoQuiz } from "./logica.js";
import ImagenCuerpo from "./ImagenCuerpo.jsx";
import { IconoCheck } from "./IconosShowroom.jsx";

// Pantalla "¿Cómo es tu cuerpo?" (spec showroom_virtual.elegir_cuerpo_pantalla) con quiz de 3 preguntas
// (una por pantalla) y resultado. Un toque en un cuerpo elige y listo, sin botón de confirmar.
// onElegir(id) · onVerTodo() · actual: cuerpo ya elegido (al cambiarlo desde el chip) o null.
// conQuiz: abre directo en el quiz ("No sé, ayúdame" de la hoja del banner de la home).
export default function ElegirCuerpo({ actual = null, onElegir, onVerTodo, conQuiz = false }) {
  const [paso, setPaso] = useState(conQuiz ? "quiz" : "lista"); // "lista" | "quiz" | "resultado"
  const [respuestas, setRespuestas] = useState([]);
  const titulo = useRef(null);

  // Cada pantalla nueva lleva el foco a su título (lectores de pantalla y teclado).
  useEffect(() => { titulo.current?.focus(); }, [paso, respuestas.length]);

  if (paso === "quiz") {
    const n = respuestas.length;
    const pregunta = QUIZ[n];
    const responder = (i) => {
      const nuevas = [...respuestas, i];
      setRespuestas(nuevas);
      if (nuevas.length === QUIZ.length) setPaso("resultado");
    };
    const atras = () => {
      if (n === 0) setPaso("lista");
      else setRespuestas(respuestas.slice(0, -1));
    };
    return (
      <div className="sr-elegir sr-elegir--quiz">
        <p className="sr-elegir__progreso">Pregunta {n + 1} de {QUIZ.length}</p>
        <div className="sr-elegir__barra" aria-hidden="true"><span style={{ width: `${((n + 1) / QUIZ.length) * 100}%` }} /></div>
        <h1 ref={titulo} tabIndex={-1} className="sr-elegir__titulo">{pregunta.texto}</h1>
        <div className="sr-elegir__opciones-quiz">
          {pregunta.opciones.map((o, i) => (
            <button key={o.texto} type="button" className="sr-elegir__opcion-quiz" onClick={() => responder(i)}>{o.texto}</button>
          ))}
        </div>
        <button type="button" className="sr-enlace" onClick={atras}>Atrás</button>
      </div>
    );
  }

  if (paso === "resultado") {
    const cuerpo = cuerpoPorId(resultadoQuiz(respuestas)) || CUERPOS[0];
    return (
      <div className="sr-elegir sr-elegir--resultado">
        <div className="sr-elegir__silueta-grande"><ImagenCuerpo cuerpo={cuerpo.id} alto={180} /></div>
        <h1 ref={titulo} tabIndex={-1} className="sr-elegir__titulo">Eres tipo {cuerpo.nombre}</h1>
        <p className="sr-elegir__sub">{cuerpo.comoReconocerlo}</p>
        <p className="sr-elegir__lista-titulo">Te resalta</p>
        <ul className="sr-checklist">
          {cuerpo.teResalta.map((t) => <li key={t}><IconoCheck />{t}</li>)}
        </ul>
        <button type="button" className="sr-boton sr-boton--primario" onClick={() => onElegir(cuerpo.id)}>Ver prendas en mi cuerpo</button>
        <button type="button" className="sr-enlace" onClick={() => { setRespuestas([]); setPaso("lista"); }}>Elegir otro cuerpo</button>
      </div>
    );
  }

  return (
    <div className="sr-elegir">
      <h1 ref={titulo} tabIndex={-1} className="sr-elegir__titulo">¿Cómo es tu cuerpo?</h1>
      <p className="sr-elegir__sub">Así te mostramos cada prenda en una modelo parecida a ti.</p>
      <ul className="sr-elegir__cuerpos">
        {CUERPOS.map((c) => {
          const activo = c.id === actual;
          return (
            <li key={c.id}>
              <button type="button" className={`sr-elegir__cuerpo${activo ? " sr-elegir__cuerpo--activo" : ""}`} aria-pressed={activo}
                onClick={() => onElegir(c.id)}>
                <span className="sr-elegir__figura"><ImagenCuerpo cuerpo={c.id} alto={92} /></span>
                <span className="sr-elegir__textos">
                  <span className="sr-elegir__nombre">{c.nombre}</span>
                  <span className="sr-elegir__frase">{c.comoReconocerlo}</span>
                </span>
                {activo && <span className="sr-check" aria-hidden="true"><IconoCheck /></span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sr-elegir__enlaces">
        <button type="button" className="sr-boton sr-boton--secundario" onClick={() => { setRespuestas([]); setPaso("quiz"); }}>No sé, ayúdame</button>
        <button type="button" className="sr-enlace" onClick={onVerTodo}>Prefiero ver todo</button>
      </div>
    </div>
  );
}

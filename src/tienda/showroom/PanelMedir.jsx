import { tieneFotoForma } from "../../probador.js";
import { CUERPOS, esIdealPara, nombreCuerpo, teResaltaPara } from "./logica.js";
import ImagenCuerpo from "./ImagenCuerpo.jsx";
import CompraShowroom from "./CompraShowroom.jsx";
import { IconoCheck, IconoCinta } from "./IconosShowroom.jsx";
import { NombrePrecio } from "./TarjetaPrenda.jsx";

// Fila de los 5 cuerpos; el elegido con borde Deep y check. Cambiar de cuerpo es instantáneo.
export function FilaCuerpos({ prenda, cuerpo, onCuerpo }) {
  return (
    <div className="sr-cuerpos" role="radiogroup" aria-label="Tipo de cuerpo">
      {CUERPOS.map((c) => {
        const activo = c.id === cuerpo;
        const conFoto = tieneFotoForma(prenda, c.id);
        return (
          <button key={c.id} type="button" role="radio" aria-checked={activo} onClick={() => onCuerpo(c.id)}
            className={`sr-cuerpo${activo ? " sr-cuerpo--activo" : ""}`}
            aria-label={`${c.nombre}: ${c.texto}${conFoto ? "" : " (sin foto de esta prenda)"}`}>
            {activo && <span className="sr-check" aria-hidden="true"><IconoCheck size={12} /></span>}
            <span className="sr-cuerpo__figura"><ImagenCuerpo cuerpo={c.id} alto={56} /></span>
            <span className="sr-cuerpo__nombre">{c.nombre}</span>
            <span className="sr-cuerpo__texto">{c.corto}</span>
          </button>
        );
      })}
    </div>
  );
}

// "Te resalta" del cuerpo elegido (+ nota de horma de la prenda) y "Ideal para tu cuerpo".
export function TeResalta({ prenda, cuerpo }) {
  if (!cuerpo) return null;
  const lista = teResaltaPara(cuerpo, prenda);
  return (
    <div className="sr-resalta">
      <div className="sr-resalta__cabeza">
        <p className="sr-subtitulo">Te resalta si eres {nombreCuerpo(cuerpo).toLowerCase()}</p>
        {esIdealPara(prenda, cuerpo) && <span className="sr-insignia">Ideal para tu cuerpo</span>}
      </div>
      <ul className="sr-checklist">
        {lista.map((t) => <li key={t}><IconoCheck />{t}</li>)}
      </ul>
    </div>
  );
}

// Panel derecho del escritorio: "Medir en mi cuerpo".
export default function PanelMedir({ prenda, cuerpo, onCuerpo, enlace }) {
  return (
    <aside className="sr-tarjeta sr-panel" aria-label="Medir en mi cuerpo">
      <div className="sr-panel__cabeza">
        <span className="sr-panel__icono" aria-hidden="true"><IconoCinta size={26} /></span>
        <div>
          <h2 className="sr-panel__titulo">Medir en mi cuerpo</h2>
          <p className="sr-panel__sub">Mira cómo te queda esta prenda según tu tipo de cuerpo</p>
        </div>
      </div>
      <NombrePrecio prenda={prenda} />
      <FilaCuerpos prenda={prenda} cuerpo={cuerpo} onCuerpo={onCuerpo} />
      <TeResalta prenda={prenda} cuerpo={cuerpo} />
      <CompraShowroom key={prenda.id} prenda={prenda} cuerpo={cuerpo} enlace={enlace} />
    </aside>
  );
}

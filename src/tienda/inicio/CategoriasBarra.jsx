import { useCallback, useEffect, useRef, useState } from "react";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { IconoCorazon } from "../iconos.jsx";
import { pluralCategoria } from "./logicaInicio.js";

// Categorías en escritorio (1024px+, pedido de Lau 8-dic-2026): barra de vidrio blanca que se monta 60px sobre la portada.
// Izquierda "Explora nuestras categorías"; derecha las categorías (prenda recortada sobre cuadro #FBDDE0 150x110 y
// nombre en plural), separadas por líneas de 1px. Sin "Ver todas": se deslizan arrastrando con el mouse, con la rueda
// o el touchpad; degradado en el borde que tiene más categorías y flechas ‹ › que aparecen al pasar el mouse.
const UMBRAL_ARRASTRE = 6; // px: menos que esto es un clic, no un arrastre

export default function CategoriasBarra({ items, navegar }) {
  const filaRef = useRef(null);
  const arrastre = useRef(null); // { x, scroll, movio }
  const [bordes, setBordes] = useState({ inicio: true, fin: true });

  const medir = useCallback(() => {
    const fila = filaRef.current;
    if (!fila) return;
    const max = fila.scrollWidth - fila.clientWidth;
    setBordes({ inicio: fila.scrollLeft <= 1, fin: fila.scrollLeft >= max - 1 });
  }, []);

  useEffect(() => {
    const fila = filaRef.current;
    if (!fila) return undefined;
    // Rueda vertical del mouse → desplazamiento horizontal (el touchpad ya manda deltaX y pasa tal cual).
    // Solo se captura mientras quede recorrido; en los extremos la página sigue bajando normal.
    const alRodar = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = fila.scrollWidth - fila.clientWidth;
      const puede = e.deltaY > 0 ? fila.scrollLeft < max - 1 : fila.scrollLeft > 1;
      if (!puede) return;
      e.preventDefault();
      fila.scrollLeft += e.deltaY;
    };
    fila.addEventListener("wheel", alRodar, { passive: false });
    const observador = new ResizeObserver(medir);
    observador.observe(fila);
    return () => { fila.removeEventListener("wheel", alRodar); observador.disconnect(); };
  }, [medir, items.length]);

  const alPresionar = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    arrastre.current = { x: e.clientX, scroll: filaRef.current.scrollLeft, movio: false };
  };
  const alMover = (e) => {
    const a = arrastre.current;
    if (!a) return;
    const dx = e.clientX - a.x;
    if (!a.movio && Math.abs(dx) < UMBRAL_ARRASTRE) return;
    if (!a.movio) { a.movio = true; filaRef.current.setPointerCapture(e.pointerId); filaRef.current.classList.add("cat-barra__fila--arrastrando"); }
    filaRef.current.scrollLeft = a.scroll - dx;
  };
  const alSoltar = () => {
    const a = arrastre.current;
    filaRef.current?.classList.remove("cat-barra__fila--arrastrando");
    // Tras un arrastre el clic que sigue no navega; se limpia en el próximo ciclo.
    if (a?.movio) setTimeout(() => { arrastre.current = null; }, 0);
    else arrastre.current = null;
  };
  const alClic = (e, hash) => {
    e.preventDefault();
    if (arrastre.current?.movio) return;
    navegar(hash);
  };
  const desplazar = (dir) => {
    const fila = filaRef.current;
    fila?.scrollBy({ left: dir * fila.clientWidth * 0.8, behavior: "smooth" });
  };

  const clases = ["cat-barra__visor", !bordes.inicio && "cat-barra__visor--antes", !bordes.fin && "cat-barra__visor--despues"].filter(Boolean).join(" ");

  return (
    <nav className="cat-barra" aria-labelledby="cat-barra-titulo">
      <h2 id="cat-barra-titulo" className="cat-barra__titulo">
        Explora nuestras categorías <span className="cat-barra__corazon"><IconoCorazon size={28} /></span>
      </h2>
      <div className={clases}>
        <ul ref={filaRef} className="cat-barra__fila" onScroll={medir}
          onPointerDown={alPresionar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar}>
          {items.map(({ nombre, cat, imagen }) => {
            const hash = construirHash(RUTAS.catalogo, {}, { cat });
            return (
              <li key={`${nombre}-${cat}`} className="cat-barra__item">
                <a href={hash} className="cat-barra__enlace" draggable={false} onClick={(e) => alClic(e, hash)}>
                  <span className="cat-barra__cuadro">
                    {imagen && <img src={imagen} alt="" draggable={false} loading="lazy" decoding="async" />}
                  </span>
                  <span className="cat-barra__nombre">{pluralCategoria(nombre)}</span>
                </a>
              </li>
            );
          })}
        </ul>
        {!bordes.inicio && (
          <button type="button" className="cat-barra__flecha cat-barra__flecha--izq" aria-label="Ver categorías anteriores" onClick={() => desplazar(-1)}>‹</button>
        )}
        {!bordes.fin && (
          <button type="button" className="cat-barra__flecha cat-barra__flecha--der" aria-label="Ver más categorías" onClick={() => desplazar(1)}>›</button>
        )}
      </div>
    </nav>
  );
}

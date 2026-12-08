import { useEffect, useRef, useState } from "react";

const INTERVALO_MS = 5000;
const UMBRAL_SWIPE = 40;
const MEDIA_MOVIL = "(max-width: 768px)";
const MEDIA_ESCRITORIO = "(min-width: 1024px)";
const MEDIA_SIN_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

function useMedia(consulta) {
  const [coincide, setCoincide] = useState(() => typeof window !== "undefined" && window.matchMedia(consulta).matches);
  useEffect(() => {
    const mq = window.matchMedia(consulta);
    const onChange = (e) => setCoincide(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [consulta]);
  return coincide;
}

// Corazón de trazo continuo (corazon_firma), Cashmere, junto a la palabra manuscrita.
const CorazonFirma = ({ mini = false }) => (
  <svg className={mini ? "slider__corazon slider__corazon--mini" : "slider__corazon"} viewBox="0 0 40 36" aria-hidden="true" focusable="false">
    <path d="M20 33C9 25 3 19 3 11.5 3 6.5 7 3 11.5 3c3.6 0 6.4 2.2 8.5 5.6C22.1 5.2 24.9 3 28.5 3 33 3 37 6.5 37 11.5c0 4.6-2.6 8.6-7.4 13"
      fill="none" stroke="var(--c-cashmere)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// Slider principal de la home (spec home.orden_de_secciones[0]): fundido cada 5 s, deslizable,
// se pausa al tocar o con el mouse encima, puntos abajo al centro. Sin animación con prefers-reduced-motion.
// slides ya normalizados (logicaInicio.slidesDelSlider).
export default function SliderPrincipal({ slides, navegar }) {
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [reinicio, setReinicio] = useState(0);
  const esMovil = useMedia(MEDIA_MOVIL);
  const esEscritorio = useMedia(MEDIA_ESCRITORIO);
  const sinMovimiento = useMedia(MEDIA_SIN_MOVIMIENTO);
  const toque = useRef(null);
  const total = slides.length;
  const actual = Math.min(i, total - 1);

  useEffect(() => {
    if (pausado || sinMovimiento || total <= 1) return undefined;
    const t = setTimeout(() => setI((v) => (v + 1) % total), INTERVALO_MS);
    return () => clearTimeout(t);
  }, [actual, pausado, sinMovimiento, total, reinicio]);

  const irA = (n) => { setI(((n % total) + total) % total); setReinicio((r) => r + 1); };

  const onTouchStart = (e) => { toque.current = e.touches[0].clientX; setPausado(true); };
  const onTouchEnd = (e) => {
    const inicio = toque.current;
    toque.current = null;
    setPausado(false);
    if (inicio === null) return;
    const delta = inicio - e.changedTouches[0].clientX;
    if (Math.abs(delta) >= UMBRAL_SWIPE) irA(actual + (delta > 0 ? 1 : -1));
    else setReinicio((r) => r + 1);
  };

  const abrir = (e, slide) => {
    if (slide.externo) return;
    e.preventDefault();
    navegar(slide.enlace);
  };

  if (total === 0) return null;

  return (
    <section className={`slider${sinMovimiento ? " slider--quieto" : ""}`} aria-roledescription="carrusel" aria-label="Destacados"
      onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}
      onFocus={(e) => { if (e.target.matches?.(":focus-visible")) setPausado(true); }} onBlur={() => setPausado(false)}
      onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { toque.current = null; setPausado(false); }}>
      {slides.map((s, idx) => {
        const visible = idx === actual;
        const imagen = esMovil ? s.imagenMovil : s.imagen;
        const pos = esMovil ? s.posicionMovil : s.posicion;
        // Escritorio: un slide sin titular sube su subtítulo a titular ("Vestido Cacao") y el botón de los slides del admin dice "Comprar ahora →".
        const titular = esEscritorio ? s.titular || s.subtitulo : s.titular;
        const subtitulo = esEscritorio && !s.titular ? "" : s.subtitulo;
        const boton = esEscritorio && s.completa && s.boton ? "Comprar ahora" : s.boton;
        return (
          <div key={s.id} className={`slider__slide${visible ? " slider__slide--activo" : ""}${s.completa ? " slider__slide--completa" : ""}`}
            aria-roledescription="diapositiva" aria-label={`${idx + 1} de ${total}`} aria-hidden={!visible} inert={!visible}>
            {imagen && (
              <div className="slider__foto">
                <img src={imagen} alt="" width="900" height="1125" loading={idx === 0 ? "eager" : "lazy"} fetchPriority={idx === 0 ? "high" : "auto"} decoding="async"
                  style={pos ? { objectPosition: `${pos.x ?? 50}% ${pos.y ?? 50}%` } : undefined} />
                <div className="slider__velo" />
              </div>
            )}
            <div className="slider__texto">
              {s.manuscrita && (
                <p className={`slider__manuscrita${s.manuscrita.length > 9 ? " slider__manuscrita--larga" : ""}`}>{s.manuscrita}{!titular && <CorazonFirma />}</p>
              )}
              {titular && (
                <h2 className="slider__titular">{titular}{s.manuscrita && <CorazonFirma />}</h2>
              )}
              {subtitulo && <p className="slider__sub">{subtitulo}{s.manuscrita && <CorazonFirma mini />}</p>}
              {boton && (
                <a href={s.enlace} className="slider__boton" onClick={(e) => abrir(e, s)}
                  {...(s.externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  {boton.replace(/\s*→\s*$/, "")}
                  <span aria-hidden="true">→</span>
                </a>
              )}
            </div>
          </div>
        );
      })}
      {total > 1 && (
        <div className="slider__puntos">
          {slides.map((s, idx) => (
            <button key={s.id} type="button" className="slider__punto" aria-label={`Ir a la diapositiva ${idx + 1}`} aria-current={idx === actual}
              onClick={() => irA(idx)} />
          ))}
        </div>
      )}
    </section>
  );
}

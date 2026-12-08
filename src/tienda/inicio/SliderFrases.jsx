import { useEffect, useState } from "react";

const FRASES = ["Moda que abraza tus curvas", "Te queda. Y te queda hermoso.", "Tallas S a 4XL, envíos a toda Colombia"];
const INTERVALO_MS = 4000;

// Banda de frases (solo escritorio, ver inicio.css): reemplaza la franja fucsia de SeccionCTA desde 1024px.
// Rota cada 4 s con fundido; se pausa con el mouse encima y queda quieta con prefers-reduced-motion.
export default function SliderFrases({ onVerCatalogo }) {
  const [i, setI] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (pausado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setTimeout(() => setI((v) => (v + 1) % FRASES.length), INTERVALO_MS);
    return () => clearTimeout(t);
  }, [i, pausado]);

  return (
    <section className="frases" aria-label="Curvy Vup" onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}>
      <div className="frases__pista" aria-live="polite">
        {FRASES.map((f, idx) => (
          <p key={f} className={`frases__frase${idx === i ? " frases__frase--activa" : ""}`} aria-hidden={idx !== i}>{f}</p>
        ))}
      </div>
      <button type="button" className="btn btn--claro frases__boton" onClick={onVerCatalogo}>Ver todo el catálogo →</button>
    </section>
  );
}

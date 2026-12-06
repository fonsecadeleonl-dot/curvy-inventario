import { SILUETAS_ILUSTRADAS } from "./siluetasIlustradas.js";

// Silueta del cuerpo (ilustración de Magnific/Freepik) en un solo color: toma currentColor.
// cuerpo = id de la spec (reloj_arena, pera, manzana, rectangulo, triangulo_invertido).
export default function SiluetaIlustrada({ cuerpo, alto = 40 }) {
  const s = SILUETAS_ILUSTRADAS[cuerpo];
  if (!s) return null;
  const [, , w, h] = s.viewBox.split(" ").map(Number);
  return (
    <svg viewBox={s.viewBox} height={alto} width={(alto * w) / h} fill="currentColor" aria-hidden="true" focusable="false" style={{ display: "block" }}>
      {s.d.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

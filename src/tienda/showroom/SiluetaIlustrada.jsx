import { SILUETAS_RIEL } from "./siluetasRiel.js";

// Silueta del cuerpo para el riel (dibujo propio de Curvy): de frente, brazos pegados, sin cabello,
// mismo alto y mismo contorno en los 5 cuerpos; un solo color (currentColor).
// cuerpo = id de la spec (reloj_arena, pera, manzana, rectangulo, triangulo_invertido).
export default function SiluetaIlustrada({ cuerpo, alto = 44 }) {
  const s = SILUETAS_RIEL[cuerpo];
  if (!s) return null;
  const [, , w, h] = s.viewBox.split(" ").map(Number);
  return (
    <svg viewBox={s.viewBox} height={alto} width={(alto * w) / h} fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round"
      aria-hidden="true" focusable="false" style={{ display: "block" }}>
      {s.d.map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

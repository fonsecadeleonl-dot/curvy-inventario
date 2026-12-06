// Siluetas de tipo de cuerpo (SVG en línea, relleno Rich Wood) y maniquí del banner del Probador.
// Ids de cuerpo = docs/showroom-spec.json → datos_firestore.campos_nuevos.showroom.imagenes.

// Medio ancho del cuerpo en cada altura (viewBox 0 0 100 140, eje en x = 50).
const FORMAS = {
  reloj_arena:         { hombro: 17, busto: 19, cintura: 11, cadera: 21 },
  pera:                { hombro: 14, busto: 15, cintura: 12, cadera: 24 },
  manzana:             { hombro: 17, busto: 20, cintura: 21, cadera: 19 },
  rectangulo:          { hombro: 16, busto: 17, cintura: 15.5, cadera: 17 },
  triangulo_invertido: { hombro: 22, busto: 20, cintura: 14, cadera: 15 },
};

// Curva suave por los puntos: Q en cada punto hasta el punto medio del siguiente.
const suave = (puntos) => puntos.slice(1).map((p, i) => {
  const sig = puntos[i + 2];
  if (!sig) return `L${p[0]} ${p[1]}`;
  return `Q${p[0]} ${p[1]} ${(p[0] + sig[0]) / 2} ${(p[1] + sig[1]) / 2}`;
}).join(" ");

// Contorno: cuello → hombro → busto → cintura → cadera → pierna externa → tobillo → entrepierna, y espejo.
function contorno({ hombro, busto, cintura, cadera }) {
  const lado = (s) => [
    [50 + s * 5, 24], [50 + s * (hombro - 2), 29], [50 + s * hombro, 33], [50 + s * busto, 48], [50 + s * cintura, 64],
    [50 + s * cadera, 80], [50 + s * (cadera * 0.82), 98], [50 + s * 10, 118], [50 + s * 8, 134],
  ];
  const izq = lado(-1);
  const der = lado(1).reverse();
  const tobilloIzq = [50 - 3, 134];
  const tobilloDer = [50 + 3, 134];
  return [
    `M${izq[0][0]} ${izq[0][1]}`, suave(izq),
    `L${tobilloIzq[0]} ${tobilloIzq[1]}`, `L49 90 L51 90`, `L${tobilloDer[0]} ${tobilloDer[1]}`,
    `L${der[0][0]} ${der[0][1]}`, suave(der), "Z",
  ].join(" ");
}

export function SiluetaCuerpo({ cuerpo, alto = 72, color = "var(--c-wood)" }) {
  const forma = FORMAS[cuerpo] || FORMAS.rectangulo;
  return (
    <svg viewBox="0 0 100 140" height={alto} width={(alto * 100) / 140} aria-hidden="true" focusable="false" style={{ display: "block" }}>
      <circle cx="50" cy="13" r="9" fill={color} />
      <path d={contorno(forma)} fill={color} />
    </svg>
  );
}

// Maniquí de costura en Silk con líneas punteadas Deep en busto, cintura y cadera; corazón firma Cashmere.
export function Maniqui({ alto = 150 }) {
  const torso = "M38 18 Q50 14 62 18 Q72 22 76 30 Q80 44 72 58 Q66 68 68 80 Q76 96 74 112 Q62 120 50 120 Q38 120 26 112 Q24 96 32 80 Q34 68 28 58 Q20 44 24 30 Q28 22 38 18 Z";
  return (
    <svg viewBox="0 0 100 170" height={alto} width={(alto * 100) / 170} aria-hidden="true" focusable="false" style={{ display: "block" }}>
      <rect x="47" y="6" width="6" height="12" rx="3" fill="var(--c-silk)" stroke="var(--c-blush)" strokeWidth="1.5" />
      <path d={torso} fill="var(--c-silk)" stroke="var(--c-blush)" strokeWidth="1.5" />
      <path d="M50 120 V156 M36 162 Q50 152 64 162" fill="none" stroke="var(--c-blush)" strokeWidth="3" strokeLinecap="round" />
      <g fill="none" stroke="var(--c-deep)" strokeWidth="1.6" strokeDasharray="4 3" strokeLinecap="round">
        <path d="M23 42 Q50 52 77 42" />
        <path d="M29 62 Q50 70 71 62" />
        <path d="M29 92 Q50 102 71 92" />
      </g>
      <path d="M86 18 C82 12 74 15 77 22 C79 27 86 31 86 31 C86 31 93 27 95 22 C98 15 90 12 86 18 Z" fill="none" stroke="var(--c-cashmere)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

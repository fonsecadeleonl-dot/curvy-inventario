// Íconos de línea del showroom (mismo trazo que src/tienda/iconos.jsx; color = currentColor).
const base = (size) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: "false",
});

export const IconoCheck = ({ size = 14 }) => (
  <svg {...base(size)} strokeWidth={2.6}><path d="M5 12.5 10 17 19 7.5" /></svg>
);

export const IconoAnterior = ({ size = 22 }) => (
  <svg {...base(size)}><path d="M15 5 8 12l7 7" /></svg>
);

export const IconoSiguiente = ({ size = 22 }) => (
  <svg {...base(size)}><path d="m9 5 7 7-7 7" /></svg>
);

export const IconoVolver = ({ size = 22 }) => (
  <svg {...base(size)}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);

// Cinta métrica (cabecera "Medir en mi cuerpo").
export const IconoCinta = ({ size = 24 }) => (
  <svg {...base(size)}>
    <rect x="3" y="6" width="13" height="12" rx="6" />
    <circle cx="9.5" cy="12" r="2.2" />
    <path d="M16 15h5v3h-5M18 15v1.5M20 15v1.5" />
  </svg>
);

// Estrella llena hasta `relleno` (0 a 1), para el promedio de reseñas reales.
export const IconoEstrella = ({ size = 15, relleno = 1, id }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id}>
        <stop offset={relleno} stopColor="var(--c-deep)" />
        <stop offset={relleno} stopColor="var(--c-blush)" />
      </linearGradient>
    </defs>
    <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" fill={`url(#${id})`} />
  </svg>
);

// Mano que desliza (pista del celular).
export const IconoMano = ({ size = 28 }) => (
  <svg {...base(size)}>
    <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4.5a5.5 5.5 0 0 1-5.5 5.5h-1A5.5 5.5 0 0 1 6 17.2L4.3 13.6a1.4 1.4 0 0 1 2.4-1.4L9 15" />
  </svg>
);

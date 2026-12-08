// Íconos de línea de la tienda (SVG en línea, color = currentColor). Tamaño por defecto 26px (menú inferior).
const base = (size) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: "false",
});

export const IconoCasa = ({ size = 26 }) => (
  <svg {...base(size)}>
    <path d="M3.5 10.5 12 3.5l8.5 7" />
    <path d="M5.5 9v11h13V9" />
    <path d="M10 20v-5.5h4V20" />
  </svg>
);

export const IconoPercha = ({ size = 26 }) => (
  <svg {...base(size)}>
    <path d="M12 7.5a2 2 0 1 1 2-2" />
    <path d="M12 7.5v1.5L2.8 15.6a1.3 1.3 0 0 0 .8 2.4h16.8a1.3 1.3 0 0 0 .8-2.4L12 9" />
  </svg>
);

// Silueta de mujer con cinta métrica cruzada a la cintura (Probador).
export const IconoProbador = ({ size = 26 }) => (
  <svg {...base(size)}>
    <circle cx="12" cy="3.8" r="1.8" />
    <path d="M9.6 7.2c-1 1.3-1.2 2.9-.6 4.3.4 1-.9 1.6-1.4 3.4L6.8 20.5h10.4l-.8-5.6c-.5-1.8-1.8-2.4-1.4-3.4.6-1.4.4-3-.6-4.3" />
    <path d="M7.4 12.6c3 1 6.2 1 9.2 0" />
    <path d="M9.5 13.1v.9M12 13.4v.9M14.5 13.1v.9" />
  </svg>
);

export const IconoBolsa = ({ size = 26 }) => (
  <svg {...base(size)}>
    <path d="M5 8h14l-1 12.5H6L5 8Z" />
    <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
  </svg>
);

export const IconoCorazon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
  </svg>
);

export const IconoMenu = ({ size = 24 }) => (
  <svg {...base(size)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const IconoCerrar = ({ size = 24 }) => (
  <svg {...base(size)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

// Barra superior de escritorio (8-dic-2026): camión, candado y redes.
export const IconoCamion = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M2.5 6.5h11v9.5h-11z" />
    <path d="M13.5 9.5h4l3 3.5v3h-7" />
    <circle cx="6.5" cy="17.5" r="1.7" />
    <circle cx="17" cy="17.5" r="1.7" />
  </svg>
);

export const IconoCandado = ({ size = 18 }) => (
  <svg {...base(size)}>
    <rect x="5" y="10.5" width="14" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    <path d="M12 14.5v2.5" />
  </svg>
);

export const IconoInstagram = ({ size = 18 }) => (
  <svg {...base(size)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r=".6" fill="currentColor" />
  </svg>
);

export const IconoTiktok = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8" />
    <path d="M14 3.5c.4 2.6 2.2 4.4 5 4.6" />
  </svg>
);

export const IconoFacebook = ({ size = 18 }) => (
  <svg {...base(size)}>
    <path d="M14.5 20.5v-7.5h2.6l.4-3h-3V8.2c0-.9.3-1.5 1.6-1.5h1.6V4a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1V10H8.7v3h2.6v7.5" />
  </svg>
);

// Percha de línea para el carrito vacío (trazo Madera, círculo Cashmere suave detrás; Cashmere nunca como texto).
export default function IlustracionPercha({ size = 132 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 132 132" fill="none" aria-hidden="true" focusable="false">
      <circle cx="66" cy="70" r="56" fill="var(--c-cashmere-suave)" />
      <g stroke="var(--c-wood)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M66 46a8 8 0 1 1 8-8" />
        <path d="M66 46v6L26 80a4 4 0 0 0 2.4 7.2h75.2A4 4 0 0 0 106 80L66 52" />
        <path d="M44 96h44" opacity=".35" />
      </g>
    </svg>
  );
}

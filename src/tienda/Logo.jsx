// Logo de texto "CURVY.VUP" en Rich Wood; en el header móvil lleva corazón de línea y firma manuscrita debajo.
// firma: texto del lema (escritorio usa "Moda que abraza tus curvas." con punto).
export default function Logo({ conFirma = false, firma = "Moda que abraza tus curvas", onClick }) {
  return (
    <a href="#/" onClick={onClick} aria-label="Curvy Vup, ir al inicio" className="tienda-logo">
      <span className="tienda-logo__marca">CURVY.VUP{conFirma && (
        <svg className="tienda-logo__corazon" viewBox="0 0 24 22" width="20" height="18" aria-hidden="true">
          <path d="M12 20s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 5.8-8 11-8 11z" fill="none" stroke="var(--c-deep)" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )}</span>
      {conFirma && <span className="tienda-logo__firma">{firma}</span>}
      <style>{`
        .tienda-logo { display: inline-flex; flex-direction: column; align-items: flex-start; text-decoration: none; color: var(--c-wood); line-height: 1; }
        .tienda-logo__marca { font-family: var(--font-display); font-weight: 600; font-size: 20px; letter-spacing: .08em; color: var(--c-wood); display: inline-flex; align-items: flex-start; gap: 2px; }
        .tienda-logo__corazon { margin-top: -6px; }
        .tienda-logo__firma { font-family: var(--font-manuscrita); font-size: 16px; color: var(--c-deep); margin-top: 2px; white-space: nowrap; }
        /* Celular: el lema "Moda que abraza tus curvas" es más largo; más pequeño para no chocar con la lupa */
        @media (max-width: 768px) { .tienda-logo__firma { font-size: 13px; } }
      `}</style>
    </a>
  );
}

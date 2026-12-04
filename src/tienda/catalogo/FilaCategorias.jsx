// Fila de categorías con scroll horizontal (TODO · VESTIDOS · … · OFERTAS · NUEVO). Un toque = un filtro.
export default function FilaCategorias({ chips, activa, onElegir }) {
  return (
    <nav className="fila-chips" aria-label="Categorías">
      {chips.map((c) => {
        const esActiva = c.id === activa;
        return (
          <button key={c.id || "todo"} type="button" aria-pressed={esActiva} onClick={() => onElegir(c.id)}
            className={`chip-catalogo chip-catalogo--categoria${esActiva ? " chip-catalogo--activo" : ""}`}>
            {c.etiqueta}
          </button>
        );
      })}
    </nav>
  );
}

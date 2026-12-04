// Fila de tallas S–4XL. Tocar la talla activa la quita.
export default function FilaTallas({ tallas, activa, onElegir }) {
  return (
    <div className="fila-chips" role="group" aria-label="Talla">
      {tallas.map((t) => {
        const esActiva = t === activa;
        return (
          <button key={t} type="button" aria-pressed={esActiva} onClick={() => onElegir(esActiva ? "" : t)}
            className={`chip-catalogo chip-catalogo--talla${esActiva ? " chip-catalogo--activo" : ""}`}>
            {t}
          </button>
        );
      })}
    </div>
  );
}

// Contenido mínimo para rutas aún sin construir: título + "Pronto" (o texto y botón propios).
export default function PaginaPronto({ titulo, texto = "Pronto", accion = null }) {
  return (
    <section style={{ minHeight: "50vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: "48px 24px", textAlign: "center", fontFamily: "var(--font-text)" }}>
      <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 28, lineHeight: 1.05, color: "var(--c-wood)" }}>{titulo}</h1>
      <p style={{ margin: 0, fontSize: 16, color: "var(--c-wood-suave)" }}>{texto}</p>
      {accion && (
        <button type="button" onClick={accion.onClick} className="btn btn--primario">{accion.texto}</button>
      )}
    </section>
  );
}

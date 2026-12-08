import { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import { collection, getDocs, addDoc, query, where, serverTimestamp } from "firebase/firestore";
import { EtiquetaIdealPara, SelectorCuerpo, TablaMedidas, BotonesAsesoria } from "./ProbadorFicha.jsx";
import { tieneProbador } from "../probador.js";
import { fmt, nombreDe, ofertaVigente, precioEfectivo, diasParaVencer, porcentajeDescuento } from "../utils.jsx";
import { NUMERO_WA, IG_URL, IG_HANDLE, waLink } from "../tienda/lib/contacto.js";
import { IconoCasa, IconoPercha, IconoCorazon } from "../tienda/iconos.jsx";
import { ORDEN_TALLAS, tieneImagen } from "../tienda/lib/prenda.js";
import { RUTAS, construirHash } from "../tienda/lib/rutas.js";
import { idCategoria } from "../tienda/catalogo/filtros.js";

const TALLAS_PLUS = ["XL", "2XL", "3XL", "4XL"];

// Tallas con unidades > 0, en el orden de ORDEN_TALLAS y luego cualquier otra talla rara que venga en stockPorTalla.
// Prendas viejas sin stockPorTalla caen a su campo `talla` (mismo criterio que el filtro de tallas del catálogo).
const tallasConStock = (p) => {
  const stock = p?.stockPorTalla;
  if (!stock) return p?.talla ? [p.talla] : [];
  const conUnidades = (t) => Number(stock[t] || 0) > 0;
  const extras = Object.keys(stock).filter((t) => !ORDEN_TALLAS.includes(t) && conUnidades(t));
  return [...ORDEN_TALLAS.filter(conUnidades), ...extras];
};

// Tamaños mínimos de lectura para el público (señoras, mayoría en celular): texto 14px, etiquetas 12px,
// precios y botones 16px, áreas táctiles de 44px. Pisa las clases de curvy-vup-tokens.css solo dentro
// del catálogo público (.cv-legible) para no cambiar el resto de la app.
const CSS_LEGIBLE = `
  .cv-legible .btn { font-size: 16px; letter-spacing: normal; text-transform: none; min-height: 48px; justify-content: center; }
  .cv-legible .btn--texto { min-height: 44px; }
  .cv-legible .producto__categoria { font-size: 13px; letter-spacing: 0.06em; }
  .cv-legible .producto__nombre { font-size: 16px; }
  .cv-legible .producto__precio { font-size: 17px; }
  .cv-legible .producto__tallas { font-size: 14px; color: var(--c-wood-suave); margin: 4px 0 0; line-height: 1.35; }
  .cv-legible .producto__tallas--agotada { color: var(--c-wood-suave); font-weight: 600; }
`;

/* ── PRECIO CON OFERTA (oferta grande + badge -X% + tachado) ─ */
function PrecioConOferta({ p, fontSize = 15, fontWeight = 800, colorBase = "var(--c-deep)", oscuro = false, compacto = false, etiqueta = null, mostrarContador = true }) {
  const colorEtiqueta = oscuro ? "rgba(255,255,255,0.85)" : "var(--c-wood-suave)";
  if (!ofertaVigente(p)) return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8 }}>
      {etiqueta && <span style={{ fontSize: 13, color: colorEtiqueta, fontWeight: 600 }}>{etiqueta}</span>}
      <span style={{ fontSize, fontWeight, color: oscuro ? "#fff" : colorBase }}>{fmt(p.precioVenta)}</span>
    </span>
  );
  const pct = porcentajeDescuento(p);
  const dias = diasParaVencer(p);
  return (
    <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span className={compacto ? "precio-oferta-linea" : undefined} style={{ display: "inline-flex", alignItems: "baseline", gap: 8, flexWrap: compacto ? "wrap" : "nowrap" }}>
        {etiqueta && <span style={{ fontSize: 13, color: colorEtiqueta, fontWeight: 600 }}>{etiqueta}</span>}
        <span className={compacto ? "po-num" : undefined} style={{ fontSize, fontWeight, color: oscuro ? "#fff" : "var(--c-deep)" }}>{fmt(p.precioOferta)}</span>
        <span className={compacto ? "po-badge" : undefined} style={{ fontSize: Math.max(12, Math.round(fontSize * 0.5)), fontWeight: 700, color: oscuro ? "#fff" : "var(--c-deep)", background: oscuro ? "rgba(255,255,255,0.2)" : "var(--c-cashmere-suave)", padding: "2px 7px", borderRadius: 10, whiteSpace: "nowrap" }}>-{pct}%</span>
        <span className={compacto ? "po-tachado" : undefined} style={{ fontSize: Math.max(12, Math.round(fontSize * 0.65)), fontWeight: 500, color: oscuro ? "rgba(255,255,255,0.65)" : "var(--c-wood-suave)", textDecoration: "line-through", whiteSpace: "nowrap" }}>{fmt(p.precioVenta)}</span>
      </span>
      {mostrarContador && dias !== null && (
        <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: oscuro ? "rgba(255,255,255,0.75)" : "var(--c-wood-suave)" }}>
          {dias === 0 ? "Termina hoy" : dias === 1 ? "Termina en 1 día" : `Termina en ${dias} días`}
        </span>
      )}
    </span>
  );
}

/* ── DOTS DE FOTOS (indicador de cantidad, interactivo o solo visual) ─── */
function DotsFotos({ cantidad, activo = 0, arriba = false }) {
  if (cantidad <= 1) return null;
  return (
    <div className={arriba ? "dots-fotos dots-arriba" : "dots-fotos"}>
      {Array.from({ length: cantidad }).map((_, i) => (
        <span key={i} className={i === activo ? "dot-activo" : ""} />
      ))}
    </div>
  );
}

/* ── IMAGEN DE TARJETA CON FADE AL HOVER (desktop, 2+ fotos) ───
   El contenedor padre necesita className="img-hover-wrap" para que
   el :hover se detecte sobre él, no sobre las imágenes superpuestas. */
function ImagenTarjetaHover({ imagenes, alt, imgStyle }) {
  const principal = imagenes?.[0];
  const segunda = imagenes?.[1];
  return (
    <>
      <img src={principal} alt={alt} loading="lazy" decoding="async" className={segunda ? "img-a" : undefined} style={imgStyle} />
      {segunda && <img src={segunda} alt={alt} loading="lazy" decoding="async" className="img-b" style={imgStyle} />}
    </>
  );
}

/* ── ICONOS ─────────────────────────────────────────── */
export const SearchIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const InstagramIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
export const WhatsappIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);
/* ── CARGA — reloj de arena en el área de la página (Tienda.jsx deja header y menús visibles) ── */
const FRASES_CARGA = [
  "Eligiendo tu talla perfecta...", "Preparando las últimas referencias...", "Acomodando el catálogo...",
  "Casi listo para verte hermosa...", "Revisando las costuras...", "Combinando el look...", "Colgando prendas nuevas...",
  "Confirmando las tallas disponibles...", "Refrescando el catálogo...", "Arreglando el escaparate...",
];

export function LoaderReloj() {
  const [mensaje] = useState(() => FRASES_CARGA[Math.floor(Math.random() * FRASES_CARGA.length)]);

  return (
    <div role="status" aria-live="polite" style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", fontFamily: "var(--font-text)" }}>
      <style>{`
        @keyframes flotar { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
        @keyframes puntito { 0%, 100% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.5); opacity: 1; } }
        @keyframes arena-arriba { from { transform: scaleY(1); } to { transform: scaleY(0.1724); } }
        @keyframes arena-abajo { from { transform: scaleY(0.1724); } to { transform: scaleY(1); } }
        @keyframes arena-hilo { 0%, 6% { opacity: 0; transform: scaleY(0.333); } 8% { opacity: 0.7; } 92% { opacity: 0.7; transform: scaleY(1); } 94%, 100% { opacity: 0; transform: scaleY(1); } }
        .arena-arriba-rect { transform-origin: 40px 70px; animation: arena-arriba 5s linear infinite; }
        .arena-abajo-rect { transform-origin: 40px 118px; animation: arena-abajo 5s linear infinite; }
        .arena-hilo-linea { transform-origin: 40px 60px; animation: arena-hilo 5s linear infinite; }
      `}</style>
      <div style={{ marginBottom: 24, animation: "flotar 4s ease-in-out infinite" }}>
        <svg width={64} height={96} viewBox="0 0 80 120" fill="none" aria-hidden="true">
          <defs>
            <clipPath id="clipArriba"><path d="M14 12 L66 12 L40 60 Z" /></clipPath>
            <clipPath id="clipAbajo"><path d="M14 108 L66 108 L40 60 Z" /></clipPath>
          </defs>
          <rect x="8" y="4" width="64" height="8" rx="4" fill="var(--c-deep)" />
          <rect x="8" y="108" width="64" height="8" rx="4" fill="var(--c-deep)" />
          <line x1="14" y1="8" x2="14" y2="116" stroke="var(--c-deep)" strokeWidth="4" strokeLinecap="round" />
          <line x1="66" y1="8" x2="66" y2="116" stroke="var(--c-deep)" strokeWidth="4" strokeLinecap="round" />
          <path d="M14 12 L66 12 L40 60 Z" fill="var(--c-blush)" />
          <path d="M14 108 L66 108 L40 60 Z" fill="var(--c-blush)" />
          <g clipPath="url(#clipArriba)"><rect className="arena-arriba-rect" x="14" y="12" width="52" height="58" fill="var(--c-deep)" /></g>
          <g clipPath="url(#clipAbajo)"><rect className="arena-abajo-rect" x="14" y="60" width="52" height="58" fill="var(--c-deep)" /></g>
          <line className="arena-hilo-linea" x1="40" y1="60" x2="40" y2="75" stroke="var(--c-deep)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <p style={{ fontSize: 16, fontWeight: 600, color: "var(--c-wood)", textAlign: "center", maxWidth: 320, lineHeight: 1.4, margin: "0 0 20px" }}>{mensaje}</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ width: i === 2 ? 10 : 6, height: i === 2 ? 10 : 6, borderRadius: "50%", background: i === 2 ? "var(--c-deep)" : "var(--c-blush)", animation: `puntito 1.6s ease-in-out ${i * 0.15}s infinite` }} />
        ))}
      </div>
    </div>
  );
}

/* ── BUSCADOR DE PRENDAS (antes dentro del Navbar; lo abre la lupa de los headers) ── */
export function BuscadorPrendas({ prendas = [], onProductoClick, onVerTodos, onCerrar }) {
  const [busqueda, setBusqueda] = useState("");
  const [mostrarResultados, setMostrarResultados] = useState(false);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCerrar]);

  const resultados = busqueda.trim().length > 0
    ? prendas.filter((p) => tieneImagen(p) && (nombreDe(p) || "").toLowerCase().includes(busqueda.toLowerCase()))
    : [];

  const irAProducto = (p) => { onProductoClick(p); onCerrar(); };
  const verTodos = () => { if (busqueda.trim()) { onVerTodos(busqueda.trim()); onCerrar(); } };

  return (
    <>
      <div onClick={onCerrar} style={{ position: "fixed", inset: 0, background: "rgba(48,22,15,0.45)", zIndex: 690, animation: "fadeIn 0.2s ease" }} />
      <div role="dialog" aria-label="Buscar prendas" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 700, padding: "12px 16px", background: "var(--c-silk-claro)", boxShadow: "var(--sombra-tarjeta)", animation: "slideDown 0.2s ease" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--c-silk)", border: "1.5px solid var(--c-blush)", borderRadius: 50, padding: "4px 8px 4px 20px", color: "var(--c-wood)" }}>
            <SearchIcon size={18} />
            <input autoFocus type="search" placeholder="¿Qué estás buscando hoy?" value={busqueda} aria-label="Buscar prendas"
              onChange={(e) => { setBusqueda(e.target.value); setMostrarResultados(true); }}
              onKeyDown={(e) => { if (e.key === "Enter") verTodos(); }}
              onFocus={() => setMostrarResultados(true)}
              onBlur={() => setTimeout(() => setMostrarResultados(false), 160)}
              style={{ border: "none", background: "transparent", fontSize: 16, color: "var(--c-wood)", width: "100%", outline: "none", fontFamily: "var(--font-text)" }} />
            <button onClick={onCerrar} aria-label="Cerrar búsqueda" style={{ background: "none", border: "none", color: "var(--c-wood-suave)", fontSize: 24, cursor: "pointer", lineHeight: 1, minWidth: 44, minHeight: 44, flexShrink: 0 }}>×</button>
          </div>
          {mostrarResultados && resultados.length > 0 && (
            <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, background: "var(--c-silk-claro)", borderRadius: 16, border: "1.5px solid var(--c-blush)", boxShadow: "var(--sombra-tarjeta)", zIndex: 700, overflow: "hidden" }}>
              {resultados.slice(0, 6).map((p) => {
                const img = p.imagenes?.[0] || p.imagen;
                return (
                  <div key={p.id} onMouseDown={() => irAProducto(p)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", cursor: "pointer" }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "var(--c-cashmere-suave)"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                    {img && <img src={img} alt="" style={{ width: 42, height: 42, borderRadius: 8, objectFit: "cover", objectPosition: "top", flexShrink: 0 }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--c-wood)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nombreDe(p)}</p>
                      <p style={{ margin: 0, fontSize: 14, color: "var(--c-deep)", fontWeight: 700 }}>{fmt(p.precioVenta)} · {p.categoria}</p>
                    </div>
                  </div>
                );
              })}
              {resultados.length > 6 && (
                <div onMouseDown={verTodos} style={{ padding: "14px", borderTop: "1px solid var(--c-cashmere-suave)", fontSize: 15, fontWeight: 700, color: "var(--c-deep)", cursor: "pointer", textAlign: "center" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "var(--c-cashmere-suave)"} onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                  Ver los {resultados.length} resultados
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </>
  );
}

/* ── SECCIÓN CÓMO COMPRAR (3 pasos) ─────────────────── */
const PASOS_COMPRA = [
  { Icono: IconoPercha, texto: "Elige tu prenda y tu talla" },
  { Icono: WhatsappIcon, texto: "Pide por WhatsApp" },
  { Icono: IconoCasa, texto: "Paga por Nequi, Bancolombia, Efecty o PSE y recibe en casa" },
];

export function SeccionComoComprar() {
  return (
    <section id="como-comprar" className="home-banda" style={{ padding: "52px 20px", background: "var(--c-silk-claro)" }}>
      <div className="home-ancho" style={{ maxWidth: 1100, margin: "0 auto" }}>
        <h2 className="home-titulo" style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(24px,4vw,32px)", fontWeight: 700, color: "var(--c-wood)", margin: "0 0 32px", textAlign: "center" }}>Cómo comprar</h2>
        <ol className="como-comprar-grid">
          {PASOS_COMPRA.map((paso, idx) => (
            <li key={paso.texto} style={{ display: "flex", alignItems: "center", gap: 16, background: "#fff", borderRadius: 16, padding: "20px", border: "1px solid var(--c-cashmere-suave)", boxShadow: "0 2px 12px rgba(200,21,106,0.06)", minWidth: 0 }}>
              <span aria-hidden="true" style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--c-blush)", color: "var(--c-deep)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><paso.Icono size={28} /></span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "var(--c-deep)", marginBottom: 4 }}>Paso {idx + 1}</span>
                <span style={{ display: "block", fontSize: 18, fontWeight: 600, color: "var(--c-wood)", lineHeight: 1.35 }}>{paso.texto}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── SECCIÓN CTA MEDIO ──────────────────────────────── */
export function SeccionCTA({ onVerCatalogo }) {
  return (
    <section className="home-banda" style={{ background: "var(--c-deep)", padding: "52px 20px" }}>
      <div className="home-ancho" style={{ maxWidth: 900, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#fff", flex: "1 1 240px" }}>
          <p style={{ fontSize: 16, margin: "0 0 12px", fontWeight: 500 }}>Moda que abraza tus curvas</p>
          <p style={{ fontSize: 16, margin: "0 0 12px", fontWeight: 500 }}>Tallas S a 4XL</p>
          <p style={{ fontSize: 16, margin: 0, fontWeight: 500 }}>Envíos a toda Colombia</p>
        </div>
        <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ color: "rgba(255,255,255,0.88)", margin: 0, fontSize: 14 }}>100% seleccionado para ti</p>
          <p style={{ color: "rgba(255,255,255,0.88)", margin: 0, fontSize: 14 }}>Envíos a toda Colombia</p>
          <button onClick={onVerCatalogo} className="btn btn--claro" style={{ width: "fit-content", boxShadow: "0 4px 20px rgba(0,0,0,0.15)" }}>
            Ver todo el catálogo →
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── SECCIÓN INSTAGRAM ──────────────────────────────── */
export function SeccionInstagram({ fotos }) {
  return (
    <section className="home-banda" style={{ background: "var(--c-silk-claro)", padding: "52px 20px", textAlign: "center" }}>
      <div className="home-ancho" style={{ maxWidth: 900, margin: "0 auto" }}>
        <h2 className="home-titulo" style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(20px,4vw,30px)", fontWeight: 700, color: "var(--c-wood)", margin: "0 0 8px" }}>Síguenos en Instagram</h2>
        <a href={IG_URL} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "var(--c-deep)", fontWeight: 700, fontSize: 16, textDecoration: "none", marginBottom: 32 }}>
          <InstagramIcon size={18} /> {IG_HANDLE}
        </a>
        <div className="ig-grid">
          {fotos.slice(0, 6).map((p) => {
            const img = p.imagenes?.[0] || p.imagen;
            return (
              <a key={p.id} href={IG_URL} target="_blank" rel="noopener noreferrer" style={{ aspectRatio: "1/1", display: "block", borderRadius: 12, overflow: "hidden", background: "var(--c-silk-claro)" }}>
                {img ? <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-deep)" }}><InstagramIcon size={32} /></div>}
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── FOOTER ──────────────────────────────────────────── */
export function Footer() {
  return (
    <footer id="cambios" className="home-banda" style={{ background: "var(--c-wood)", color: "#fff", padding: "52px 20px 0" }}>
      <div className="home-ancho" style={{ maxWidth: 1100, margin: "0 auto" }}>
        <div className="footer-grid">
          <div>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 800, color: "var(--c-deep)", margin: "0 0 18px" }}>Curvy Vup</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <a href={waLink("")} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 9, color: "var(--c-blush)", textDecoration: "none", fontSize: 15, minHeight: 44 }}><WhatsappIcon size={18} /> WhatsApp</a>
              <a href={IG_URL} target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 9, color: "var(--c-blush)", textDecoration: "none", fontSize: 15, minHeight: 44 }}><InstagramIcon size={18} /> {IG_HANDLE}</a>
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 13, color: "var(--c-deep)", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: 1 }}>Información</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[{ titulo: "Política de cambios", desc: "5 días para cambios por talla" }, { titulo: "Guía de tallas", desc: "Encuentra tu talla, de la S a la 4XL" }, { titulo: "Envíos a Colombia", desc: "Despachamos a todo el país" }].map((it) => (
                <div key={it.titulo} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <p style={{ fontSize: 15, fontWeight: 600, color: "var(--c-cashmere-suave)", margin: "0 0 2px" }}>{it.titulo}</p>
                    <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", margin: 0 }}>{it.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 13, color: "var(--c-deep)", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: 1 }}>Síguenos en</p>
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <a href={IG_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="footer-red" style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-deep)", textDecoration: "none" }}><InstagramIcon size={18} /></a>
              <a href={waLink("")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="footer-red" style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", color: "#25D366", textDecoration: "none" }}><WhatsappIcon size={18} /></a>
            </div>
            <p style={{ fontSize: 14, color: "var(--c-wood-suave)", margin: 0 }}>Hecho para mujeres reales</p>
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)", marginTop: 44, padding: "20px 0" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {["Nequi", "Bancolombia", "Efecty", "PSE"].map((m) => (
                <span key={m} style={{ background: "rgba(255,255,255,0.07)", color: "var(--c-blush)", fontSize: 13, fontWeight: 700, padding: "6px 14px", borderRadius: 20, border: "1px solid rgba(255,255,255,0.1)" }}>{m}</span>
              ))}
            </div>
            <p style={{ color: "var(--c-wood-suave)", fontSize: 13, margin: 0 }}>Copyright {new Date().getFullYear()} © Curvy Vup</p>
            {/* Atribución obligatoria de la licencia gratis de Magnific/Freepik (ilustraciones de tipos de cuerpo, solo en celular). */}
            <p className="footer-credito">
              Ilustraciones: <a href="https://www.magnific.com" target="_blank" rel="noopener noreferrer">Designed by Magnific</a> (Freepik)
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ── TALLAS DISPONIBLES EN TARJETA ("Tallas: XL, 2XL" o "Agotada") ─ */
function TallasTarjeta({ p }) {
  const tallas = tallasConStock(p);
  if (!tallas.length) return <p className="producto__tallas producto__tallas--agotada">Agotada</p>;
  return <p className="producto__tallas">Tallas: {tallas.join(", ")}</p>;
}

/* ── TARJETA EDITORIAL — SOLO "Ofertas de la Semana" (home + ver todas) ─ */
function BarraProgresoFotos({ cantidad, activo = 0 }) {
  if (cantidad <= 1) return null;
  return (
    <div style={{ display: "flex", gap: 3, padding: "6px 1px 0" }}>
      {Array.from({ length: cantidad }).map((_, i) => (
        <span key={i} style={{ flex: 1, height: 2.5, borderRadius: 2, background: i === activo ? "var(--brand)" : "var(--bg-alt)", transition: "background 200ms ease" }} />
      ))}
    </div>
  );
}

function TarjetaEditorial({ p, onClick, mostrarNombre = false, mostrarContador = true }) {
  const imagenes = p.imagenes?.length ? p.imagenes : (p.imagen ? [p.imagen] : []);
  const [indiceImg, setIndiceImg] = useState(0);
  const [hoverActivo, setHoverActivo] = useState(false);
  const touchRef = useRef({ x: 0 });
  // Hover en desktop asoma la 2da foto, swipe en mobile recorre todas.
  const indiceMostrado = hoverActivo && indiceImg === 0 && imagenes.length > 1 ? 1 : indiceImg;

  const onTouchStart = (e) => { touchRef.current.x = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    const delta = touchRef.current.x - e.changedTouches[0].clientX;
    if (Math.abs(delta) < 35) return;
    setIndiceImg((i) => Math.min(imagenes.length - 1, Math.max(0, i + (delta > 0 ? 1 : -1))));
  };

  return (
    <div onClick={onClick} className="producto tarjeta-hover" style={{ cursor: "pointer", minWidth: 0 }}>
      <div className="producto__figura" style={{ position: "relative", touchAction: "pan-y" }}
        onMouseEnter={() => setHoverActivo(true)} onMouseLeave={() => setHoverActivo(false)}
        onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {imagenes.length > 0 ? imagenes.map((src, i) => (
          <img key={i} src={src} alt={p.categoria || nombreDe(p)} loading="lazy" decoding="async" className="producto__img"
            style={{ position: "absolute", top: 0, left: 0, objectPosition: "top", opacity: i === indiceMostrado ? 1 : 0, transition: "opacity 250ms ease", pointerEvents: "none" }} />
        )) : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-wood-suave)" }}><IconoPercha size={32} /></div>
        )}
      </div>
      <BarraProgresoFotos cantidad={imagenes.length} activo={indiceMostrado} />
      <p className="producto__categoria">{p.categoria}</p>
      {mostrarNombre && (
        <p className="producto__nombre" style={{ lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{nombreDe(p)}</p>
      )}
      <p className="producto__precio" style={{ margin: "var(--sp-1) 0 0" }}><PrecioConOferta p={p} fontSize={17} colorBase="var(--c-deep)" compacto mostrarContador={mostrarContador} /></p>
      <TallasTarjeta p={p} />
    </div>
  );
}

function useEsMovil(breakpoint = 767) {
  const [esMovil, setEsMovil] = useState(() => window.matchMedia(`(max-width: ${breakpoint}px)`).matches);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const onChange = (e) => setEsMovil(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [breakpoint]);
  return esMovil;
}

// Mide el archivo real (no un valor fijo) para poder poner width/height en el <img>
// y que el navegador reserve el alto correcto desde el primer render, sin salto de layout.
// La medida queda atada a su src: al cambiar de imagen no se usa la medida de la anterior.
function useDimensionesImagen(src) {
  const [dim, setDim] = useState(null);
  useEffect(() => {
    if (!src) return undefined;
    let vigente = true;
    const img = new Image();
    img.onload = () => { if (vigente) setDim({ src, w: img.naturalWidth, h: img.naturalHeight }); };
    img.src = src;
    return () => { vigente = false; };
  }, [src]);
  return dim?.src === src ? dim : null;
}

function BannerOfertas({ banner }) {
  const esMovil = useEsMovil(767);
  const src = (esMovil && banner?.imagenBannerMovil) || banner?.imagenBanner;
  const dim = useDimensionesImagen(src);
  if (!src) return null;

  const contenido = (
    <img src={src} alt={banner.altBanner || ""} loading="lazy" width={dim?.w} height={dim?.h}
      style={{ width: "100%", height: "auto", display: "block" }} />
  );
  return banner.enlaceBanner
    ? <a href={banner.enlaceBanner} className="of-banner">{contenido}</a>
    : <div className="of-banner">{contenido}</div>;
}

// renderTarjetaEscritorio (opcional): desde 1024px reemplaza la grilla editorial por otra con esa tarjeta;
// en celular y tablet sigue la grilla editorial de siempre (las clases las define src/tienda/inicio/inicio.css).
export function SeccionGridEditorial({ titulo, prendas, banner, bg = "var(--c-silk-claro)", onCardClick, onVerTodas, verTodasTexto = "Ver todas →", mostrarNombre = false, mostrarContador = true, renderTarjetaEscritorio = null }) {
  if (!prendas.length) return null;
  const hayBanner = !!banner?.imagenBanner;
  return (
    <section style={{ padding: "0 0 28px", background: bg }}>
      <BannerOfertas banner={banner} />
      <div className="of-gutter seccion-head" style={{ paddingTop: hayBanner ? 28 : 40, paddingBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <h2 className="home-titulo" style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(20px,4vw,28px)", fontWeight: 700, color: "var(--c-wood)", margin: 0 }}>{titulo}{renderTarjetaEscritorio && <span className="titulo-seccion__corazon"><IconoCorazon size={34} /></span>}</h2>
        {onVerTodas && <button onClick={onVerTodas} className="btn btn--texto" style={{ flexShrink: 0, marginTop: 4 }}>{verTodasTexto}</button>}
      </div>
      <div className={renderTarjetaEscritorio ? "grilla of-gutter grilla--solo-movil" : "grilla of-gutter"}>
        {prendas.map((p) => <TarjetaEditorial key={p.id} p={p} onClick={() => onCardClick(p)} mostrarNombre={mostrarNombre} mostrarContador={mostrarContador} />)}
      </div>
      {renderTarjetaEscritorio && (
        <div className="grilla-escritorio of-gutter">
          {prendas.map((p) => <div key={p.id} className="grilla-escritorio__item">{renderTarjetaEscritorio(p)}</div>)}
        </div>
      )}
    </section>
  );
}

/* ── GUÍA DE TALLAS ──────────────────────────────────── */
// comoPagina: se muestra dentro de la página #/guia-de-tallas en vez de como hoja flotante.
export function GuiaTallas({ tallasDisp, prenda, onCerrar, comoPagina = false }) {
  const textoAyudaTalla = prenda
    ? `Hola Curvy Vup! Necesito ayuda para encontrar mi talla 📏 en esta prenda:\n🛍️ ${nombreDe(prenda)}\n🔖 Código: ${prenda.codigo}\n\n¿Qué talla me recomiendan?`
    : "Hola Curvy Vup! Necesito ayuda para encontrar mi talla 📏";
  const esPlus = tallasDisp.some((t) => TALLAS_PLUS.includes(t));
  const tabla = esPlus
    ? { headers: ["XL", "2XL", "3XL", "4XL"], filas: [
        { medida: "Busto (cm)", valores: ["96-107", "108-113", "114-119", "120-125"] },
        { medida: "Cintura (cm)", valores: ["82-93", "94-99", "100-105", "106-111"] },
        { medida: "Cadera (cm)", valores: ["106-117", "118-123", "124-129", "130-135"] },
      ], extra: { medida: "Peso aprox.", valores: ["70-90kg", "90-100kg", "100-110kg", "110-120kg"] } }
    : { headers: ["XS", "S", "M", "L", "XL"], filas: [
        { medida: "Busto (cm)", valores: ["76-81", "82-87", "88-93", "94-99", "100-105"] },
        { medida: "Cintura (cm)", valores: ["58-63", "64-69", "70-75", "76-81", "82-87"] },
        { medida: "Cadera (cm)", valores: ["84-89", "90-95", "96-101", "102-107", "108-113"] },
      ], extra: { medida: "Talla numérica", valores: ["32-34", "34-36", "36-38", "38-40", "40-42"] } };

  return (
    <div className={comoPagina ? undefined : "guia-tallas-overlay"} style={comoPagina ? { display: "flex", justifyContent: "center", padding: "24px 16px" } : { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={comoPagina ? undefined : onCerrar}>
      <div className={comoPagina ? undefined : "guia-tallas-panel"} onClick={(e) => e.stopPropagation()} style={comoPagina ? { background: "white", width: "100%", maxWidth: 750, borderRadius: 24, padding: "0 0 32px" } : { background: "white", width: "100%", maxHeight: "90vh", borderRadius: "24px 24px 0 0", overflowY: "auto", padding: "0 0 32px" }}>
        <div style={{ width: 40, height: 4, background: "var(--c-blush)", borderRadius: 2, margin: "12px auto 20px" }} />
        <div style={{ textAlign: "center", padding: "0 24px 20px", borderBottom: "2px solid var(--c-cashmere-suave)" }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "var(--c-deep)", margin: "0 0 4px" }}>Guía de Tallas</h2>
          <p style={{ fontSize: 14, color: "var(--c-wood-suave)", margin: 0 }}>{esPlus ? "Tallas Plus Size · XL al 4XL" : "Tallas Estándar · XS al XL"}</p>
        </div>
        <div style={{ padding: "20px 24px" }}>
          <p style={{ fontSize: 15, color: "var(--c-wood-suave)", marginBottom: 16, lineHeight: 1.5, background: "var(--c-silk-claro)", padding: "12px 16px", borderRadius: 12, borderLeft: "3px solid var(--c-deep)" }}>
            {esPlus ? "Mide el contorno de tu busto, cintura y cadera con una cinta métrica. Elige la talla donde más de tus medidas coincidan." : "Mide el contorno de tu busto, cintura y cadera. Si estás entre dos tallas, elige la talla mayor."}
          </p>
          <div style={{ overflowX: "auto" }}>
            <table className="guia-tallas-tabla" style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
              <thead>
                <tr style={{ background: "var(--c-deep)", color: "white" }}>
                  <th style={{ padding: "12px 8px 12px 16px", textAlign: "left", borderRadius: "12px 0 0 0" }}>Medida</th>
                  {tabla.headers.map((h) => <th key={h} style={{ padding: "12px 8px", textAlign: "center", fontWeight: 800 }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {tabla.filas.map((f, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? "var(--c-silk-claro)" : "white" }}>
                    <td style={{ padding: "12px 8px 12px 16px", fontWeight: 700, color: "var(--c-deep)", fontSize: 14 }}>{f.medida}</td>
                    {f.valores.map((v, j) => <td key={j} style={{ padding: "12px 8px", textAlign: "center", color: "var(--c-wood)" }}>{v}</td>)}
                  </tr>
                ))}
                <tr style={{ background: "var(--c-cashmere-suave)" }}>
                  <td style={{ padding: "12px 8px 12px 16px", fontWeight: 700, color: "var(--c-deep)", fontSize: 14 }}>{tabla.extra.medida}</td>
                  {tabla.extra.valores.map((v, j) => <td key={j} style={{ padding: "12px 8px", textAlign: "center", color: "var(--c-deep)", fontWeight: 600, fontSize: 13 }}>{v}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: 14, color: "var(--c-wood-suave)", margin: "12px 0 0", lineHeight: 1.5 }}>
            El peso es referencial — dos personas con el mismo peso pueden usar tallas distintas según su contextura. Prioriza las medidas de busto, cintura y cadera.
          </p>
          <div style={{ marginTop: 20, background: "var(--c-deep)", borderRadius: 14, padding: 16, color: "white", textAlign: "center" }}>
            <p style={{ fontSize: 16, margin: "0 0 8px", fontWeight: 700 }}>¿Dudas con tu talla?</p>
            <a href={waLink(textoAyudaTalla)} target="_blank" rel="noopener noreferrer" style={{ color: "white", fontSize: 15, fontWeight: 600, textDecoration: "underline", display: "inline-block", padding: "10px 0" }}>Escríbenos y te ayudamos a elegir</a>
          </div>
          {!comoPagina && <button onClick={onCerrar} style={{ width: "100%", marginTop: 16, padding: 14, minHeight: 48, background: "var(--c-silk-claro)", border: "none", borderRadius: 16, fontSize: 16, fontWeight: 700, color: "var(--c-wood-suave)", cursor: "pointer" }}>Cerrar</button>}
        </div>
      </div>
      <style>{`
        @media (min-width: 768px) {
          .guia-tallas-overlay { align-items: center !important; }
          .guia-tallas-panel { max-width: 750px !important; max-height: 85vh !important; border-radius: 24px !important; }
          .guia-tallas-tabla th:not(:first-child), .guia-tallas-tabla td:not(:first-child) { padding-left: 6px !important; padding-right: 6px !important; }
        }
      `}</style>
    </div>
  );
}

/* ── SOBRE ESTA PRENDA ──────────────────────────────── */
function SobreEstaPrenda({ prenda }) {
  const [verTodas, setVerTodas] = useState(false);
  const lista = Array.isArray(prenda.caracteristicas)
    ? prenda.caracteristicas.filter((l) => l && l.trim())
    : (prenda.caracteristicas || "").split("\n").filter((l) => l.trim());
  const visibles = verTodas ? lista : lista.slice(0, 3);
  const hayMas = lista.length > 3;

  return (
    <div style={{ background: "white", borderRadius: 20, padding: 28, marginTop: 32, border: "1px solid var(--c-cashmere-suave)", boxShadow: "0 2px 16px rgba(200,21,106,0.05)" }}>
      <style>{`@keyframes aparecer2 { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }`}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: "2px solid var(--c-cashmere-suave)" }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--c-wood)", margin: 0 }}>Sobre esta prenda</h2>
      </div>
      {lista.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--c-wood-suave)", margin: "0 0 14px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Características destacadas</p>
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {visibles.map((linea, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "11px 0", borderBottom: i < visibles.length - 1 ? "1px solid var(--c-silk-claro)" : "none", animation: "aparecer2 0.3s ease forwards", animationDelay: `${i * 0.05}s`, opacity: 0 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--c-deep)", flexShrink: 0, marginTop: 5, boxShadow: "0 2px 6px rgba(200,21,106,0.3)" }} />
                <span style={{ fontSize: 16, color: "var(--c-wood)", lineHeight: 1.6 }}>{linea.trim()}</span>
              </div>
            ))}
          </div>
          {!verTodas && hayMas && <div style={{ height: 40, marginTop: -40, background: "linear-gradient(to bottom, transparent, var(--c-silk-claro))", pointerEvents: "none", position: "relative", zIndex: 1 }} />}
          {hayMas && (
            <button onClick={() => setVerTodas((v) => !v)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--c-deep)", fontSize: 15, fontWeight: 700, cursor: "pointer", padding: "8px 0 0", minHeight: 44, marginTop: 4, fontFamily: "inherit" }}>
              {verTodas ? "Ver menos" : `Ver las ${lista.length - 3} características restantes`}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-deep)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points={verTodas ? "18 15 12 9 6 15" : "6 9 12 15 18 9"} />
              </svg>
            </button>
          )}
        </div>
      )}
      {prenda.nombre && prenda.descripcion && lista.length > 0 && <hr style={{ border: "none", borderTop: "1px solid var(--c-cashmere-suave)", margin: "20px 0" }} />}
      {prenda.nombre && prenda.descripcion && (
        <div style={{ background: "var(--c-silk-claro)", borderRadius: 14, padding: "16px 20px", borderLeft: "3px solid var(--c-deep)" }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: "var(--c-deep)", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: 1, display: "flex", alignItems: "center", gap: 6 }}>Descripción</p>
          <p style={{ fontSize: 16, color: "var(--c-wood-suave)", lineHeight: 1.7, margin: 0, whiteSpace: "pre-line" }}>{prenda.descripcion}</p>
        </div>
      )}
    </div>
  );
}

/* ── ESTRELLAS (input y display) ─────────────────────── */
function Estrellas({ valor, onChange, size = 16 }) {
  const interactivo = !!onChange;
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} onClick={interactivo ? () => onChange(n) : undefined}
          style={{ fontSize: size, color: n <= valor ? "#F5A623" : "var(--c-blush)", cursor: interactivo ? "pointer" : "default", lineHeight: 1 }}>★</span>
      ))}
    </div>
  );
}

/* ── RESEÑAS DE CLIENTAS ──────────────────────────────── */
// Montar con key={prendaId}: cada prenda arranca con su estado limpio (cargando).
function ResenasProducto({ prendaId }) {
  const [resenas, setResenas] = useState(null); // null = cargando
  const [formAbierto, setFormAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [estrellas, setEstrellas] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    getDocs(query(collection(db, "resenas"), where("prendaId", "==", prendaId)))
      .then((snap) => {
        const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        lista.sort((a, b) => (b.fecha?.toMillis?.() || 0) - (a.fecha?.toMillis?.() || 0));
        setResenas(lista);
      })
      .catch(() => setResenas([]));
  }, [prendaId]);

  const enviar = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !texto.trim() || estrellas === 0) return;
    setEnviando(true);
    try {
      await addDoc(collection(db, "resenas"), {
        prendaId, nombre: nombre.trim(), estrellas, texto: texto.trim(), fecha: serverTimestamp(),
      });
      setFormAbierto(false);
      setResenas((prev) => [{ id: "temp", prendaId, nombre: nombre.trim(), estrellas, texto: texto.trim() }, ...(prev || [])]);
    } catch {
      // si falla el envío, dejamos el form abierto para reintentar
    } finally {
      setEnviando(false);
    }
  };

  if (resenas === null) return null; // evita parpadeo de caja vacía mientras carga

  const promedio = resenas.length > 0 ? (resenas.reduce((s, r) => s + Number(r.estrellas || 0), 0) / resenas.length) : 0;

  return (
    <div style={{ background: "white", borderRadius: 20, padding: 28, marginTop: 32, border: "1px solid var(--c-cashmere-suave)", boxShadow: "0 2px 16px rgba(200,21,106,0.05)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: "2px solid var(--c-cashmere-suave)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: "var(--c-wood)", margin: 0 }}>Reseñas de clientas</h2>
          {resenas.length > 0 && <span style={{ fontSize: 14, color: "var(--c-wood-suave)", fontWeight: 600 }}>({resenas.length})</span>}
        </div>
        {resenas.length > 0 && !formAbierto && (
          <button onClick={() => setFormAbierto(true)} style={{ background: "var(--c-cashmere-suave)", border: "1px solid var(--c-cashmere)", color: "var(--c-deep)", fontSize: 15, fontWeight: 700, padding: "8px 16px", minHeight: 44, borderRadius: 22, cursor: "pointer" }}>Escribir reseña</button>
        )}
      </div>

      {resenas.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
          <Estrellas valor={Math.round(promedio)} />
          <span style={{ fontSize: 15, color: "var(--c-wood-suave)", fontWeight: 600 }}>{promedio.toFixed(1)} de 5</span>
        </div>
      )}

      {resenas.length === 0 && !formAbierto && (
        <div style={{ textAlign: "center", padding: "24px 12px" }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: "var(--c-wood)", margin: "0 0 4px" }}>Aún no hay reseñas para esta prenda</p>
          <p style={{ fontSize: 15, color: "var(--c-wood-suave)", margin: "0 0 18px" }}>Sé la primera en dejar tu reseña</p>
          <button onClick={() => setFormAbierto(true)} style={{ background: "var(--c-deep)", border: "none", color: "white", fontSize: 16, fontWeight: 700, padding: "10px 22px", minHeight: 48, borderRadius: 24, cursor: "pointer" }}>Escribir reseña</button>
        </div>
      )}

      {formAbierto && (
        <form onSubmit={enviar} style={{ background: "var(--c-silk-claro)", borderRadius: 14, padding: 20, marginBottom: resenas.length > 0 ? 20 : 0, display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: "var(--c-deep)", margin: "0 0 6px" }}>Tu calificación</p>
            <Estrellas valor={estrellas} onChange={setEstrellas} size={24} />
          </div>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" maxLength={40}
            style={{ padding: "10px 14px", minHeight: 44, borderRadius: 10, border: "1px solid var(--c-blush)", fontSize: 16, fontFamily: "inherit" }} />
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Cuéntanos qué te pareció la prenda" maxLength={500} rows={3}
            style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid var(--c-blush)", fontSize: 16, fontFamily: "inherit", resize: "vertical" }} />
          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" disabled={enviando || !nombre.trim() || !texto.trim() || estrellas === 0}
              style={{ background: "var(--c-deep)", border: "none", color: "white", fontSize: 16, fontWeight: 700, padding: "10px 22px", minHeight: 48, borderRadius: 24, cursor: enviando ? "default" : "pointer", opacity: enviando || !nombre.trim() || !texto.trim() || estrellas === 0 ? 0.5 : 1 }}>
              {enviando ? "Enviando..." : "Publicar reseña"}
            </button>
            <button type="button" onClick={() => setFormAbierto(false)} style={{ background: "none", border: "none", color: "var(--c-wood-suave)", fontSize: 15, fontWeight: 600, minHeight: 48, cursor: "pointer" }}>Cancelar</button>
          </div>
        </form>
      )}

      {resenas.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {resenas.map((r) => (
            <div key={r.id} style={{ borderBottom: "1px solid var(--c-silk-claro)", paddingBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: "var(--c-wood)" }}>{r.nombre}</span>
                <Estrellas valor={Number(r.estrellas) || 0} />
              </div>
              <p style={{ fontSize: 16, color: "var(--c-wood-suave)", lineHeight: 1.6, margin: 0 }}>{r.texto}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── HELPER: PRODUCTOS RELACIONADOS ─────────────────── */
function calcularRelacionados(prenda, todas) {
  const disponibles = (todas || []).filter((p) => p.id !== prenda?.id && (p.imagenes?.[0]?.trim() || p.imagen?.trim()));
  const precio = Number(prenda?.precioVenta || 0);
  const mismaCategoria = disponibles.filter((p) => p.categoria === prenda?.categoria).slice(0, 4);
  const precioSimilar = disponibles.filter((p) => p.categoria !== prenda?.categoria && precio > 0 && Math.abs(Number(p.precioVenta || 0) - precio) / precio < 0.3).slice(0, 4);
  const yaElegidos = new Set([...mismaCategoria, ...precioSimilar].map((p) => p.id));
  const resto = disponibles.filter((p) => !yaElegidos.has(p.id)).sort(() => Math.random() - 0.5).slice(0, 4);
  return [...mismaCategoria, ...precioSimilar, ...resto].slice(0, 10);
}

/* ── IMAGEN PRINCIPAL CON ZOOM (hover en desktop) ─────── */
function ImagenPrincipalZoom({ src, alt, onClick }) {
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [activo, setActivo] = useState(false);
  const [soportaHover] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(hover: hover) and (pointer: fine)").matches));
  const ref = useRef(null);

  const mover = (e) => {
    if (!soportaHover || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setPos({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  };

  return (
    <div ref={ref} onClick={onClick} onMouseEnter={() => soportaHover && setActivo(true)} onMouseLeave={() => setActivo(false)} onMouseMove={mover}
      style={{ position: "relative", width: "100%", overflow: "hidden", cursor: "zoom-in" }}>
      <img src={src} alt={alt} style={{ width: "100%", height: "auto", maxHeight: "72vh", objectFit: "contain", objectPosition: "center top", display: "block", transform: activo ? "scale(2.2)" : "scale(1)", transformOrigin: `${pos.x}% ${pos.y}%`, transition: activo ? "none" : "transform 0.2s ease" }} />
      {soportaHover && !activo && (
        <span style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.55)", color: "#fff", fontSize: 13, fontWeight: 600, padding: "6px 12px", borderRadius: 20, display: "flex", alignItems: "center", gap: 5, pointerEvents: "none" }}>Pasa el mouse para ver de cerca</span>
      )}
    </div>
  );
}

/* ── META TAGS DINÁMICOS POR PRODUCTO (SEO/Google) ────── */
function useMetaTagsProducto(prenda) {
  useEffect(() => {
    if (!prenda) return;
    const selectores = ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]'];
    const originales = selectores.map((sel) => document.querySelector(sel)?.getAttribute("content"));
    const tituloOriginal = document.title;

    const tallas = ORDEN_TALLAS.filter((t) => Number(prenda.stockPorTalla?.[t] || 0) > 0).join(", ");
    const titulo = `${nombreDe(prenda) || prenda.codigo} | Curvy Vup`;
    const descripcion = `${prenda.descripcion || nombreDe(prenda) || prenda.categoria || "Ropa plus size"}${tallas ? ` · Tallas: ${tallas}` : ""} · Envíos a toda Colombia.`.slice(0, 160);

    document.title = titulo;
    selectores.forEach((sel) => document.querySelector(sel)?.setAttribute("content",
      sel.includes("og:url") ? `https://curvyvup.web.app/producto/${prenda.id}` : sel.includes("title") ? titulo : descripcion));

    return () => {
      document.title = tituloOriginal;
      selectores.forEach((sel, i) => { if (originales[i] != null) document.querySelector(sel)?.setAttribute("content", originales[i]); });
    };
  }, [prenda]);
}

/* ── PÁGINA DE DETALLE DE PRODUCTO ──────────────────── */
// Montar con key={prenda.id} (PaginaProducto.jsx): otra prenda = foto 1 y primera talla con stock.
// El scroll al cambiar de prenda lo maneja Tienda.jsx.
export function DetalleProducto({ prenda, onVolver, onCargarProducto, todasLasPrendas }) {
  const tallasDisp = ORDEN_TALLAS.filter((t) => Number(prenda?.stockPorTalla?.[t] || 0) > 0);
  const [indiceImg, setIndiceImg] = useState(0);
  const [tallaSel, setTallaSel] = useState(tallasDisp[0] || "");
  const [zoomAbierto, setZoomAbierto] = useState(false);
  const [guiaAbierta, setGuiaAbierta] = useState(false);
  useMetaTagsProducto(prenda);

  const relacionados = calcularRelacionados(prenda, todasLasPrendas);
  const textoPedido = encodeURIComponent(
    `Hola Curvy Vup! 😍 Quiero pedir esta prenda:\n🛍️ ${nombreDe(prenda)}${tallaSel ? `\n📏 Talla: ${tallaSel}` : ""}\n💰 Precio: ${fmt(precioEfectivo(prenda))}\n🔖 Código: ${prenda?.codigo}`
  );
  const textoAyuda = encodeURIComponent(
    `Hola Curvy Vup! 🙋‍♀️ Tengo una duda sobre esta prenda:\n🛍️ ${nombreDe(prenda)}\n🔖 Código: ${prenda?.codigo}\n\n¿Me pueden ayudar? 💕`
  );
  const base = `https://api.whatsapp.com/send?phone=${NUMERO_WA}`;

  if (!prenda) return null;
  const imagenes = prenda.imagenes?.filter(Boolean) || (prenda.imagen ? [prenda.imagen] : []);
  const stock = Number(prenda.stock || 0);

  return (
    <div className="cv-legible" style={{ minHeight: "100vh", background: "var(--c-silk)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{CSS_LEGIBLE}</style>
      <header style={{ position: "sticky", top: 0, zIndex: 100, background: "white", borderBottom: "1px solid var(--c-cashmere-suave)", padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 8px rgba(200,21,106,0.06)" }}>
        <button onClick={onVolver} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--c-deep)", fontSize: 16, fontWeight: 700, cursor: "pointer", minHeight: 44, padding: "0 4px" }}>← Volver</button>
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: "var(--c-deep)", fontStyle: "italic", fontWeight: 700 }}>Curvy Vup</span>
        <div style={{ width: 80 }} />
      </header>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 16px" }}>
        <div className="detalle-layout">
          <div className="miniaturas-vertical">
            {imagenes.map((img, i) => (
              <div key={i} onClick={() => setIndiceImg(i)} style={{ width: 88, height: 88, borderRadius: 12, overflow: "hidden", cursor: "pointer", flexShrink: 0, border: indiceImg === i ? "3px solid var(--c-deep)" : "3px solid var(--c-cashmere-suave)", boxShadow: indiceImg === i ? "0 2px 12px rgba(200,21,106,0.25)" : "none", transition: "all 0.2s ease" }}>
                <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
              </div>
            ))}
          </div>

          <div className="imagen-principal-container">
            <div style={{ position: "relative", borderRadius: 20, overflow: "hidden", background: "var(--c-silk-claro)", boxShadow: "0 4px 24px rgba(200,21,106,0.08)" }}>
              {imagenes[indiceImg] ? (
                <ImagenPrincipalZoom src={imagenes[indiceImg]} alt={nombreDe(prenda)} onClick={() => setZoomAbierto(true)} />
              ) : <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--c-wood-suave)" }}><IconoPercha size={48} /></div>}
              {imagenes.length > 1 && (
                <>
                  <button className="flecha-mobile" aria-label="Foto anterior" onClick={() => setIndiceImg((i) => (i === 0 ? imagenes.length - 1 : i - 1))} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.92)", border: "none", fontSize: 24, cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
                  <button className="flecha-mobile" aria-label="Foto siguiente" onClick={() => setIndiceImg((i) => (i === imagenes.length - 1 ? 0 : i + 1))} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.92)", border: "none", fontSize: 24, cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
                  <div className="contador-mobile" style={{ position: "absolute", bottom: 12, right: 12, background: "rgba(0,0,0,0.5)", color: "white", fontSize: 13, fontWeight: 600, padding: "4px 10px", borderRadius: 12 }}>{indiceImg + 1} / {imagenes.length}</div>
                </>
              )}
            </div>
            {imagenes.length > 1 && (
              <div className="miniaturas-horizontal no-scrollbar">
                {imagenes.map((img, i) => (
                  <div key={i} onClick={() => setIndiceImg(i)} style={{ width: 64, height: 64, borderRadius: 10, overflow: "hidden", cursor: "pointer", flexShrink: 0, border: indiceImg === i ? "2px solid var(--c-deep)" : "2px solid var(--c-cashmere-suave)" }}>
                    <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="info-producto">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              <span style={{ color: "var(--c-deep)", fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>{prenda.categoria}</span>
              <span style={{ color: "var(--c-blush)", fontSize: 16 }}>|</span>
              <span style={{ color: "var(--c-wood-suave)", fontSize: 13 }}>Ref: {prenda.codigo}</span>
              {stock <= 2 && stock > 0 && <span style={{ background: "var(--c-cashmere-suave)", color: "var(--c-deep)", fontSize: 12, fontWeight: 800, padding: "3px 10px", borderRadius: 20, border: "1px solid var(--c-cashmere)" }}>ÚLTIMA(S) UNIDAD(ES)</span>}
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--c-wood)", lineHeight: 1.25, margin: "0 0 20px" }}>{nombreDe(prenda)}</h1>
            <EtiquetaIdealPara prenda={prenda} />
            <div style={{ paddingBottom: 20, marginBottom: 20, borderBottom: "1px solid var(--c-cashmere-suave)" }}>
              <PrecioConOferta p={prenda} fontSize={30} fontWeight={900} colorBase="var(--c-deep)" etiqueta="Precio:" />
            </div>

            {tallasDisp.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                  <p style={{ fontSize: 16, fontWeight: 700, color: "var(--c-wood)", margin: 0 }}>Talla: <span style={{ color: "var(--c-deep)", fontWeight: 800 }}>{tallaSel}</span></p>
                  <button onClick={() => setGuiaAbierta(true)} style={{ background: "var(--c-silk-claro)", border: "2px solid var(--c-cashmere)", borderRadius: 24, padding: "8px 16px", minHeight: 44, fontSize: 15, color: "var(--c-deep)", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit" }}>¿Cuál es mi talla?</button>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {tallasDisp.map((t) => (
                    <button key={t} onClick={() => setTallaSel(t)} style={{ minWidth: 56, minHeight: 48, padding: "10px 16px", borderRadius: 50, border: tallaSel === t ? "2px solid var(--c-deep)" : "2px solid var(--c-blush)", background: tallaSel === t ? "var(--c-cashmere-suave)" : "white", color: tallaSel === t ? "var(--c-deep)" : "var(--c-wood-suave)", fontWeight: 700, fontSize: 16, cursor: "pointer", transition: "all 0.2s ease", fontFamily: "inherit" }}>{t}</button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
              <a href={`${base}&text=${textoPedido}`} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, minHeight: 56, background: "var(--c-deep)", color: "white", borderRadius: 16, fontSize: 18, fontWeight: 800, textDecoration: "none", boxShadow: "0 6px 20px rgba(200,21,106,0.3)" }}>
                <WhatsappIcon size={22} /> Pedir por WhatsApp
              </a>
              <a href={`${base}&text=${textoAyuda}`} target="_blank" rel="noopener noreferrer"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, minHeight: 48, background: "white", color: "#128C7E", border: "2px solid #25D366", borderRadius: 16, fontSize: 16, fontWeight: 700, textDecoration: "none", textAlign: "center" }}>
                Necesito ayuda con mi compra
              </a>
            </div>

            {/* Probador por forma de cuerpo (PROBADOR.md). Sin datos nuevos no se muestra nada de esto salvo los botones de asesoría. */}
            {tieneProbador(prenda) && <SelectorCuerpo key={prenda.id} prenda={prenda} />}
            {tieneProbador(prenda) && (
              <a href={construirHash(RUTAS.showroom, {}, { p: prenda.id, cat: idCategoria(prenda.categoria) })} className="btn btn--secundario"
                style={{ display: "flex", justifyContent: "center", minHeight: 48, textDecoration: "none", marginTop: 8 }}>
                Ver en el probador →
              </a>
            )}
            <TablaMedidas key={`${prenda.id}-${tallaSel}`} prenda={prenda} tallaInicial={tallaSel} />
            <BotonesAsesoria prenda={prenda} />

            <style>{`
              .garantias-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px; }
              @media (max-width: 480px) {
                .garantias-grid { gap: 8px; }
                .garantias-item { padding: 10px !important; gap: 8px !important; }
                .garantias-titulo { font-size: 14px !important; }
                .garantias-desc { font-size: 14px !important; }
              }
            `}</style>
            <div className="garantias-grid">
              {[
                { titulo: "Envíos", desc: "A toda Colombia" },
                { titulo: "Cambios", desc: "5 días hábiles" },
                { titulo: "Tallas", desc: "S a 4XL", onClick: () => setGuiaAbierta(true) },
                { titulo: "Atención", desc: "Personalizada por WhatsApp" },
              ].map((it) => (
                <div key={it.titulo} onClick={it.onClick} className="garantias-item" style={{ display: "flex", alignItems: "flex-start", gap: 12, background: "var(--c-silk)", border: "1px solid var(--c-cashmere-suave)", borderRadius: 14, padding: 14, cursor: it.onClick ? "pointer" : "default" }}>
                  <div>
                    <p className="garantias-titulo" style={{ fontSize: 15, fontWeight: 800, color: "var(--c-wood)", margin: "0 0 3px" }}>{it.titulo}</p>
                    <p className="garantias-desc" style={{ fontSize: 14, color: "var(--c-wood-suave)", margin: 0, lineHeight: 1.4 }}>{it.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <SobreEstaPrenda prenda={prenda} />

        <ResenasProducto key={prenda.id} prendaId={prenda.id} />

        <div style={{ background: "var(--c-deep)", borderRadius: 20, padding: "24px 32px", marginTop: 32, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, margin: "0 0 6px" }}>¿TE GUSTÓ ESTA PRENDA?</p>
            <p style={{ color: "white", fontSize: 20, fontWeight: 800, margin: 0, fontFamily: "'Playfair Display', serif" }}>¡Pídela antes de que se agote!</p>
          </div>
          <a href={`${base}&text=${textoPedido}`} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 48, background: "white", color: "var(--c-deep)", borderRadius: 14, padding: "12px 24px", fontSize: 16, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap", flexShrink: 0, boxShadow: "0 4px 16px rgba(0,0,0,0.15)" }}>Pedir ahora →</a>
        </div>

        {relacionados.length > 0 && (
          <div style={{ marginTop: 48 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--c-wood)", margin: "0 0 4px", fontFamily: "'Playfair Display', serif" }}>También te puede gustar</h2>
                <p style={{ fontSize: 13, color: "var(--c-wood-suave)", margin: 0, letterSpacing: 0.5, textTransform: "uppercase" }}>PRENDAS SELECCIONADAS PARA TI</p>
              </div>
              <button onClick={onVolver} className="btn btn--secundario" style={{ padding: "8px 20px", flexShrink: 0 }}>Ver todo →</button>
            </div>
            <div className="relacionadas-grid">
              {relacionados.map((p) => {
                const img = p.imagenes?.[0] || p.imagen;
                return (
                  <div key={p.id} onClick={() => { onCargarProducto?.(p); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="producto tarjeta-hover" style={{ cursor: "pointer" }}>
                    <div className="producto__figura img-hover-wrap" style={{ position: "relative" }}>
                      {img && <ImagenTarjetaHover imagenes={p.imagenes} alt={nombreDe(p)} imgStyle={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />}
                      <DotsFotos cantidad={p.imagenes?.length || 0} />
                    </div>
                    <p className="producto__categoria">{p.categoria}</p>
                    <p className="producto__nombre" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", lineHeight: 1.35, minHeight: 43 }}>{nombreDe(p)}</p>
                    <p className="producto__precio" style={{ margin: "var(--sp-1) 0 0" }}><PrecioConOferta p={p} fontSize={17} colorBase="var(--c-deep)" compacto /></p>
                    <TallasTarjeta p={p} />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {guiaAbierta && <GuiaTallas tallasDisp={tallasDisp} prenda={prenda} onCerrar={() => setGuiaAbierta(false)} />}

      {zoomAbierto && (
        <div onClick={() => setZoomAbierto(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.95)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out" }}>
          <img src={imagenes[indiceImg]} style={{ maxWidth: "95vw", maxHeight: "95vh", objectFit: "contain", borderRadius: 8 }} />
          {imagenes.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); setIndiceImg((i) => (i === 0 ? imagenes.length - 1 : i - 1)); }} style={{ position: "absolute", left: 20, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.15)", border: "none", color: "white", fontSize: 32, width: 48, height: 48, borderRadius: "50%", cursor: "pointer" }}>‹</button>
              <button onClick={(e) => { e.stopPropagation(); setIndiceImg((i) => (i === imagenes.length - 1 ? 0 : i + 1)); }} style={{ position: "absolute", right: 20, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.15)", border: "none", color: "white", fontSize: 32, width: 48, height: 48, borderRadius: "50%", cursor: "pointer" }}>›</button>
            </>
          )}
          <button onClick={() => setZoomAbierto(false)} aria-label="Cerrar" style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.15)", border: "none", borderRadius: "50%", width: 44, height: 44, color: "white", fontSize: 20, cursor: "pointer" }}>✕</button>
          <div className="hint-pellizcar" style={{ position: "absolute", top: 20, left: 20, color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: 600, background: "rgba(255,255,255,0.1)", padding: "6px 12px", borderRadius: 20 }}>Pellizca para acercar</div>
          <div style={{ position: "absolute", bottom: 20, color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: 600 }}>{indiceImg + 1} / {imagenes.length}</div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @media (min-width: 1024px) {
          .detalle-layout { display: grid; grid-template-columns: 96px 1fr 460px; gap: 28px; align-items: start; }
          .miniaturas-vertical { display: flex !important; flex-direction: column; gap: 10px; }
          .miniaturas-horizontal { display: none !important; }
          .flecha-mobile { display: none !important; }
          .contador-mobile { display: none !important; }
          .hint-pellizcar { display: none !important; }
        }
        @media (max-width: 1023px) {
          .detalle-layout { display: flex; flex-direction: column; gap: 0; }
          .miniaturas-vertical { display: none !important; }
          .miniaturas-horizontal { display: flex !important; gap: 8px; overflow-x: auto; padding: 12px 0 4px; }
          .info-producto { padding: 20px 0; }
        }
        @media (min-width: 1024px) { .relacionadas-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; } }
        @media (min-width: 640px) and (max-width: 1023px) { .relacionadas-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; } }
        @media (max-width: 639px) {
          .relacionadas-grid { display: flex; overflow-x: auto; gap: 12px; padding-bottom: 12px; scrollbar-width: none; scroll-snap-type: x mandatory; }
          .relacionadas-grid::-webkit-scrollbar { display: none; }
          .relacionadas-grid > div { flex: 0 0 170px; width: 170px; scroll-snap-align: start; }
        }
      `}</style>
    </div>
  );
}

/* ── ESTILOS COMPARTIDOS DE LAS PIEZAS DE ESTE ARCHIVO (secciones de la home, ficha, tarjetas); los monta una vez src/tienda/Tienda.jsx ─ */
export function EstilosTienda() {
  return (
    <>
      <style>{CSS_LEGIBLE}</style>
      <style>{`
        /* Padding lateral compartido entre encabezado y grilla de ofertas, para que queden alineados entre sí */
        .of-gutter { padding-left: 16px; padding-right: 16px; }
        @media (min-width: 768px) { .of-gutter { padding-left: 32px; padding-right: 32px; } }

        .of-banner { display: block; width: 100%; text-decoration: none; }

        .ig-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
        @media (max-width: 600px) { .ig-grid { grid-template-columns: repeat(3, 1fr); gap: 6px; } }

        .como-comprar-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        @media (max-width: 767px) { .como-comprar-grid { grid-template-columns: 1fr; gap: 12px; } }

        .footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 40px; }
        @media (max-width: 700px) { .footer-grid { grid-template-columns: 1fr; gap: 32px; } }

        @media (hover: hover) and (pointer: fine) {
          .tarjeta-hover { transition: transform 0.25s ease-out, box-shadow 0.25s ease-out; }
          .tarjeta-hover img { transition: transform 0.25s ease-out; }
          .tarjeta-hover:hover { transform: translateY(-6px); box-shadow: 0 14px 28px rgba(200,21,106,0.18) !important; }
          .tarjeta-hover:hover img { transform: scale(1.04); }
        }

        @media (max-width: 480px) {
          .precio-oferta-linea { gap: 5px !important; }
          .po-num { font-size: 16px !important; }
          .po-badge { font-size: 12px !important; padding: 1px 5px !important; }
          .po-tachado { font-size: 12px !important; }
        }

        .img-hover-wrap .img-b { position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 250ms ease; }
        .img-hover-wrap .img-a { pointer-events: none; transition: opacity 250ms ease; }
        @media (hover: hover) and (pointer: fine) {
          .img-hover-wrap:hover .img-a { opacity: 0; }
          .img-hover-wrap:hover .img-b { opacity: 1; }
        }

        .dots-fotos { position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); z-index: 2; display: flex; gap: 4px; pointer-events: none; }
        .dots-fotos.dots-arriba { bottom: auto; top: 12px; }
        .dots-fotos span { width: 5px; height: 5px; border-radius: 50%; background: rgba(255,255,255,0.6); box-shadow: 0 0 0 1px rgba(0,0,0,0.2); transition: all 0.2s ease; }
        .dots-fotos span.dot-activo { background: #fff; width: 6px; height: 6px; box-shadow: 0 0 0 1px rgba(0,0,0,0.25), 0 1px 3px rgba(0,0,0,0.2); }
      `}</style>
    </>
  );
}

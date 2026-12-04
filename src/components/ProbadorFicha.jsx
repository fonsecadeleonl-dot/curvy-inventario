import { useEffect, useRef, useState } from "react";
import { nombreDe } from "../utils.jsx";
import {
  FORMAS, IDS_FORMAS, TALLAS_MEDIDAS, CAMPOS_MEDIDA, formasConFotoDe,
  leerFormaGuardada, guardarForma,
} from "../probador.js";
import { cargarFotoCuerpo as cargarFoto } from "../tienda/showroom/fotosCuerpo.js";

const NUMERO_WA = "573017886206";
const textoForma = (id) => FORMAS.find((f) => f.id === id)?.texto || "";

/* Fotos de forma: src/tienda/showroom/fotosCuerpo.js (caché compartida con el showroom). */

const CSS_PROBADOR = `
  .probador-caja { background: #FFF5F7; border: 1px solid #F5E6EE; border-radius: 20px; padding: 18px; margin-bottom: 24px; }
  .probador-titulo { font-size: 18px; font-weight: 800; color: #1a1a1a; margin: 0 0 4px; font-family: 'Playfair Display', serif; }
  .probador-sub { font-size: 15px; color: #555; margin: 0 0 14px; }
  .probador-opciones { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }
  .probador-opcion { min-height: 56px; padding: 8px 6px; border-radius: 14px; border: 2px solid #E8D5DE; background: white; color: #555;
    font-size: 14px; font-weight: 700; line-height: 1.25; cursor: pointer; font-family: inherit; transition: all .2s ease; }
  .probador-opcion[aria-checked="true"] { border-color: #C2185B; background: #FCE4EC; color: #C2185B; }
  .probador-foto { position: relative; width: 100%; max-width: 380px; margin: 0 auto; aspect-ratio: 4 / 5; border-radius: 16px; overflow: hidden; background: #FAFAFA; }
  .probador-foto img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .probador-revelar { animation: probadorRevelar .8s cubic-bezier(.4, 0, .2, 1) both; }
  @keyframes probadorRevelar { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
  @media (prefers-reduced-motion: reduce) { .probador-revelar { animation: none; } }
  .probador-nota { text-align: center; font-size: 13px; color: #888; margin: 8px 0 0; }
  .probador-tallas { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .probador-talla { min-width: 52px; min-height: 44px; padding: 8px 14px; border-radius: 50px; border: 2px solid #E0E0E0; background: white;
    color: #555; font-weight: 700; font-size: 15px; cursor: pointer; font-family: inherit; }
  .probador-talla[aria-pressed="true"] { border-color: #C2185B; background: #FCE4EC; color: #C2185B; }
  .probador-medidas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .probador-medida { background: white; border-radius: 12px; padding: 10px 12px; border: 1px solid #F5E6EE; }
  @media (min-width: 480px) { .probador-medidas { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
`;

/* ── "Ideal para…" junto al título ── */
export function EtiquetaIdealPara({ prenda }) {
  const formas = IDS_FORMAS.filter((id) => prenda?.idealPara?.includes(id));
  if (formas.length === 0) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, margin: "-8px 0 20px" }}>
      <span style={{ fontSize: 14, fontWeight: 700, color: "#555" }}>✨ Ideal para:</span>
      {formas.map((id) => (
        <span key={id} style={{ background: "#FCE4EC", color: "#C2185B", fontSize: 13, fontWeight: 700, padding: "4px 12px", borderRadius: 20 }}>{textoForma(id)}</span>
      ))}
    </div>
  );
}

/* ── Selector "Elige el cuerpo más parecido al tuyo" ──
   Usar con key={prenda.id}. Solo ofrece las formas que ya tienen foto (prenda.formasConFoto).
   Solo se descarga la foto de la forma visible; las otras se piden al tocarlas.
   La nueva se revela de arriba hacia abajo sobre la anterior. */
export function SelectorCuerpo({ prenda }) {
  const conFoto = formasConFotoDe(prenda);
  const opciones = FORMAS.filter(({ id }) => conFoto.includes(id));
  const [forma, setForma] = useState(() => {
    const guardada = leerFormaGuardada();
    return conFoto.includes(guardada) ? guardada : conFoto[0];
  });
  const [cargando, setCargando] = useState(forma);
  const [capas, setCapas] = useState([]); // [{ n, forma, src }] — máximo 2: la de abajo y la que se revela
  const pedida = useRef(forma);
  const contador = useRef(0);

  const pedir = (nueva) => {
    cargarFoto(prenda.id, nueva).then((src) => {
      if (pedida.current !== nueva) return; // la clienta ya tocó otra
      setCargando(null);
      if (!src) return;
      contador.current += 1;
      const n = contador.current;
      setCapas((c) => (c.at(-1)?.forma === nueva ? c : [...c.slice(-1), { n, forma: nueva, src }]));
    });
  };

  useEffect(() => { pedir(pedida.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (nueva) => {
    guardarForma(nueva);
    if (nueva === forma) return;
    pedida.current = nueva;
    setForma(nueva);
    setCargando(nueva);
    pedir(nueva);
  };

  return (
    <section className="probador-caja" aria-label="Probador por forma de cuerpo">
      <style>{CSS_PROBADOR}</style>
      <p className="probador-titulo">¿Cómo me queda a mí?</p>
      <p className="probador-sub">Elige el cuerpo más parecido al tuyo</p>
      <div className="probador-opciones" role="radiogroup" aria-label="Forma de cuerpo">
        {opciones.map(({ id, texto }) => (
          <button key={id} type="button" role="radio" aria-checked={forma === id} className="probador-opcion" onClick={() => elegir(id)}>
            {texto}{cargando === id && capas.length > 0 ? " …" : ""}
          </button>
        ))}
      </div>
      <div className="probador-foto">
        {capas.map((c, i) => (
          <img key={c.n} src={c.src} alt={`${nombreDe(prenda)} en un cuerpo con ${textoForma(c.forma).toLowerCase()}`}
            className={i > 0 ? "probador-revelar" : undefined} />
        ))}
        {capas.length === 0 && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#C2185B", fontSize: 15, fontWeight: 600 }}>
            {cargando ? "Cargando foto…" : "Foto no disponible"}
          </div>
        )}
      </div>
      <p className="probador-nota">Imagen de referencia</p>
    </section>
  );
}

/* ── Medidas de la prenda en la talla elegida ──
   Usar con key que incluya la talla del selector principal, para seguirla. */
export function TablaMedidas({ prenda, tallaInicial }) {
  const tallas = TALLAS_MEDIDAS.filter((t) => prenda?.medidas?.[t] && Object.keys(prenda.medidas[t]).length > 0);
  const [talla, setTalla] = useState(tallas.includes(tallaInicial) ? tallaInicial : tallas[0]);
  if (tallas.length === 0) return null;
  const fila = prenda.medidas[talla] || {};

  return (
    <section className="probador-caja" aria-label="Medidas de la prenda">
      <style>{CSS_PROBADOR}</style>
      <p className="probador-titulo">📏 Medidas de la prenda</p>
      <p className="probador-sub">Elige tu talla y compárala con una prenda tuya que te quede bien.</p>
      {tallas.length > 1 && (
        <div className="probador-tallas">
          {tallas.map((t) => (
            <button key={t} type="button" className="probador-talla" aria-pressed={talla === t} onClick={() => setTalla(t)}>{t}</button>
          ))}
        </div>
      )}
      <div className="probador-medidas">
        {CAMPOS_MEDIDA.map(({ id, texto }) => (
          <div key={id} className="probador-medida">
            <p style={{ fontSize: 13, color: "#888", margin: "0 0 2px", fontWeight: 600 }}>{texto}</p>
            <p style={{ fontSize: 18, color: "#1a1a1a", margin: 0, fontWeight: 800 }}>{fila[id] ? `${String(fila[id]).replace(".", ",")} cm` : "—"}</p>
          </div>
        ))}
      </div>
      <p style={{ fontSize: 13, color: "#888", margin: "10px 0 0" }}>Talla {talla} · medidas de la prenda, no del cuerpo.</p>
    </section>
  );
}

/* ── Botones de asesoría por WhatsApp ── */
export function BotonesAsesoria({ prenda }) {
  const base = `https://api.whatsapp.com/send?phone=${NUMERO_WA}`;
  const ref = `🛍️ ${nombreDe(prenda)}\n🔖 Código: ${prenda?.codigo}`;
  const forma = leerFormaGuardada();
  const textoMedidas = encodeURIComponent(
    `Hola Curvy Vup! 📏 Tengo dudas con mi talla en esta prenda:\n${ref}\n\nMis medidas son:\n• Busto: \n• Cintura: \n• Cadera: ${forma ? `\n• Mi cuerpo: ${textoForma(forma).toLowerCase()}` : ""}\n\n¿Qué talla me recomiendas?`
  );
  const textoShowroom = encodeURIComponent(
    `Hola Curvy Vup! 👗 Quiero agendar una cita en el showroom para medirme esta prenda:\n${ref}\n\n¿Qué días y horas tienen disponibles?`
  );
  const estilo = { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 12, minHeight: 48, background: "white", color: "#128C7E",
    border: "2px solid #25D366", borderRadius: 16, fontSize: 15, fontWeight: 700, textDecoration: "none", textAlign: "center" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
      <a href={`${base}&text=${textoMedidas}`} target="_blank" rel="noopener noreferrer" style={estilo}>📏 ¿Dudas con tu talla? Envíame tus medidas</a>
      <a href={`${base}&text=${textoShowroom}`} target="_blank" rel="noopener noreferrer" style={estilo}>📅 Mídetela en el showroom con cita</a>
    </div>
  );
}

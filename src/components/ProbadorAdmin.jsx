import { useEffect, useState } from "react";
import { db } from "../firebase";
import { doc, getDoc, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { comprimirImagen, SOPORTA_WEBP } from "../utils.jsx";
import {
  FORMAS, TALLAS_MEDIDAS, CAMPOS_MEDIDA, COLECCION_FOTOS_FORMA, idFotoForma,
  ANCHO_FOTO_PROBADOR, LIMITE_KB_FOTO_PROBADOR,
} from "../probador.js";

// Como comprimirImagen (utils.jsx) pero sin fondo blanco: las fotos del probador vienen con fondo
// transparente (rembg) y el showroom las pone sobre su escenario. WebP guarda la transparencia;
// si el navegador no exporta WebP, se usa comprimirImagen (JPEG con fondo blanco).
const comprimirConTransparencia = (file, maxAncho, limiteKB) => {
  if (!SOPORTA_WEBP) return comprimirImagen(file, maxAncho, limiteKB);
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Imagen inválida")); };
    img.onload = () => {
      URL.revokeObjectURL(url);
      let ancho = img.width, alto = img.height;
      if (ancho > maxAncho) { alto = Math.round((alto * maxAncho) / ancho); ancho = maxAncho; }
      const canvas = document.createElement("canvas");
      canvas.width = ancho;
      canvas.height = alto;
      canvas.getContext("2d").drawImage(img, 0, 0, ancho, alto);
      let calidad = 0.82;
      let resultado = canvas.toDataURL("image/webp", calidad);
      while (resultado.length > limiteKB * 1024 * 1.37 && calidad > 0.45) {
        calidad -= 0.1;
        resultado = canvas.toDataURL("image/webp", calidad);
      }
      resolve(resultado);
    };
    img.src = url;
  });
};

const caja = { background: "#F7F3FA", padding: 16, borderRadius: 12, width: "100%", display: "flex", flexDirection: "column", gap: 14 };
const titulo = { fontSize: 12, fontWeight: 700, color: "var(--dark)", margin: 0 };
const ayuda = { fontSize: 11, color: "var(--mid)", margin: "2px 0 0" };

// Sección "Probador por forma de cuerpo" dentro del formulario de prenda.
// Medidas e "Ideal para" viajan en el form y se guardan con la prenda.
// Las 5 fotos (una por cuerpo) se guardan al instante, una por documento en fotosForma/,
// por eso solo se pueden subir cuando la prenda ya existe (editando).
export default function ProbadorAdmin({ prendaId, formasConFoto, onFormasConFoto, medidas, onMedidas, idealPara, onIdealPara, avisar }) {
  // Fotos leídas, marcadas con la prenda a la que pertenecen: si no coinciden
  // con prendaId es que aún se están cargando las de la prenda actual.
  const [leidas, setLeidas] = useState({ prendaId: null, fotos: {} });
  const [subiendo, setSubiendo] = useState(null); // id de forma en proceso
  const cargandoFotos = !!prendaId && leidas.prendaId !== prendaId;
  const fotos = leidas.prendaId === prendaId ? leidas.fotos : {};
  const setFotos = (cambiar) => setLeidas((l) => ({ prendaId, fotos: cambiar(l.prendaId === prendaId ? l.fotos : {}) }));

  useEffect(() => {
    if (!prendaId) return;
    let vigente = true;
    Promise.all(FORMAS.map(({ id }) => getDoc(doc(db, COLECCION_FOTOS_FORMA, idFotoForma(prendaId, id)))))
      .then((snaps) => {
        const encontradas = {};
        snaps.forEach((s, i) => { if (s.exists() && s.data().foto) encontradas[FORMAS[i].id] = s.data().foto; });
        if (!vigente) return;
        setLeidas({ prendaId, fotos: encontradas });
        // Repara la marca de la prenda si no coincide con las fotos reales.
        const reales = FORMAS.map(({ id }) => id).filter((id) => encontradas[id]);
        const marcadas = Array.isArray(formasConFoto) ? formasConFoto : [];
        if (reales.length !== marcadas.length || reales.some((id) => !marcadas.includes(id))) {
          updateDoc(doc(db, "prendas", prendaId), { formasConFoto: reales })
            .then(() => onFormasConFoto?.(reales))
            .catch(() => {});
        }
      })
      .catch(() => {
        if (!vigente) return;
        setLeidas({ prendaId, fotos: {} });
        avisar?.("❌ No se pudieron leer las fotos de forma", "danger");
      });
    return () => { vigente = false; };
  }, [prendaId]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiarMedida = (talla, campo, valor) => {
    const limpio = valor.replace(/[^\d.,]/g, "").replace(",", ".");
    onMedidas({ ...medidas, [talla]: { ...(medidas?.[talla] || {}), [campo]: limpio } });
  };

  const alternarIdeal = (id) => {
    const lista = idealPara || [];
    onIdealPara(lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);
  };

  const subirFoto = async (forma, file) => {
    if (!file || !prendaId) return;
    if (file.size > 20 * 1024 * 1024) return avisar?.("⚠️ La imagen supera los 20MB", "warn");
    setSubiendo(forma);
    try {
      const foto = await comprimirConTransparencia(file, ANCHO_FOTO_PROBADOR, LIMITE_KB_FOTO_PROBADOR);
      await setDoc(doc(db, COLECCION_FOTOS_FORMA, idFotoForma(prendaId, forma)), {
        prendaId, forma, foto, fecha: new Date().toISOString(),
      });
      await updateDoc(doc(db, "prendas", prendaId), { formasConFoto: arrayUnion(forma) });
      onFormasConFoto?.([...new Set([...(formasConFoto || []), forma])]);
      setFotos((f) => ({ ...f, [forma]: foto }));
      avisar?.("✅ Foto guardada");
    } catch {
      avisar?.("❌ No se pudo guardar la foto", "danger");
    } finally {
      setSubiendo(null);
    }
  };

  const borrarFoto = async (forma) => {
    if (!prendaId) return;
    setSubiendo(forma);
    try {
      await deleteDoc(doc(db, COLECCION_FOTOS_FORMA, idFotoForma(prendaId, forma)));
      await updateDoc(doc(db, "prendas", prendaId), { formasConFoto: arrayRemove(forma) });
      onFormasConFoto?.((formasConFoto || []).filter((x) => x !== forma));
      setFotos((f) => { const n = { ...f }; delete n[forma]; return n; });
      avisar?.("🗑️ Foto quitada");
    } catch {
      avisar?.("❌ No se pudo quitar la foto", "danger");
    } finally {
      setSubiendo(null);
    }
  };

  const cuantasFotos = FORMAS.filter(({ id }) => fotos[id]).length;

  return (
    <div style={caja}>
      <div>
        <p style={{ ...titulo, fontSize: 14, color: "var(--rosa-deep)" }}>👗 Probador por forma de cuerpo</p>
        <p style={ayuda}>Todo es opcional. Si lo dejas vacío, la prenda se ve igual que hoy.</p>
      </div>

      {/* IDEAL PARA */}
      <div>
        <p style={titulo}>Ideal para</p>
        <p style={ayuda}>Marca los cuerpos a los que mejor les queda. En el probador salen primero para ese cuerpo.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          {FORMAS.map(({ id, nombre }) => {
            const activo = (idealPara || []).includes(id);
            return (
              <button key={id} type="button" onClick={() => alternarIdeal(id)} aria-pressed={activo}
                style={{ background: activo ? "var(--rosa-deep)" : "white", color: activo ? "white" : "var(--dark)", border: `1.5px solid ${activo ? "var(--rosa-deep)" : "var(--border)"}`, borderRadius: 50, padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", minHeight: 40 }}>
                {activo ? "✓ " : ""}{nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* MEDIDAS POR TALLA */}
      <div>
        <p style={titulo}>Medidas de la prenda (cm)</p>
        <p style={ayuda}>Mide la prenda estirada sobre la mesa. Llena solo las tallas que tengas.</p>
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
          <div className="probador-fila-medidas" style={{ fontSize: 10, color: "var(--mid)", fontWeight: 700, textAlign: "center" }}>
            <span />
            {CAMPOS_MEDIDA.map(({ id, texto }) => <span key={id}>{texto}</span>)}
          </div>
          {TALLAS_MEDIDAS.map((t) => (
            <div key={t} className="probador-fila-medidas">
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--dark)", textAlign: "center" }}>{t}</span>
              {CAMPOS_MEDIDA.map(({ id, texto }) => (
                <input key={id} type="text" inputMode="decimal" placeholder="—" aria-label={`${texto} talla ${t}`}
                  value={medidas?.[t]?.[id] ?? ""} onChange={(e) => cambiarMedida(t, id, e.target.value)}
                  style={{ textAlign: "center", padding: "8px 0", width: "100%", minWidth: 0, background: "white" }} />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* FOTOS POR FORMA */}
      <div>
        <p style={titulo}>Fotos por forma de cuerpo <span style={{ fontWeight: 400, color: "var(--mid)" }}>— {cuantasFotos} / {FORMAS.length}</span></p>
        <p style={ayuda}>La prenda en talla 2XL, misma modelo, pose y encuadre. Vertical 3:4 (1200 × 1600), fondo transparente. Cada foto se ve en la tienda apenas la subes. Primero Pera, Reloj de arena y Manzana. Guía: docs/IMAGENES-SHOWROOM.md.</p>
        {!prendaId ? (
          <p style={{ ...ayuda, marginTop: 8, background: "white", padding: 10, borderRadius: 10, border: "1px dashed var(--border)" }}>
            Guarda primero la prenda; luego ábrela con ✏️ para subir estas fotos.
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 8, marginTop: 8 }}>
            {FORMAS.map(({ id, nombre, texto }) => (
              <div key={id} style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                <div style={{ position: "relative", aspectRatio: "3 / 4", borderRadius: 10, overflow: "hidden", border: "1px solid var(--border)", background: "white" }}>
                  {fotos[id] ? (
                    <>
                      <img src={fotos[id]} alt={nombre} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                      <button type="button" onClick={() => borrarFoto(id)} disabled={!!subiendo} aria-label={`Quitar foto ${nombre}`}
                        style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.6)", color: "white", border: "none", borderRadius: "50%", width: 26, height: 26, fontSize: 12, cursor: "pointer" }}>✕</button>
                    </>
                  ) : (
                    <label style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, cursor: subiendo || cargandoFotos ? "wait" : "pointer", color: "var(--mid)", fontSize: 11, textAlign: "center", padding: 4 }}>
                      <span style={{ fontSize: 22 }}>{subiendo === id ? "⏳" : "＋"}</span>
                      {subiendo === id ? "Guardando..." : cargandoFotos ? "Cargando..." : "Subir foto"}
                      <input type="file" accept="image/*" disabled={!!subiendo || cargandoFotos} style={{ display: "none" }}
                        onChange={(e) => { subirFoto(id, e.target.files[0]); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
                <span style={{ fontSize: 11, color: "var(--dark)", fontWeight: 700, textAlign: "center", lineHeight: 1.2 }}>{nombre}</span>
                <span style={{ fontSize: 10, color: "var(--mid)", textAlign: "center", lineHeight: 1.2 }}>{texto}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

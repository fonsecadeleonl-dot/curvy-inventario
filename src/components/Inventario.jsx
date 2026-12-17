import { useState, useMemo, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { fmt, fmtNum, parseNum, comprimirImagen, moverElemento, ajustarFotosAlLimite, pesoDocumento, Icon, fmtFecha, nombreDe, ofertaVigente, precioEfectivo } from "../utils.jsx";
import { crearXlsx, descargarBlob } from "../excelXlsx.js";
import ImportarFactura from "./ImportarFactura.jsx";
import ColaBorradores from "./ColaBorradores.jsx";
import ProbadorAdmin from "./ProbadorAdmin.jsx";
import { FORMAS, COLECCION_FOTOS_FORMA, idFotoForma, limpiarMedidas, limpiarIdealPara } from "../probador.js";

// Tallas vigentes del catálogo. Las llaves legacy (0XL / 1XL / 5XL) las está
// eliminando la migración de Configuracion.jsx, así que solo se ofrecen como
// filtro mientras siga quedando stock real en ellas.
const TALLAS_CATALOGO = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];
const TALLAS_LEGADO   = ["0XL", "1XL", "5XL"];

export default function Inventario({ prendas, setPrendas, filtroInicial }) {
  const [busqueda, setBusqueda] = useState("");
  const [filtroTiempo, setFiltroTiempo] = useState("todo");
  const [filtroCategoria, setFiltroCategoria] = useState("todas");

  // Llegada desde el panel de equilibrio del Dashboard con una categoría a filtrar.
  useEffect(() => {
    if (filtroInicial?.categoria) setFiltroCategoria(filtroInicial.categoria);
  }, [filtroInicial]);
  const [filtroStock, setFiltroStock] = useState("todas");
  const [filtroTalla, setFiltroTalla] = useState("");
  const [ordenarPor, setOrdenarPor] = useState("fecha");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [toast, setToast] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [prendaAEliminar, setPrendaAEliminar] = useState(null);
  const [mostrarImportar, setMostrarImportar] = useState(false);
  const [mostrarBorradores, setMostrarBorradores] = useState(false);
  const [ajusteRapido, setAjusteRapido] = useState(null);
  const [guardandoAjuste, setGuardandoAjuste] = useState(false);
  const [historialAbierto, setHistorialAbierto] = useState(null);
  const [optimizando, setOptimizando] = useState(null);
  const [nuevaCaracteristica, setNuevaCaracteristica] = useState("");

  const formBase = {
    codigo: "", descripcion: "", nombre: "", caracteristicas: [], sku: "", stockMinimo: "1",
    costoCompra: "", precioVenta: "", categoria: "Blusa", imagen: "", imagenes: [],
    ofertaActiva: false, precioOferta: "", ofertaHasta: "",
    medidas: {}, idealPara: [],
    tallas: { "XS": "", "S": "", "M": "", "L": "", "XL": "", "2XL": "", "3XL": "", "4XL": "" }
  };
  const [form, setForm] = useState(formBase);

  const ordenTallas = TALLAS_CATALOGO;
  const categorias = ["Blusa", "Camiseta", "Pantalón", "Vestido", "Conjunto", "Falda", "Cardigan", "Short", "Otro"];

  // Chips de talla: las del catálogo siempre, las legacy solo si aún tienen stock.
  // El contador es sobre todo el inventario, para ver de un vistazo qué hay por talla.
  const chipsTalla = useMemo(() => {
    const contar = (t) => prendas.filter(p => Number(p.stockPorTalla?.[t] || 0) > 0).length;
    const base   = TALLAS_CATALOGO.map(t => ({ talla: t, cuantas: contar(t) }));
    const legado = TALLAS_LEGADO.map(t => ({ talla: t, cuantas: contar(t) })).filter(c => c.cuantas > 0);
    return [...base, ...legado];
  }, [prendas]);

  const filtradas = useMemo(() => {
    const hoy = new Date();
    const hace7Dias = new Date(); hace7Dias.setDate(hoy.getDate() - 7);

    let result = prendas.filter(p => {
      const q = busqueda.toLowerCase();
      const coincideTexto = !q
        || nombreDe(p).toLowerCase().includes(q)
        || (p.codigo || "").toLowerCase().includes(q)
        || (p.sku || "").toLowerCase().includes(q)
        || (p.categoria || "").toLowerCase().includes(q);

      let coincideFecha = true;
      if (filtroTiempo !== "todo") {
        const fechaRef = p.fechaEdicion || p.fechaIngreso;
        if (!fechaRef) coincideFecha = false;
        else {
          const d = new Date(fechaRef);
          if (filtroTiempo === "hoy") coincideFecha = d.toDateString() === hoy.toDateString();
          else if (filtroTiempo === "semana") coincideFecha = d >= hace7Dias;
          else if (filtroTiempo === "mes") coincideFecha = d.getMonth() === hoy.getMonth() && d.getFullYear() === hoy.getFullYear();
        }
      }

      const coincideCategoria = filtroCategoria === "todas" || p.categoria === filtroCategoria;

      let coincideStock = true;
      if (filtroStock === "critico") {
        coincideStock = Number(p.stock) > 0 && Number(p.stock) <= Number(p.stockMinimo || 1);
      } else if (filtroStock === "agotadas") {
        coincideStock = Number(p.stock) === 0;
      } else if (filtroStock === "ok") {
        coincideStock = Number(p.stock) > Number(p.stockMinimo || 1);
      }

      // Solo prendas con stock real en la talla elegida.
      const coincideTalla = !filtroTalla || Number(p.stockPorTalla?.[filtroTalla] || 0) > 0;

      return coincideTexto && coincideFecha && coincideCategoria && coincideStock && coincideTalla;
    });

    result = [...result].sort((a, b) => {
      if (ordenarPor === "margen") {
        const mA = Number(a.costoCompra) > 0 ? ((Number(a.precioVenta) - Number(a.costoCompra)) / Number(a.costoCompra)) * 100 : 0;
        const mB = Number(b.costoCompra) > 0 ? ((Number(b.precioVenta) - Number(b.costoCompra)) / Number(b.costoCompra)) * 100 : 0;
        return mB - mA;
      }
      if (ordenarPor === "precio") return Number(b.precioVenta) - Number(a.precioVenta);
      if (ordenarPor === "stock") return Number(b.stock) - Number(a.stock);
      const fA = a.fechaEdicion || a.fechaIngreso || "";
      const fB = b.fechaEdicion || b.fechaIngreso || "";
      return fB.localeCompare(fA);
    });

    return result;
  }, [prendas, busqueda, filtroTiempo, filtroCategoria, filtroStock, filtroTalla, ordenarPor]);

  // Excel con todo el inventario: nombre, categoría, precio final (con oferta
  // vigente si la hay) y unidades por talla. Las tallas legacy solo salen si
  // alguna prenda aún tiene stock en ellas.
  const descargarExcelInventario = () => {
    const tallas = [
      ...TALLAS_CATALOGO,
      ...TALLAS_LEGADO.filter(t => prendas.some(p => Number(p.stockPorTalla?.[t] || 0) > 0)),
    ];
    const ordenadas = [...prendas].sort((a, b) =>
      (a.categoria || "").localeCompare(b.categoria || "", "es") || nombreDe(a).localeCompare(nombreDe(b), "es"));
    const filas = ordenadas.map(p => {
      const porTalla = tallas.map(t => Number(p.stockPorTalla?.[t] || 0));
      return [nombreDe(p) || p.codigo || "", p.categoria || "", precioEfectivo(p), ...porTalla, porTalla.reduce((s, n) => s + n, 0)];
    });
    const blob = crearXlsx({
      hoja: "Inventario",
      columnas: [
        { titulo: "Nombre de la prenda", ancho: 40 },
        { titulo: "Categoría", ancho: 14 },
        { titulo: "Precio final", ancho: 14, tipo: "moneda" },
        ...tallas.map(t => ({ titulo: t, ancho: 7, tipo: "numero" })),
        { titulo: "Total unidades", ancho: 14, tipo: "numero" },
      ],
      filas,
    });
    descargarBlob(blob, `inventario-curvy-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const resumen = useMemo(() => {
    const refs = prendas.length;
    const unidades = prendas.reduce((s, p) => s + Number(p.stock || 0), 0);
    const capital = prendas.reduce((s, p) => s + Number(p.costoCompra || 0) * Number(p.stock || 0), 0);
    return { refs, unidades, capital };
  }, [prendas]);

  const showToast = (msg, tipo = "ok") => { setToast({ msg, tipo }); setTimeout(() => setToast(null), 3000); };

  const handleImageUpload = async (e) => {
    const input = e.target;
    const todos = Array.from(input.files || []);
    // Se limpia el input para que elegir la misma foto otra vez sí dispare el cambio
    // (antes, si la foto fallaba o se borraba, volver a elegirla no hacía nada).
    input.value = "";
    if (todos.length === 0) return;
    const espacio = 4 - form.imagenes.length;
    if (espacio <= 0) return showToast("⚠️ Máximo 4 fotos por prenda. Quita una para subir otra.", "warn");
    const files = todos.slice(0, espacio);
    if (todos.length > espacio) showToast(`⚠️ Solo caben ${espacio} foto(s) más; se tomaron las primeras.`, "warn");
    const nuevasImagenes = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > 20 * 1024 * 1024) { showToast("⚠️ Una imagen supera los 20MB, fue omitida.", "warn"); continue; }
      setOptimizando(`Optimizando foto ${i + 1} de ${files.length}...`);
      try { nuevasImagenes.push(await comprimirImagen(file, 900)); }
      catch (err) { setToastLargo(err?.message || "Error procesando imagen"); }
    }
    setOptimizando(null);
    setForm(f => ({ ...f, imagenes: [...f.imagenes, ...nuevasImagenes].slice(0, 4) }));
  };

  // Los errores de foto explican qué hacer, así que se muestran más tiempo.
  const setToastLargo = (msg) => { setToast({ msg: `❌ ${msg}`, tipo: "danger" }); setTimeout(() => setToast(null), 7000); };

  const eliminarFoto = (index) => {
    setForm(f => ({ ...f, imagenes: f.imagenes.filter((_, i) => i !== index) }));
  };

  // Reordenar: la foto en la posición 0 es la principal (la que ve la clienta primero).
  const moverFoto = (desde, hasta) => {
    setForm(f => ({ ...f, imagenes: moverElemento(f.imagenes, desde, hasta) }));
  };

  const agregarCaracteristica = () => {
    const texto = nuevaCaracteristica.trim();
    if (!texto) return;
    setForm({ ...form, caracteristicas: [...(form.caracteristicas || []), texto] });
    setNuevaCaracteristica("");
  };

  const quitarCaracteristica = (index) => {
    setForm({ ...form, caracteristicas: form.caracteristicas.filter((_, i) => i !== index) });
  };

  const generarCodigo = (categoria) => {
    const prefijo = categoria.substring(0, 3).toUpperCase();
    let maxNum = 0;
    prendas.forEach(p => {
      if (p.codigo && p.codigo.startsWith(prefijo)) {
        const num = parseInt(p.codigo.split("-").pop(), 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    return `${prefijo}-${String(maxNum + 1).padStart(3, "0")}`;
  };

  // Firestore no acepta documentos de más de 1 MiB (las fotos van en base64 dentro de
  // la prenda). Si no caben, se recomprimen solas; solo se avisa si ni así caben.
  const ajustarPeso = async (datos, prendaActual = {}) => {
    const resto = { ...prendaActual, ...datos };
    delete resto.imagenes; delete resto.imagen;
    const pesoSinFotos = pesoDocumento(resto) + 200;
    const fotos = datos.imagenes || [];
    if (fotos.length === 0) return true;
    setOptimizando("Ajustando el peso de las fotos...");
    try {
      const { imagenes, cabe } = await ajustarFotosAlLimite(fotos, pesoSinFotos);
      if (!cabe) {
        setToastLargo("Las fotos de esta prenda pesan demasiado aun comprimidas. Quita una foto e inténtalo de nuevo.");
        return false;
      }
      datos.imagenes = imagenes;
      datos.imagen = imagenes[0] || "";
      return true;
    } finally { setOptimizando(null); }
  };

  const guardar = async () => {
    if (!form.nombre || !form.precioVenta || !form.costoCompra) return showToast("⚠️ Llena todos los campos clave", "warn");
    if (form.ofertaActiva && !form.precioOferta) return showToast("⚠️ Ingresa el precio de oferta o apaga el switch", "warn");
    if (form.ofertaActiva && Number(form.precioOferta) >= Number(form.precioVenta)) return showToast("⚠️ El precio de oferta debe ser menor al precio normal", "warn");

    const stockPorTallaObj = {};
    let totalStockForm = 0;
    let tieneTallas = false;
    Object.keys(form.tallas).forEach(k => {
      if (form.tallas[k] !== "") {
        const val = Number(form.tallas[k]);
        stockPorTallaObj[k] = val;
        totalStockForm += val;
        tieneTallas = true;
      }
    });
    if (!tieneTallas) return showToast("⚠️ Ingresa el stock de al menos una talla", "warn");

    const codigoFinal = editandoId ? form.codigo : generarCodigo(form.categoria);
    const cNum = Number(form.costoCompra) || 0;
    const pNum = Number(form.precioVenta) || 0;
    const porcGananciaFinal = cNum > 0 ? ((pNum - cNum) / cNum) * 100 : pNum > 0 ? 100 : 0;

    const datosGuardar = {
      codigo: codigoFinal,
      sku: (form.sku || "").trim(),
      nombre: form.nombre.trim(),
      caracteristicas: (form.caracteristicas || []).filter(Boolean),
      descripcion: (form.descripcion || "").trim(),
      stockPorTalla: stockPorTallaObj,
      stock: totalStockForm,
      stockMinimo: Number(form.stockMinimo) || 1,
      costoCompra: cNum,
      precioVenta: pNum,
      porcentajeGanancia: porcGananciaFinal,
      ofertaActiva: !!form.ofertaActiva,
      precioOferta: form.precioOferta ? Number(form.precioOferta) : null,
      ofertaHasta: form.ofertaHasta || null,
      categoria: form.categoria,
      imagen: form.imagenes.length > 0 ? form.imagenes[0] : "",
      imagenes: form.imagenes,
      medidas: limpiarMedidas(form.medidas),
      idealPara: limpiarIdealPara(form.idealPara),
      talla: "Varias"
    };

    try {
      if (editandoId) {
        datosGuardar.fechaEdicion = new Date().toISOString();
        if (form.fechaIngreso) datosGuardar.fechaIngreso = form.fechaIngreso;
        const prendaActual = prendas.find(pr => pr.id === editandoId);
        datosGuardar.historial = [
          ...(prendaActual?.historial || []),
          { fecha: datosGuardar.fechaEdicion, tipo: "ajuste_manual", tallas: stockPorTallaObj, costoCompra: cNum }
        ];
        if (!(await ajustarPeso(datosGuardar, prendaActual))) return;
        await updateDoc(doc(db, "prendas", editandoId), datosGuardar);
        // Se conservan campos que el formulario no maneja (p. ej. formasConFoto del probador).
        setPrendas(p => p.map(pr => pr.id === editandoId ? { ...pr, id: editandoId, ...datosGuardar } : pr));
        showToast("✅ Prenda actualizada");
      } else {
        datosGuardar.fechaIngreso = new Date().toISOString();
        datosGuardar.historial = [{ fecha: datosGuardar.fechaIngreso, tipo: "ingreso", tallas: stockPorTallaObj, costoCompra: cNum }];
        if (!(await ajustarPeso(datosGuardar))) return;
        const docRef = await addDoc(collection(db, "prendas"), datosGuardar);
        setPrendas(p => [{ id: docRef.id, ...datosGuardar }, ...p]);
        showToast(`✅ Prenda guardada: ${codigoFinal}`);
      }
      setForm(formBase); setEditandoId(null); setMostrarForm(false);
    } catch (err) {
      console.error("Error al guardar prenda", err);
      const detalle = /exceeds the maximum|too large|INVALID_ARGUMENT/i.test(err?.message || "")
        ? "las fotos pesan demasiado. Quita una o vuelve a subirlas."
        : /permission|unauth/i.test(err?.message || "") ? "tu sesión no tiene permiso. Vuelve a entrar al panel." : "revisa tu conexión e inténtalo de nuevo.";
      setToastLargo(`No se pudo guardar: ${detalle}`);
    }
  };

  const confirmarEliminar = async () => {
    if (!prendaAEliminar) return;
    try {
      await deleteDoc(doc(db, "prendas", prendaAEliminar.id));
      // Fotos del probador viven aparte; si fallan no bloquean el borrado de la prenda.
      await Promise.allSettled(FORMAS.map(({ id }) => deleteDoc(doc(db, COLECCION_FOTOS_FORMA, idFotoForma(prendaAEliminar.id, id)))));
      setPrendas(p => p.filter(pr => pr.id !== prendaAEliminar.id));
      setPrendaAEliminar(null); showToast("🗑️ Prenda eliminada");
    } catch { showToast("❌ Error al eliminar", "danger"); }
  };

  const abrirEdicion = (p) => {
    let tallasForm = { "XS": "", "S": "", "M": "", "L": "", "XL": "", "2XL": "", "3XL": "", "4XL": "" };
    if (p.stockPorTalla) {
      Object.keys(p.stockPorTalla).forEach(k => { if (tallasForm[k] !== undefined) tallasForm[k] = String(p.stockPorTalla[k]); });
    } else if (p.talla && tallasForm[p.talla] !== undefined) {
      tallasForm[p.talla] = String(p.stock);
    }
    const imgsRecuperadas = p.imagenes ? [...p.imagenes] : (p.imagen ? [p.imagen] : []);
    const migrado = !!p.nombre;
    setForm({
      ...p,
      nombre: p.nombre || p.descripcion || "",
      descripcion: migrado ? (p.descripcion || "") : "",
      caracteristicas: Array.isArray(p.caracteristicas) ? p.caracteristicas : [],
      ofertaActiva: !!p.ofertaActiva, precioOferta: p.precioOferta ? String(p.precioOferta) : "", ofertaHasta: p.ofertaHasta || "",
      stockMinimo: String(p.stockMinimo || 1), costoCompra: String(p.costoCompra), precioVenta: String(p.precioVenta), tallas: tallasForm, imagenes: imgsRecuperadas,
      medidas: p.medidas || {}, idealPara: Array.isArray(p.idealPara) ? p.idealPara : []
    });
    setEditandoId(p.id); setMostrarForm(true); window.scrollTo(0, 0);
  };

  const duplicarPrenda = (p) => {
    let tallasForm = { "XS": "", "S": "", "M": "", "L": "", "XL": "", "2XL": "", "3XL": "", "4XL": "" };
    if (p.stockPorTalla) {
      Object.keys(p.stockPorTalla).forEach(k => { if (tallasForm[k] !== undefined) tallasForm[k] = String(p.stockPorTalla[k]); });
    }
    const imgsRecuperadas = p.imagenes ? [...p.imagenes] : (p.imagen ? [p.imagen] : []);
    setForm({
      ...formBase,
      nombre: nombreDe(p) + " (copia)",
      descripcion: p.nombre ? (p.descripcion || "") : "",
      caracteristicas: Array.isArray(p.caracteristicas) ? [...p.caracteristicas] : [],
      sku: p.sku || "",
      categoria: p.categoria || "Blusa",
      costoCompra: String(p.costoCompra),
      precioVenta: String(p.precioVenta),
      stockMinimo: String(p.stockMinimo || 1),
      tallas: tallasForm,
      imagenes: imgsRecuperadas,
      // Mismo corte: se copian medidas e "Ideal para"; las fotos de forma no (son de otra prenda).
      medidas: p.medidas ? JSON.parse(JSON.stringify(p.medidas)) : {},
      idealPara: Array.isArray(p.idealPara) ? [...p.idealPara] : []
    });
    setEditandoId(null); setMostrarForm(true); window.scrollTo(0, 0);
    showToast("📋 Prenda duplicada — edita y guarda", "ok");
  };

  const abrirAjusteRapido = (p) => {
    const spt = p.stockPorTalla || {};
    const tallasActuales = {};
    ordenTallas.forEach(t => { if (spt[t] !== undefined) tallasActuales[t] = Number(spt[t]); });
    setAjusteRapido({ prenda: p, tallas: tallasActuales });
  };

  const cambiarStockRapido = (talla, delta) => {
    setAjusteRapido(prev => ({
      ...prev,
      tallas: { ...prev.tallas, [talla]: Math.max(0, (prev.tallas[talla] || 0) + delta) }
    }));
  };

  const guardarAjusteRapido = async () => {
    if (!ajusteRapido) return;
    setGuardandoAjuste(true);
    try {
      const { prenda, tallas } = ajusteRapido;
      const nuevoTotal = Object.values(tallas).reduce((s, v) => s + Number(v), 0);
      const nuevoSPT = { ...(prenda.stockPorTalla || {}) };
      Object.keys(tallas).forEach(t => { nuevoSPT[t] = tallas[t]; });
      const fechaAjuste = new Date().toISOString();
      const tallasEntrada = {};
      Object.keys(tallas).forEach(t => {
        const anterior = Number((prenda.stockPorTalla || {})[t] || 0);
        if (tallas[t] !== anterior) tallasEntrada[t] = tallas[t] - anterior;
      });
      const nuevoHistorial = [
        ...(prenda.historial || []),
        { fecha: fechaAjuste, tipo: "ajuste", tallas: tallasEntrada }
      ];
      await updateDoc(doc(db, "prendas", prenda.id), { stockPorTalla: nuevoSPT, stock: nuevoTotal, fechaEdicion: fechaAjuste, historial: nuevoHistorial });
      setPrendas(p => p.map(pr => pr.id === prenda.id ? { ...pr, stockPorTalla: nuevoSPT, stock: nuevoTotal, historial: nuevoHistorial } : pr));
      setAjusteRapido(null);
      showToast("✅ Stock actualizado");
    } catch { showToast("❌ Error al guardar", "danger"); }
    setGuardandoAjuste(false);
  };

  const cForm = Number(form.costoCompra) || 0;
  const pForm = Number(form.precioVenta) || 0;
  const gananciaCalculada = cForm > 0 ? ((pForm - cForm) / cForm) * 100 : pForm > 0 ? 100 : 0;
  const gananciaDinero = pForm - cForm;

  const margenColor = (pct) => pct >= 40 ? "#2E7D32" : pct >= 20 ? "#E65100" : "#C62828";
  const margenBg = (pct) => pct >= 40 ? "#E8F5E9" : pct >= 20 ? "#FFF3E0" : "#FFEBEE";

  return (
    <div className="inv-wrapper" style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: "100%", boxSizing: "border-box", overflowX: "hidden" }}>

      <style>{`
        .inv-wrapper * { box-sizing: border-box !important; }
        .grid-prendas { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; width: 100%; }
        @media (min-width: 768px) { .grid-prendas { grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); } }
        .grid-tallas { display: grid; grid-template-columns: repeat(auto-fill, minmax(60px, 1fr)); gap: 8px; width: 100%; }
        .grid-precios { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; }
        .probador-fila-medidas { display: grid; grid-template-columns: 40px repeat(4, minmax(0, 1fr)); gap: 6px; align-items: center; }
        .img-zoom-container { transition: all 0.35s cubic-bezier(0.165,0.84,0.44,1); transform-origin: center left; position: relative; z-index: 10; cursor: pointer; overflow: visible !important; }
        .img-zoom-container img { transition: transform 0.35s ease; backface-visibility: hidden; }
        .img-zoom-container:hover { transform: scale(1.04) translateY(-1px); z-index: 9999; box-shadow: 0 4px 12px rgba(0,0,0,0.12); border-radius: 10px !important; }
        @media (min-width: 768px) { .img-zoom-container:hover { transform: scale(1.08) translateY(-2px); } }
        .upload-mini-btn { width: 60px; height: 60px; border-radius: 12px; background: var(--creme); border: 2px dashed var(--border); display: flex; align-items: center; justify-content: center; color: var(--mid); cursor: pointer; flex-shrink: 0; }
        .ajuste-btn { width: 30px; height: 30px; border-radius: 50%; border: none; font-size: 18px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform 0.1s; }
        .ajuste-btn:active { transform: scale(0.88); }
        .inv-select { background: var(--creme); border: 1px solid var(--border); border-radius: 10px; padding: 7px 10px; font-size: 12px; color: var(--dark); font-family: inherit; }
      `}</style>

      {toast && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: toast.tipo === "ok" ? "var(--dark)" : toast.tipo === "warn" ? "var(--warn)" : "var(--danger)", color: "var(--white)", padding: "10px 20px", borderRadius: toast.msg.length > 45 ? 16 : 100, fontSize: 13, zIndex: 9999, boxShadow: "var(--shadow-lg)", width: "max-content", maxWidth: "calc(100vw - 32px)", textAlign: "center", lineHeight: 1.4 }}>
          {toast.msg}
        </div>
      )}

      {mostrarImportar && (
        <ImportarFactura onBorradorCreado={() => { setMostrarImportar(false); setMostrarBorradores(true); }} onClose={() => setMostrarImportar(false)} />
      )}

      {/* OVERLAY OPTIMIZANDO IMAGEN */}
      {optimizando && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(139,26,77,0.4)", backdropFilter: "blur(4px)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <style>{`
            @keyframes spin-opt { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @keyframes loadbar-opt { 0% { width: 0%; margin-left: 0; } 50% { width: 70%; margin-left: 0; } 100% { width: 0%; margin-left: 100%; } }
          `}</style>
          <div style={{ background: "white", borderRadius: 20, padding: 32, textAlign: "center", maxWidth: 280, boxShadow: "var(--shadow-lg)" }}>
            <div style={{ fontSize: 40, marginBottom: 12, animation: "spin-opt 1s linear infinite", display: "inline-block" }}>⚙️</div>
            <h3 style={{ fontSize: 16, fontFamily: "'Fraunces', serif", fontWeight: 700, color: "var(--rosa-deep)", margin: "0 0 6px" }}>Optimizando imagen</h3>
            <p style={{ fontSize: 13, color: "var(--mid)", margin: "0 0 14px" }}>{optimizando}</p>
            <div style={{ height: 4, background: "var(--rosa-pale)", borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", background: "linear-gradient(90deg, var(--rosa-deep), var(--rosa))", borderRadius: 2, animation: "loadbar-opt 1.5s ease-in-out infinite" }} />
            </div>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR con imagen */}
      {prendaAEliminar && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="animate" style={{ background: "white", padding: 28, borderRadius: 24, width: "90%", maxWidth: 340, textAlign: "center", boxShadow: "var(--shadow-lg)" }}>
            {(() => {
              const img = (prendaAEliminar.imagenes && prendaAEliminar.imagenes[0]) || prendaAEliminar.imagen;
              return img
                ? <img src={img} alt="prenda" style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 16, margin: "0 auto 16px", display: "block", border: "3px solid #FFCDD2" }} />
                : <div style={{ background: "#FFEBEE", width: 60, height: 60, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", color: "var(--danger)" }}><Icon name="trash" size={28} /></div>;
            })()}
            <h3 style={{ fontSize: 18, fontFamily: "'Fraunces', serif", color: "var(--dark)", marginBottom: 8 }}>¿Eliminar Prenda?</h3>
            <p style={{ fontSize: 13, color: "var(--dark)", fontWeight: 700, marginBottom: 4 }}>{nombreDe(prendaAEliminar)}</p>
            <p style={{ fontSize: 12, color: "var(--mid)", marginBottom: 24 }}>{prendaAEliminar.codigo} · {Number(prendaAEliminar.stock)} uds en stock</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setPrendaAEliminar(null)} style={{ flex: 1, background: "var(--border)", color: "var(--dark)", border: "none", padding: "12px", borderRadius: 12, fontWeight: 600 }}>Cancelar</button>
              <button onClick={confirmarEliminar} style={{ flex: 1, background: "var(--danger)", color: "white", border: "none", padding: "12px", borderRadius: 12, fontWeight: 600 }}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AJUSTE RÁPIDO */}
      {ajusteRapido && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)", zIndex: 9999, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div className="animate" style={{ background: "white", borderRadius: "24px 24px 0 0", width: "100%", maxWidth: 480, padding: "24px 20px 40px", boxShadow: "var(--shadow-lg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <p style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 700, color: "var(--dark)", margin: 0 }}>Ajuste rápido de stock</p>
                <p style={{ fontSize: 12, color: "var(--mid)", margin: 0 }}>{nombreDe(ajusteRapido.prenda)}</p>
              </div>
              <button onClick={() => setAjusteRapido(null)} style={{ background: "var(--creme)", border: "none", borderRadius: 50, width: 34, height: 34, fontSize: 20, cursor: "pointer", color: "var(--mid)" }}>×</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
              {Object.entries(ajusteRapido.tallas).map(([talla, cant]) => (
                <div key={talla} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--creme)", borderRadius: 12, padding: "10px 14px" }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "var(--dark)", width: 44 }}>{talla}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <button className="ajuste-btn" onClick={() => cambiarStockRapido(talla, -1)} style={{ background: "#FFEBEE", color: "var(--danger)" }}>−</button>
                    <span style={{ fontSize: 18, fontWeight: 800, color: "var(--dark)", minWidth: 30, textAlign: "center" }}>{cant}</span>
                    <button className="ajuste-btn" onClick={() => cambiarStockRapido(talla, 1)} style={{ background: "#E8F5E9", color: "#2E7D32" }}>+</button>
                  </div>
                  <span style={{ fontSize: 11, color: "var(--mid)", width: 52, textAlign: "right" }}>
                    {cant === 0 ? "Agotada" : `${cant} uds`}
                  </span>
                </div>
              ))}
            </div>

            <p style={{ textAlign: "center", fontSize: 13, color: "var(--mid)", marginBottom: 14 }}>
              Total: <strong style={{ color: "var(--dark)" }}>{Object.values(ajusteRapido.tallas).reduce((s, v) => s + v, 0)} unidades</strong>
            </p>

            <button onClick={guardarAjusteRapido} disabled={guardandoAjuste} style={{ width: "100%", background: "linear-gradient(135deg, var(--rosa-deep), var(--rosa))", color: "white", border: "none", borderRadius: 14, padding: "14px", fontSize: 14, fontWeight: 700 }}>
              {guardandoAjuste ? "Guardando..." : "✅ Guardar cambios"}
            </button>
          </div>
        </div>
      )}

      {/* BARRA SUPERIOR */}
      <div className="no-print" style={{ background: "var(--white)", borderRadius: 20, padding: "20px", border: "1px solid var(--border)", boxShadow: "var(--shadow)", width: "100%" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <div style={{ position: "relative", flex: "1 1 200px", minWidth: 0 }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--mid)" }}><Icon name="search" size={16} /></span>
            <input placeholder="Buscar por nombre, código, SKU o categoría..." value={busqueda} onChange={e => setBusqueda(e.target.value)} disabled={mostrarForm} style={{ paddingLeft: 40, width: "100%", background: "var(--creme)", border: "none" }} />
          </div>
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <button onClick={() => setMostrarImportar(true)} style={{ background: "var(--creme)", color: "var(--rosa-deep)", border: "1.5px solid var(--rosa-soft)", borderRadius: 50, padding: "8px 16px", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
              🧾 Importar
            </button>
            <button onClick={() => { setMostrarForm(!mostrarForm); if (mostrarForm) { setEditandoId(null); setForm(formBase); } }} style={{ background: mostrarForm ? "var(--mid)" : "linear-gradient(135deg, var(--rosa-deep), var(--rosa))", color: "var(--white)", border: "none", borderRadius: 50, padding: "8px 20px", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
              {mostrarForm ? <><Icon name="close" size={16} /> Cancelar</> : <><Icon name="plus" size={16} /> Agregar</>}
            </button>
          </div>
        </div>

        {/* Filtros tiempo */}
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, scrollbarWidth: "none", opacity: mostrarForm ? 0.4 : 1, pointerEvents: mostrarForm ? "none" : "auto", marginBottom: 12 }}>
          {[{ id: "hoy", label: "Hoy" }, { id: "semana", label: "7 Días" }, { id: "mes", label: "Este Mes" }, { id: "todo", label: "Todas" }].map(f => (
            <button key={f.id} onClick={() => setFiltroTiempo(f.id)} style={{ background: filtroTiempo === f.id ? "var(--dark)" : "var(--creme)", color: filtroTiempo === f.id ? "white" : "var(--dark)", border: filtroTiempo === f.id ? "1px solid var(--dark)" : "1px solid transparent", padding: "6px 14px", borderRadius: 50, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", transition: "all 0.2s", cursor: "pointer" }}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Filtro por talla */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12, opacity: mostrarForm ? 0.4 : 1, pointerEvents: mostrarForm ? "none" : "auto" }}>
          <span style={{ fontSize: 11, color: "var(--mid)", fontWeight: 600, whiteSpace: "nowrap" }}>📏 Talla</span>
          <button onClick={() => setFiltroTalla("")}
            style={{ background: !filtroTalla ? "var(--rosa-deep)" : "var(--creme)", color: !filtroTalla ? "white" : "var(--mid)", border: `1px solid ${!filtroTalla ? "var(--rosa-deep)" : "transparent"}`, padding: "6px 14px", borderRadius: 50, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", cursor: "pointer", transition: "all 0.2s" }}>
            Todas
          </button>
          {chipsTalla.map(({ talla, cuantas }) => {
            const activo = filtroTalla === talla;
            const vacia  = cuantas === 0;
            return (
              <button key={talla} onClick={() => setFiltroTalla(activo ? "" : talla)} disabled={vacia}
                title={vacia ? `Sin stock en talla ${talla}` : `${cuantas} referencia${cuantas === 1 ? "" : "s"} con stock en ${talla}`}
                style={{ background: activo ? "var(--rosa-deep)" : "var(--creme)", color: activo ? "white" : vacia ? "var(--border)" : "var(--dark)", border: `1px solid ${activo ? "var(--rosa-deep)" : "transparent"}`, padding: "6px 12px", borderRadius: 50, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", cursor: vacia ? "not-allowed" : "pointer", opacity: vacia ? 0.5 : 1, transition: "all 0.2s" }}>
                {talla}
                {!vacia && <span style={{ marginLeft: 5, fontSize: 10, fontWeight: 700, opacity: 0.7 }}>{cuantas}</span>}
              </button>
            );
          })}
        </div>

        {/* Filtros secundarios */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", opacity: mostrarForm ? 0.4 : 1, pointerEvents: mostrarForm ? "none" : "auto" }}>
          <select className="inv-select" value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)}>
            <option value="todas">Todas las categorías</option>
            {categorias.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="inv-select" value={filtroStock} onChange={e => setFiltroStock(e.target.value)}>
            <option value="todas">Todo el stock</option>
            <option value="ok">Stock OK</option>
            <option value="critico">Stock crítico</option>
            <option value="agotadas">Agotadas</option>
          </select>
          <select className="inv-select" value={ordenarPor} onChange={e => setOrdenarPor(e.target.value)}>
            <option value="fecha">Recientes primero</option>
            <option value="margen">Mayor margen</option>
            <option value="precio">Mayor precio</option>
            <option value="stock">Mayor stock</option>
          </select>
        </div>
      </div>

      {/* COLA DE BORRADORES */}
      {mostrarBorradores && (
        <div className="animate" style={{ background: "var(--white)", borderRadius: 20, padding: 20, border: "1.5px solid var(--warn)", boxShadow: "var(--shadow)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 12, background: "#FFF3E0", color: "var(--warn)", padding: "4px 12px", borderRadius: 20, fontWeight: 700 }}>🧾 Cola de Revisión IA</span>
            <button onClick={() => setMostrarBorradores(false)} style={{ background: "transparent", border: "none", color: "var(--mid)", fontSize: 18, cursor: "pointer" }}>×</button>
          </div>
          <ColaBorradores setPrendas={setPrendas} onCerrar={() => setMostrarBorradores(false)} />
        </div>
      )}

      {/* FORMULARIO */}
      {mostrarForm && (
        <div className="animate" style={{ background: "var(--white)", borderRadius: 20, padding: "20px", boxShadow: "var(--shadow)", border: "1.5px solid var(--rosa-soft)", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
            <p style={{ fontFamily: "'Fraunces', serif", fontSize: 18, fontWeight: 700, color: "var(--rosa-deep)", margin: 0 }}>{editandoId ? `Editando: ${form.codigo}` : "Nueva prenda"}</p>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--mid)", background: "var(--creme)", padding: "4px 10px", borderRadius: 50 }}>{form.imagenes.length} / 4 fotos</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%", minWidth: 0 }}>

            <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6, scrollbarWidth: "none" }}>
              {form.imagenes.map((img, idx) => (
                <div key={`${idx}-${img.slice(-24)}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
                  <div style={{ position: "relative", width: 76, height: 76, borderRadius: 12, overflow: "hidden", border: idx === 0 ? "2px solid var(--rosa-deep)" : "1px solid var(--border)" }}>
                    <img src={img} alt={`foto ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button type="button" aria-label={`Quitar foto ${idx + 1}`} onClick={() => eliminarFoto(idx)} style={{ position: "absolute", top: 3, right: 3, background: "rgba(0,0,0,0.6)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>✕</button>
                    {idx === 0
                      ? <span style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "var(--rosa-deep)", color: "white", fontSize: 9, textAlign: "center", padding: "2px 0", fontWeight: "bold" }}>Principal</span>
                      : <button type="button" onClick={() => moverFoto(idx, 0)} style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,0.88)", color: "var(--rosa-deep)", border: "none", fontSize: 9, fontWeight: 700, padding: "3px 0", cursor: "pointer" }}>★ Principal</button>}
                  </div>
                  {form.imagenes.length > 1 && (
                    <div style={{ display: "flex", gap: 4 }}>
                      <button type="button" aria-label={`Mover foto ${idx + 1} a la izquierda`} disabled={idx === 0} onClick={() => moverFoto(idx, idx - 1)} style={{ width: 34, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "var(--white)", color: "var(--dark)", fontSize: 14, opacity: idx === 0 ? 0.3 : 1, cursor: idx === 0 ? "default" : "pointer", padding: 0 }}>‹</button>
                      <button type="button" aria-label={`Mover foto ${idx + 1} a la derecha`} disabled={idx === form.imagenes.length - 1} onClick={() => moverFoto(idx, idx + 1)} style={{ width: 34, height: 28, borderRadius: 8, border: "1px solid var(--border)", background: "var(--white)", color: "var(--dark)", fontSize: 14, opacity: idx === form.imagenes.length - 1 ? 0.3 : 1, cursor: idx === form.imagenes.length - 1 ? "default" : "pointer", padding: 0 }}>›</button>
                    </div>
                  )}
                </div>
              ))}
              {form.imagenes.length < 4 && (
                <label className="upload-mini-btn">
                  <Icon name="plus" size={20} />
                  <input type="file" accept="image/*,.heic,.heif" multiple onChange={handleImageUpload} style={{ display: "none" }} />
                </label>
              )}
            </div>

            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>
                Nombre corto
                <span style={{ fontWeight: 400 }}> (título que verán tus clientas)</span>
                <span style={{ fontWeight: 400, color: (form.nombre || "").length > 40 ? "var(--danger)" : "var(--mid)" }}> — {(form.nombre || "").length}/40</span>
              </label>
              <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} style={{ width: "100%" }} placeholder="Ej: Blusa Auralis" />
              <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["Blusa + color + detalle", "Vestido + estilo + ocasión", "Conjunto + material + corte", "Falda + largo + estampado"].map(tip => (
                  <span key={tip} style={{ fontSize: 10, color: "var(--rosa-deep)", background: "var(--rosa-pale)", padding: "2px 8px", borderRadius: 10 }}>💡 {tip}</span>
                ))}
              </div>
            </div>

            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>
                Características destacadas
                <span style={{ fontWeight: 400 }}> (una por línea, se muestran como bullets)</span>
              </label>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={nuevaCaracteristica} onChange={e => setNuevaCaracteristica(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); agregarCaracteristica(); } }}
                  style={{ width: "100%" }} placeholder="Ej: Cuello en V profundo" />
                <button type="button" onClick={agregarCaracteristica} style={{ flexShrink: 0, background: "var(--rosa-pale)", color: "var(--rosa-deep)", border: "none", borderRadius: 10, padding: "0 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Agregar</button>
              </div>
              {form.caracteristicas?.length > 0 && (
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                  {form.caracteristicas.map((c, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--creme)", borderRadius: 10, padding: "6px 10px" }}>
                      <span style={{ flex: 1, fontSize: 13, color: "var(--dark)" }}>{c}</span>
                      <button type="button" onClick={() => quitarCaracteristica(i)} style={{ background: "none", border: "none", color: "var(--mid)", fontSize: 16, cursor: "pointer", lineHeight: 1 }}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Descripción corta <span style={{ fontWeight: 400 }}>(opcional)</span></label>
              <textarea value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} rows={3} style={{ width: "100%", resize: "vertical" }} placeholder="Ej: Ideal para el día a día, tela fresca y liviana." />
            </div>

            <div style={{ width: "100%" }}>
              <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>SKU del Proveedor <span style={{ fontWeight: 400 }}>(opcional — para resurtido automático)</span></label>
              <input value={form.sku || ""} onChange={e => setForm({ ...form, sku: e.target.value })} style={{ width: "100%" }} placeholder="Ej: ABC-123" />
            </div>

            <div className="grid-precios">
              <div style={{ width: "100%" }}>
                <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Categoría</label>
                <select className="inv-select" value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} style={{ width: "100%" }}>
                  {categorias.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ width: "100%" }}>
                <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Alerta Mínimos</label>
                <input type="number" value={form.stockMinimo} onChange={e => setForm({ ...form, stockMinimo: e.target.value })} style={{ width: "100%" }} />
              </div>
            </div>

            <div style={{ background: "var(--creme)", padding: "16px", borderRadius: 12, width: "100%" }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--dark)", marginBottom: 12, display: "block" }}>Stock por Talla</label>
              <div className="grid-tallas">
                {ordenTallas.map(t => (
                  <div key={t} style={{ display: "flex", flexDirection: "column", gap: 4, width: "100%" }}>
                    <label style={{ fontSize: 11, color: "var(--mid)", textAlign: "center", fontWeight: 600 }}>{t}</label>
                    <input type="number" min="0" placeholder="0" value={form.tallas[t]} onChange={e => setForm({ ...form, tallas: { ...form.tallas, [t]: e.target.value } })} style={{ textAlign: "center", padding: "8px 0", width: "100%" }} />
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: "#FDF5F6", padding: 16, borderRadius: 12, width: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="grid-precios">
                <div style={{ width: "100%" }}>
                  <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Costo ($)</label>
                  <input type="text" value={form.costoCompra ? fmtNum(form.costoCompra) : ""} style={{ width: "100%", background: "white" }} onChange={e => setForm({ ...form, costoCompra: parseNum(e.target.value) })} />
                </div>
                <div style={{ width: "100%" }}>
                  <label style={{ fontSize: 11, color: "var(--rosa-deep)", fontWeight: 600, paddingLeft: 4 }}>Precio Venta ($)</label>
                  <input type="text" value={form.precioVenta ? fmtNum(form.precioVenta) : ""} style={{ width: "100%", background: "white", borderColor: "var(--rosa-soft)" }} onChange={e => setForm({ ...form, precioVenta: parseNum(e.target.value) })} />
                </div>
              </div>
              <div style={{ width: "100%", background: "white", padding: "12px", borderRadius: 10, border: `1px dashed ${gananciaCalculada > 0 ? "var(--success)" : "var(--mid)"}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, color: "var(--mid)", fontWeight: 600 }}>Ganancia calculada:</span>
                <div style={{ textAlign: "right" }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: gananciaCalculada > 0 ? "var(--success)" : "var(--dark)" }}>{gananciaCalculada.toFixed(0)}%</p>
                  <p style={{ margin: 0, fontSize: 10, color: "var(--mid)" }}>Neto: {fmt(gananciaDinero)}</p>
                </div>
              </div>

              <div style={{ width: "100%", background: "white", padding: "12px", borderRadius: 10, border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--dark)" }}>🏷️ Oferta activa</span>
                  <button type="button" onClick={() => setForm({ ...form, ofertaActiva: !form.ofertaActiva })}
                    style={{ width: 40, height: 24, borderRadius: 12, background: form.ofertaActiva ? "#8B1A4D" : "#D1C4CA", border: "none", cursor: "pointer", position: "relative", flexShrink: 0, transition: "background 0.2s" }}>
                    <span style={{ position: "absolute", top: 2, left: form.ofertaActiva ? 18 : 2, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.18)" }} />
                  </button>
                </div>
                {form.ofertaActiva && (
                  <div className="grid-precios" style={{ marginTop: 12 }}>
                    <div style={{ width: "100%" }}>
                      <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Precio de oferta ($)</label>
                      <input type="text" value={form.precioOferta ? fmtNum(form.precioOferta) : ""} style={{ width: "100%" }} onChange={e => setForm({ ...form, precioOferta: parseNum(e.target.value) })} />
                    </div>
                    <div style={{ width: "100%" }}>
                      <label style={{ fontSize: 11, color: "var(--mid)", paddingLeft: 4 }}>Vence el <span style={{ fontWeight: 400 }}>(opcional)</span></label>
                      <input type="date" value={form.ofertaHasta} style={{ width: "100%" }} onChange={e => setForm({ ...form, ofertaHasta: e.target.value })} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <ProbadorAdmin
              prendaId={editandoId}
              formasConFoto={prendas.find(pr => pr.id === editandoId)?.formasConFoto}
              onFormasConFoto={(formasConFoto) => setPrendas(p => p.map(pr => pr.id === editandoId ? { ...pr, formasConFoto } : pr))}
              medidas={form.medidas}
              onMedidas={(medidas) => setForm(f => ({ ...f, medidas }))}
              idealPara={form.idealPara}
              onIdealPara={(idealPara) => setForm(f => ({ ...f, idealPara }))}
              avisar={showToast}
            />
          </div>

          <button onClick={guardar} style={{ marginTop: 20, width: "100%", background: "linear-gradient(135deg, var(--success), #43A047)", color: "var(--white)", border: "none", borderRadius: 12, padding: "14px", fontSize: 14, fontWeight: 600, display: "flex", justifyContent: "center", gap: 8 }}>
            <Icon name="check" size={16} /> {editandoId ? "Actualizar Inventario" : "Guardar Producto"}
          </button>
        </div>
      )}

      {/* MINI RESUMEN */}
      <div style={{ background: "var(--white)", borderRadius: 16, padding: "14px 20px", border: "1px solid var(--border)", boxShadow: "var(--shadow)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div>
            <p style={{ fontSize: 18, fontWeight: 800, color: "var(--rosa-deep)", margin: 0 }}>{resumen.refs}</p>
            <p style={{ fontSize: 10, color: "var(--mid)", margin: 0, textTransform: "uppercase", letterSpacing: 0.8 }}>Referencias</p>
          </div>
          <div>
            <p style={{ fontSize: 18, fontWeight: 800, color: "var(--dark)", margin: 0 }}>{resumen.unidades}</p>
            <p style={{ fontSize: 10, color: "var(--mid)", margin: 0, textTransform: "uppercase", letterSpacing: 0.8 }}>Unidades</p>
          </div>
          <div>
            <p style={{ fontSize: 18, fontWeight: 800, color: "#2E7D32", margin: 0 }}>{fmt(resumen.capital)}</p>
            <p style={{ fontSize: 10, color: "var(--mid)", margin: 0, textTransform: "uppercase", letterSpacing: 0.8 }}>Capital</p>
          </div>
        </div>
        <p style={{ fontSize: 13, color: "var(--mid)", margin: 0 }}>
          Mostrando <strong style={{ color: "var(--dark)" }}>{filtradas.length}</strong> de {resumen.refs}
        </p>
        <button onClick={descargarExcelInventario} disabled={!prendas.length} className="no-print" style={{ background: "linear-gradient(135deg, var(--rosa-deep), var(--rosa))", color: "white", border: "none", borderRadius: 50, padding: "8px 16px", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", cursor: prendas.length ? "pointer" : "not-allowed", opacity: prendas.length ? 1 : 0.5 }}>
          ⬇️ Descargar información de inventario
        </button>
      </div>

      {/* GRID */}
      <div className="grid-prendas">
        {filtradas.length === 0 && <p style={{ fontSize: 13, color: "var(--mid)", padding: "10px" }}>No hay prendas con estos filtros.</p>}
        {filtradas.map(p => {
          const tallasArray = p.stockPorTalla
            ? Object.entries(p.stockPorTalla).sort((a, b) => ordenTallas.indexOf(a[0]) - ordenTallas.indexOf(b[0]))
            : (p.talla ? [[p.talla, Number(p.stock)]] : []);
          const totalStock = tallasArray.reduce((acc, [, cant]) => acc + Number(cant), 0);
          const fechaMostrar = p.fechaEdicion ? `Act: ${fmtFecha(p.fechaEdicion)}` : p.fechaIngreso ? `Ing: ${fmtFecha(p.fechaIngreso)}` : "Registro antiguo";
          const imgMostrar = (p.imagenes && p.imagenes.length > 0) ? p.imagenes[0] : p.imagen;
          const costo = Number(p.costoCompra) || 0;
          const precio = Number(p.precioVenta) || 0;
          const margen = costo > 0 ? Math.round(((precio - costo) / costo) * 100) : precio > 0 ? 100 : 0;
          const tallasAjustables = p.stockPorTalla
            ? Object.fromEntries(Object.entries(p.stockPorTalla).map(([t, v]) => [t, Number(v)]))
            : {};
          const tieneAjustables = Object.keys(tallasAjustables).length > 0;

          return (
            <div key={p.id} className="animate" style={{ background: "var(--white)", borderRadius: 20, padding: "20px", border: "1px solid var(--border)", boxShadow: "var(--shadow)", display: "flex", flexDirection: "column", gap: 14, width: "100%", position: "relative" }}>

              {/* Badge margen */}
              <div style={{ position: "absolute", top: 14, right: 14, background: margenBg(margen), color: margenColor(margen), padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800, zIndex: 1 }}>
                {margen}% margen
              </div>

              {/* Header */}
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", paddingRight: 88 }}>
                <div className="img-zoom-container" style={{ width: 64, height: 64, borderRadius: 12, background: "var(--rosa-pale)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                  {imgMostrar
                    ? <img src={imgMostrar} alt="Prenda" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 12 }} />
                    : <Icon name="image" size={24} color="var(--rosa-deep)" />}
                  {p.imagenes && p.imagenes.length > 1 && (
                    <div style={{ position: "absolute", bottom: -4, right: -4, background: "var(--dark)", color: "white", padding: "2px 6px", borderRadius: 8, fontSize: 9, fontWeight: 800, border: "2px solid white" }}>+{p.imagenes.length - 1}</div>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: "var(--dark)", margin: "0 0 3px 0", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>{nombreDe(p)}{!p.nombre && <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, color: "var(--warn)", background: "#FFF3E0", padding: "2px 7px", borderRadius: 10, whiteSpace: "nowrap" }}>Falta migrar</span>}{ofertaVigente(p) && <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, color: "#fff", background: "#8B1A4D", padding: "2px 7px", borderRadius: 10, whiteSpace: "nowrap" }}>🏷️ OFERTA</span>}</p>
                  <p style={{ fontSize: 11, color: "var(--mid)", margin: "0 0 2px 0" }}>{p.categoria} · {p.codigo}</p>
                  {p.sku && (
                    <p style={{ fontSize: 10, color: "var(--mid)", margin: "0 0 4px 0", fontFamily: "monospace", background: "var(--creme)", display: "inline-block", padding: "1px 7px", borderRadius: 4 }}>SKU: {p.sku}</p>
                  )}
                  <p style={{ fontSize: 18, fontWeight: 800, color: "var(--rosa-deep)", margin: 0 }}>
                    {ofertaVigente(p) ? <><span style={{ fontSize: 13, fontWeight: 500, color: "var(--mid)", textDecoration: "line-through", marginRight: 6 }}>{fmt(p.precioVenta)}</span>{fmt(p.precioOferta)}</> : fmt(p.precioVenta)}
                  </p>
                </div>
              </div>

              {/* Stock tallas */}
              <div style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: "var(--mid)", letterSpacing: 1, textTransform: "uppercase", margin: 0 }}>Stock por talla</p>
                  <p style={{ fontSize: 9, color: "var(--mid)", margin: 0 }}><Icon name="calendar" size={10} /> {fechaMostrar}</p>
                </div>
                <div className="grid-tallas">
                  {tallasArray.map(([t, cant]) => {
                    const num = Number(cant);
                    const isAgotada = num === 0;
                    const isWarn = num > 0 && num <= (Number(p.stockMinimo) || 1);
                    const bg = isAgotada ? "#FFEBEE" : isWarn ? "#FFF8E1" : "#E8F5E9";
                    const col = isAgotada ? "#C62828" : isWarn ? "#E65100" : "#2E7D32";
                    const brd = isAgotada ? "#FFCDD2" : isWarn ? "#FFECB3" : "#C8E6C9";
                    const dot = isAgotada ? "#E53935" : isWarn ? "#FB8C00" : "#43A047";
                    return (
                      <div key={t} style={{ background: bg, border: `1px solid ${brd}`, color: col, padding: "8px 4px", borderRadius: 10, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, position: "relative" }}>
                        <div style={{ width: 6, height: 6, borderRadius: "50%", background: dot, position: "absolute", top: 4, right: 4 }} />
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{t}</span>
                        <span style={{ fontSize: 9, fontWeight: 600 }}>{isAgotada ? "Agotada" : `${num} uds`}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Totales */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "#F9FAFB", borderRadius: 12 }}>
                <div>
                  <span style={{ fontSize: 10, color: "var(--mid)", display: "block" }}>Total stock</span>
                  <span style={{ fontSize: 13, color: "var(--dark)", fontWeight: 700 }}>{totalStock} uds</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: 10, color: "var(--mid)", display: "block" }}>Valor inventario</span>
                  <span style={{ fontSize: 13, color: "var(--rosa-deep)", fontWeight: 700 }}>{fmt(totalStock * precio)}</span>
                </div>
              </div>

              {/* Historial */}
              {p.historial && p.historial.length > 0 && (
                <div>
                  <button
                    onClick={() => setHistorialAbierto(historialAbierto === p.id ? null : p.id)}
                    style={{ width: "100%", background: "var(--creme)", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 14px", fontSize: 12, fontWeight: 600, color: "var(--mid)", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                  >
                    <span>📋 Historial de movimientos ({p.historial.length})</span>
                    <span>{historialAbierto === p.id ? "▲" : "▼"}</span>
                  </button>
                  {historialAbierto === p.id && (
                    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
                      {[...p.historial].reverse().map((h, i) => {
                        const tipoBg   = h.tipo === "ingreso" ? "#E8F5E9" : h.tipo === "resurtido" ? "#E3F2FD" : "#FFF3E0";
                        const tipoCol  = h.tipo === "ingreso" ? "#2E7D32" : h.tipo === "resurtido" ? "#1565C0" : "#E65100";
                        const tipoLabel = h.tipo === "ingreso" ? "Ingreso inicial" : h.tipo === "resurtido" ? "Resurtido" : "Ajuste";
                        const tallasEntries = Object.entries(h.tallas || {}).filter(([, v]) => v !== 0);
                        return (
                          <div key={i} style={{ background: "#FAFAFA", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--border)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                              <span style={{ fontSize: 11, fontWeight: 700, background: tipoBg, color: tipoCol, padding: "2px 8px", borderRadius: 20 }}>{tipoLabel}</span>
                              <span style={{ fontSize: 10, color: "var(--mid)" }}>{fmtFecha(h.fecha)}</span>
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {tallasEntries.map(([t, v]) => (
                                <span key={t} style={{ fontSize: 11, fontWeight: 700, background: "white", border: "1px solid var(--border)", borderRadius: 8, padding: "3px 8px", color: h.tipo === "ajuste" ? (v > 0 ? "#2E7D32" : "#C62828") : "var(--dark)" }}>
                                  {t}: {h.tipo === "ajuste" ? (v > 0 ? `+${v}` : v) : `+${v}`} uds
                                </span>
                              ))}
                              {tallasEntries.length === 0 && <span style={{ fontSize: 11, color: "var(--mid)" }}>Sin cambios de talla</span>}
                            </div>
                            {h.costoCompra > 0 && (
                              <p style={{ margin: "6px 0 0", fontSize: 10, color: "var(--mid)" }}>Costo: {fmt(h.costoCompra)} por ud</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Acciones */}
              <div style={{ display: "flex", gap: 6, borderTop: "1px solid var(--border)", paddingTop: 14, flexWrap: "wrap" }}>
                {tieneAjustables && (
                  <button onClick={() => abrirAjusteRapido(p)} style={{ flex: "1 1 auto", background: "#E3F2FD", color: "#1565C0", border: "none", borderRadius: 12, padding: "10px 8px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    ± Stock
                  </button>
                )}
                <button onClick={() => duplicarPrenda(p)} style={{ flex: "1 1 auto", background: "var(--creme)", color: "var(--dark)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 8px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  📋 Duplicar
                </button>
                <button onClick={() => abrirEdicion(p)} style={{ flex: "1 1 auto", background: "var(--white)", color: "var(--rosa-deep)", border: "1px solid var(--rosa-soft)", borderRadius: 12, padding: "10px 8px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  ✏️ Editar
                </button>
                <button onClick={() => setPrendaAEliminar(p)} style={{ flex: "0 0 auto", background: "#FFEBEE", color: "var(--danger)", border: "none", borderRadius: 12, padding: "10px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  🗑️
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

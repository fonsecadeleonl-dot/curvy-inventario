import { useEffect, useMemo, useRef, useState } from "react";
import { fmt, nombreDe, ofertaVigente } from "../../utils.jsx";
import { formaPorId, guardarForma, leerFormaGuardada, tieneFotoForma } from "../../probador.js";
import { useCarrito } from "../lib/carritoContexto.js";
import { fotoDe } from "../lib/prenda.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { navegar as navegarHash, volver } from "../lib/useRuta.js";
import { actualizarQuery, chipsDeCategoria, idCategoria } from "../catalogo/filtros.js";
import { IconoBolsa } from "../iconos.jsx";
import {
  VALOR_VER_TODO, cuerpoDesdeQuery, enlaceAbsoluto, esIdealPara, indiceCircular, indiceDePrenda, nombreCuerpo, prendasShowroom,
} from "../showroom/logica.js";
import { cargarFotoCuerpo } from "../showroom/fotosCuerpo.js";
import { leerBandera, marcarBandera, useEsMovil, useImagenExiste } from "../showroom/hooks.js";
import ElegirCuerpo from "../showroom/ElegirCuerpo.jsx";
import Escenario from "../showroom/Escenario.jsx";
import TarjetaPrenda, { NombrePrecio } from "../showroom/TarjetaPrenda.jsx";
import PanelMedir, { TeResalta } from "../showroom/PanelMedir.jsx";
import CompraShowroom from "../showroom/CompraShowroom.jsx";
import { IconoMano, IconoVolver } from "../showroom/IconosShowroom.jsx";
import "../showroom/showroom.css";

const CLAVE_PISTA = "curvy_pista_showroom";
const ESCENARIO = { escritorio: "/showroom/escenario-escritorio.webp", movil: "/showroom/escenario-movil.webp" };
const esCampoDeTexto = (el) => el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

// #/showroom?c=&p=&cat= — Probador virtual (docs/showroom-spec.json → showroom_virtual).
// c = cuerpo (id guardado o de la spec; "todo" = ver sin cuerpo), p = prenda, cat = categoría (ids del catálogo).
// Celular: capa a pantalla completa (barra propia, escenario y hoja de compra). Escritorio: tarjeta · escenario · panel.
export default function PaginaShowroom({ prendas = [], ruta, navegar }) {
  const query = useMemo(() => ruta?.query || {}, [ruta?.query]);
  const movil = useEsMovil();
  const { cantidadTotal } = useCarrito();
  const [guardado, setGuardado] = useState(leerFormaGuardada);
  const [cambiandoCuerpo, setCambiandoCuerpo] = useState(false);
  const [vista, setVista] = useState({ prendaId: null, src: null });
  const [pista, setPista] = useState(() => !leerBandera(CLAVE_PISTA));
  const tira = useRef(null);

  const { cuerpo, elegir } = cuerpoDesdeQuery(query.c, guardado);
  const cat = idCategoria(query.cat);
  const lista = useMemo(() => prendasShowroom(prendas, cat, cuerpo), [prendas, cat, cuerpo]);
  const indice = indiceDePrenda(lista, query.p);
  const prenda = lista[indice] || null;
  const chips = useMemo(() => chipsDeCategoria(prendas, cat), [prendas, cat]);
  const vistaActual = prenda && vista.prendaId === prenda.id ? vista.src : null;
  const enlace = prenda ? enlaceAbsoluto(window.location.origin, construirHash(RUTAS.producto, { id: prenda.id })) : "";
  const conEscenario = useImagenExiste(movil ? ESCENARIO.movil : ESCENARIO.escritorio);
  const mostrarElegir = elegir || cambiandoCuerpo;

  // Cambios de c / p / cat: sin nueva entrada en el historial (el botón atrás sale del showroom).
  const irA = (cambios) => navegarHash(construirHash(RUTAS.showroom, {}, actualizarQuery(query, cambios)), { reemplazar: true });

  const elegirCuerpo = (id) => {
    guardarForma(id);
    setGuardado(id);
    setCambiandoCuerpo(false);
    irA({ c: formaPorId(id)?.idSpec || id, p: prenda?.id });
  };
  const verTodo = () => { setCambiandoCuerpo(false); irA({ c: VALOR_VER_TODO, p: prenda?.id }); };
  const cerrarPista = () => { if (pista) { setPista(false); marcarBandera(CLAVE_PISTA); } };
  const pasar = (paso) => {
    if (lista.length < 2) return;
    cerrarPista();
    irA({ p: lista[indiceCircular(indice, paso, lista.length)].id });
  };
  const elegirPrenda = (p) => irA({ p: p.id });
  const elegirCategoria = (id) => irA({ cat: id, p: null });

  // Precarga la foto del cuerpo de la prenda anterior y la siguiente.
  useEffect(() => {
    if (!cuerpo || lista.length < 2) return;
    [-1, 1].forEach((paso) => {
      const vecina = lista[indiceCircular(indice, paso, lista.length)];
      if (tieneFotoForma(vecina, cuerpo)) cargarFotoCuerpo(vecina.id, cuerpo);
    });
  }, [lista, indice, cuerpo]);

  // Escritorio: flechas del teclado cambian de prenda (no mientras se escribe ni en la pantalla de elegir cuerpo).
  const pasarRef = useRef(pasar);
  useEffect(() => { pasarRef.current = pasar; });
  useEffect(() => {
    if (movil || mostrarElegir) return undefined;
    const alTeclear = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || esCampoDeTexto(e.target)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); pasarRef.current(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); pasarRef.current(1); }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [movil, mostrarElegir]);

  // La miniatura activa queda a la vista en la tira.
  useEffect(() => {
    tira.current?.querySelector("[aria-current='true']")?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [prenda?.id]);

  // La pista "Desliza para ver otra prenda" se muestra una sola vez y se va sola.
  const verPista = pista && movil && !mostrarElegir && lista.length > 1;
  useEffect(() => {
    if (!verPista) return undefined;
    const t = setTimeout(() => { setPista(false); marcarBandera(CLAVE_PISTA); }, 5000);
    return () => clearTimeout(t);
  }, [verPista]);

  const clases = ["sr", movil ? "sr--movil" : "sr--escritorio", conEscenario ? "sr--con-escenario" : ""].filter(Boolean).join(" ");
  const fondo = conEscenario ? { backgroundImage: `url(${movil ? ESCENARIO.movil : ESCENARIO.escritorio})` } : undefined;
  const hashCarrito = construirHash(RUTAS.carrito);

  const barraMovil = movil && (
    <header className="sr-barra">
      <button type="button" className="sr-barra__volver" onClick={() => (cambiandoCuerpo && !elegir ? setCambiandoCuerpo(false) : volver(construirHash(RUTAS.home)))}>
        <IconoVolver size={20} /> Volver
      </button>
      {!mostrarElegir && (
        <button type="button" className="sr-chip-cuerpo" onClick={() => setCambiandoCuerpo(true)}
          aria-label={cuerpo ? `Mi cuerpo: ${nombreCuerpo(cuerpo)}. Cambiar` : "Elegir mi cuerpo"}>
          {cuerpo ? <>Mi cuerpo: <strong>{nombreCuerpo(cuerpo)}</strong></> : "Elegir mi cuerpo"}
        </button>
      )}
      <a href={hashCarrito} className="sr-barra__bolsa" onClick={(e) => { e.preventDefault(); navegar(hashCarrito); }}
        aria-label={`Mi carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "prenda" : "prendas"}`}>
        <IconoBolsa size={24} />
        {cantidadTotal > 0 && <span className="sr-barra__contador" aria-hidden="true">{cantidadTotal}</span>}
      </a>
    </header>
  );

  if (mostrarElegir) {
    return (
      <div className={`${clases} sr--elegir`} style={fondo}>
        {barraMovil}
        <div className="sr-elegir-envoltura">
          {!movil && cambiandoCuerpo && !elegir && (
            <button type="button" className="sr-enlace sr-elegir__cerrar" onClick={() => setCambiandoCuerpo(false)}>
              <IconoVolver size={18} /> Volver al probador
            </button>
          )}
          <ElegirCuerpo actual={cuerpo} onElegir={elegirCuerpo} onVerTodo={verTodo} />
        </div>
      </div>
    );
  }

  const categorias = (
    <nav className="sr-categorias" aria-label="Categorías">
      {chips.map((c) => (
        <button key={c.id || "todo"} type="button" aria-pressed={c.id === cat} onClick={() => elegirCategoria(c.id)}
          className={`sr-categoria${c.id === cat ? " sr-categoria--activa" : ""}`}>
          {movil ? c.etiqueta : c.etiqueta.charAt(0) + c.etiqueta.slice(1).toLowerCase()}
        </button>
      ))}
      {!movil && (
        <button type="button" className="sr-categoria sr-categoria--cuerpo" onClick={() => setCambiandoCuerpo(true)}>
          {cuerpo ? <>Mi cuerpo: <strong>{nombreCuerpo(cuerpo)}</strong></> : "Elegir mi cuerpo"}
        </button>
      )}
    </nav>
  );

  if (!prenda) {
    return (
      <div className={clases} style={fondo}>
        {barraMovil}
        {categorias}
        <div className="sr-vacio">
          <p>Pronto llegan nuevas pintas para esta categoría.</p>
          {cat && <button type="button" className="sr-boton sr-boton--primario" onClick={() => elegirCategoria("")}>Ver todas las prendas</button>}
        </div>
      </div>
    );
  }

  const escenario = (
    <Escenario prenda={prenda} cuerpo={cuerpo} vista={vistaActual} total={lista.length} onPaso={pasar} enlace={enlace} onDeslizar={cerrarPista} />
  );
  const enOferta = ofertaVigente(prenda);
  const hashFicha = construirHash(RUTAS.producto, { id: prenda.id });

  if (movil) {
    return (
      <div className={clases} style={fondo}>
        {barraMovil}
        {categorias}
        <div className="sr-centro">
          {escenario}
          {verPista && (
            <p className="sr-pista" role="status"><span className="sr-pista__mano"><IconoMano /></span>Desliza para ver otra prenda</p>
          )}
        </div>
        <section className="sr-hoja" aria-label="Comprar esta prenda">
          <div className="sr-hoja__fila">
            <a href={hashFicha} className="sr-hoja__nombre" onClick={(e) => { e.preventDefault(); navegar(hashFicha); }}>{nombreDe(prenda)}</a>
            <p className="sr-hoja__precios">
              <span className="sr-prenda__precio">{fmt(enOferta ? prenda.precioOferta : prenda.precioVenta)}</span>
              {enOferta && <s className="sr-prenda__antes">{fmt(prenda.precioVenta)}</s>}
            </p>
          </div>
          {cuerpo && esIdealPara(prenda, cuerpo) && <span className="sr-insignia">Ideal para tu cuerpo</span>}
          <CompraShowroom key={prenda.id} prenda={prenda} cuerpo={cuerpo} enlace={enlace} compacto />
        </section>
      </div>
    );
  }

  return (
    <div className={clases} style={fondo}>
      {categorias}
      <div className="sr-grilla">
        <TarjetaPrenda prenda={prenda} vista={vistaActual} hayCuerpo={Boolean(cuerpo)} navegar={navegar}
          onVista={(src) => setVista({ prendaId: prenda.id, src })} />
        <div className="sr-centro">{escenario}</div>
        {cuerpo ? (
          <PanelMedir prenda={prenda} cuerpo={cuerpo} onCuerpo={elegirCuerpo} enlace={enlace} />
        ) : (
          <aside className="sr-tarjeta sr-panel" aria-label="Comprar esta prenda">
            <NombrePrecio prenda={prenda} />
            <h2 className="sr-panel__titulo">Mídela en tu cuerpo</h2>
            <p className="sr-panel__sub">Elige tu tipo de cuerpo y te mostramos cada prenda en una modelo parecida a ti.</p>
            <button type="button" className="sr-boton sr-boton--secundario" onClick={() => setCambiandoCuerpo(true)}>Elegir mi cuerpo</button>
            <TeResalta prenda={prenda} cuerpo={cuerpo} />
            <CompraShowroom key={prenda.id} prenda={prenda} cuerpo={cuerpo} enlace={enlace} />
          </aside>
        )}
      </div>
      <nav className="sr-tira" aria-label="Prendas de esta categoría" ref={tira}>
        {lista.map((p) => {
          const activa = p.id === prenda.id;
          const foto = fotoDe(p);
          return (
            <button key={p.id} type="button" className={`sr-tira__mini${activa ? " sr-tira__mini--activa" : ""}`}
              aria-current={activa} aria-label={nombreDe(p)} onClick={() => elegirPrenda(p)}>
              {foto ? <img src={foto} alt="" loading="lazy" /> : <span />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

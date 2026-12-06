import { useEffect, useRef, useState } from "react";
import { nombreDe } from "../../utils.jsx";
import { tieneFotoForma } from "../../probador.js";
import { fotoDe } from "../lib/prenda.js";
import { waLink } from "../lib/contacto.js";
import { mensajePedirFoto, mensajePedirFotoMovil, nombreCuerpo } from "./logica.js";
import { formaPorId } from "../../probador.js";
import { SiluetaCuerpo } from "../inicio/siluetas/Siluetas.jsx";
import { useFotoCuerpo } from "./hooks.js";
import { IconoAnterior, IconoSiguiente } from "./IconosShowroom.jsx";
import { useTransparencia } from "./transparencia.js";

const UMBRAL_DESLIZAR = 40; // px horizontales para contar como deslizar
const FUNDIDO_MS = 250;
const sinAnimaciones = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Escenario con la prenda puesta en el cuerpo elegido (fotosForma). Fundido de 250 ms entre fotos.
// Sin foto para ese cuerpo: foto normal de la prenda + aviso y "Pídenos una foto" (WhatsApp).
// `vista`: foto del producto elegida en "Vistas del producto" (manda sobre la del cuerpo).
// soloCuerpo (celular): en el escenario solo va la prenda puesta en el cuerpo; la foto de producto
// nunca se pinta detrás de la modelo (ya está en la tarjeta), ni como vista ni como respaldo.
// onTocarFigura (celular): tocar la modelo oculta/muestra tarjeta y riel (deslizar no cuenta como toque).
export default function Escenario({ prenda, cuerpo, vista = null, total = 1, onPaso, enlace = "", onDeslizar, soloCuerpo = false, onTocarFigura }) {
  const marcada = tieneFotoForma(prenda, cuerpo);
  const foto = useFotoCuerpo(prenda.id, cuerpo, marcada);
  const nombre = nombreDe(prenda);

  const conVista = soloCuerpo ? null : vista;
  let actual = null; // { src, tipo: "cuerpo" | "producto" }
  if (conVista) actual = { src: conVista, tipo: "producto" };
  else if (foto.estado === "lista") actual = { src: foto.src, tipo: "cuerpo" };
  else if (!soloCuerpo && foto.estado === "sin" && fotoDe(prenda)) actual = { src: fotoDe(prenda), tipo: "producto" };
  const cargando = !conVista && foto.estado === "cargando";
  const sinFotoCuerpo = !conVista && cuerpo && foto.estado === "sin";

  // Capas para el fundido: la nueva entra y la anterior sale a la vez (250 ms). La anterior se quita con
  // un temporizador, no con animationend: con "reducir animaciones" ese evento no llega y la foto vieja
  // quedaba pegada detrás de la modelo. Nunca hay más de 2 capas, y la de abajo solo durante el fundido.
  const [capas, setCapas] = useState(() => (actual ? [{ n: 0, ...actual }] : []));
  const [contador, setContador] = useState(1);
  if (actual && capas.at(-1)?.src !== actual.src) {
    setCapas(sinAnimaciones() ? [{ n: contador, ...actual }] : [...capas.slice(-1), { n: contador, ...actual }]);
    setContador(contador + 1);
  } else if (!actual && capas.length > 0) {
    setCapas([]);
  }
  const ultima = capas.at(-1)?.n;
  useEffect(() => {
    if (capas.length < 2) return undefined;
    const t = setTimeout(() => setCapas((lista) => lista.slice(-1)), FUNDIDO_MS + 30);
    return () => clearTimeout(t);
  }, [capas.length, ultima]);

  // Deslizar con el dedo (celular). Solo cuenta si el gesto es más horizontal que vertical.
  const inicio = useRef(null);
  const alTocar = (e) => { const t = e.touches[0]; inicio.current = { x: t.clientX, y: t.clientY }; };
  const alSoltar = (e) => {
    if (!inicio.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - inicio.current.x;
    const dy = t.clientY - inicio.current.y;
    inicio.current = null;
    if (Math.abs(dx) < UMBRAL_DESLIZAR || Math.abs(dx) < Math.abs(dy)) return;
    onDeslizar?.();
    onPaso(dx < 0 ? 1 : -1);
  };

  const alt = (c) => (c.tipo === "cuerpo" ? `${nombre} puesta en un cuerpo tipo ${nombreCuerpo(cuerpo)}` : nombre);

  return (
    <div className="sr-escenario" onTouchStart={total > 1 ? alTocar : undefined} onTouchEnd={total > 1 ? alSoltar : undefined}>
      <div className="sr-escenario__piso" aria-hidden="true" />
      <div className="sr-escenario__marco" onClick={onTocarFigura}>
        {cargando && <div className="sr-escenario__cargando" aria-hidden="true" />}
        {capas.map((c, i) => (
          <div key={c.n} aria-hidden={i < capas.length - 1 || undefined}
            className={`sr-escenario__capa sr-escenario__capa--${c.tipo}${i < capas.length - 1 ? " sr-escenario__capa--sale" : capas.length > 1 ? " sr-escenario__capa--entra" : ""}`}>
            <Figura src={c.src} alt={i === capas.length - 1 ? alt(c) : ""} />
          </div>
        ))}
        {!cargando && capas.length === 0 && !soloCuerpo && <div className="sr-escenario__vacio">Sin foto todavía</div>}
        {soloCuerpo && sinFotoCuerpo && (
          <div className="sr-escenario__capa sr-escenario__capa--silueta" aria-hidden="true">
            <span className="sr-figura sr-figura--silueta"><SiluetaCuerpo cuerpo={formaPorId(cuerpo)?.idSpec} alto={400} color="#E8C3BE" /></span>
          </div>
        )}
      </div>

      {total > 1 && (
        <>
          <button type="button" className="sr-flecha sr-flecha--izq" aria-label="Prenda anterior" onClick={() => onPaso(-1)}><IconoAnterior /></button>
          <button type="button" className="sr-flecha sr-flecha--der" aria-label="Prenda siguiente" onClick={() => onPaso(1)}><IconoSiguiente /></button>
        </>
      )}

      <div className="sr-escenario__pie" aria-live="polite">
        {soloCuerpo && sinFotoCuerpo ? (
          <div className="sr-sinfoto" role="status">
            <p className="sr-sinfoto__texto">Aún no tenemos esta prenda en cuerpo {nombreCuerpo(cuerpo)}</p>
            <a className="sr-sinfoto__boton" href={waLink(mensajePedirFotoMovil({ prenda, cuerpo }))} target="_blank" rel="noopener noreferrer">Pídenos una foto</a>
          </div>
        ) : sinFotoCuerpo ? (
          <p className="sr-escenario__aviso">
            Aún no tenemos esta prenda en tu tipo de cuerpo.{" "}
            <a href={waLink(mensajePedirFoto({ prenda, cuerpo, enlace }))} target="_blank" rel="noopener noreferrer">Pídenos una foto</a>
          </p>
        ) : soloCuerpo && !cuerpo ? (
          <p className="sr-escenario__aviso">Elige tu tipo de cuerpo para verla puesta.</p>
        ) : capas.at(-1)?.tipo === "cuerpo" && !cargando ? (
          <p className="sr-escenario__rotulo">Imagen de referencia generada con IA para mostrar la horma aproximada.</p>
        ) : null}
      </div>
    </div>
  );
}

// Prenda como figura recortada sobre el escenario, con sombra elíptica en el piso.
// Si la foto no trae transparencia, se le funden los 4 bordes con una máscara (clase --opaca).
function Figura({ src, alt }) {
  const transparente = useTransparencia(src);
  const clase = transparente === false ? " sr-figura--opaca" : "";
  return (
    <span className={`sr-figura${clase}`}>
      <img src={src} alt={alt} decoding="async" draggable="false" />
    </span>
  );
}

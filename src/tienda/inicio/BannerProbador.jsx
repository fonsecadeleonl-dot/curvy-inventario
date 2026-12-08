import { useCallback, useEffect, useState } from "react";
import { guardarForma, leerFormaGuardada, formaPorId, normalizarForma } from "../../probador.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { marcarFundido } from "../lib/fundido.js";
import { useEsMovil } from "../showroom/hooks.js";
import { CUERPOS, prendaBaseDeCuerpo } from "./logicaInicio.js";
import { cargarFotoCuerpo } from "../showroom/fotosCuerpo.js";
import { useMedia, MEDIA_ESCRITORIO } from "../lib/useMedia.js";
import { Maniqui, SiluetaCuerpo } from "./siluetas/Siluetas.jsx";
import HojaCuerpo from "./HojaCuerpo.jsx";

// Tarjeta "Probador Virtual" (spec home.orden_de_secciones[2]): maniquí con medidas, texto, botón y
// miniaturas de cuerpo (celular 5 con scroll horizontal, escritorio 5). Botón y miniaturas van a #/showroom(?c={cuerpo}).
// Celular (pedido de Lau, 6-dic-2026): tocar un cuerpo lo guarda (curvy_cuerpo) y abre el probador con fundido;
// "Probar ahora" usa el cuerpo guardado o abre la hoja "¿Cómo es tu cuerpo?". Escritorio: igual que antes.
// Escritorio (1024px+, inicio.css): texto a la izquierda (40%) y 5 tarjetas grandes a la derecha (60%) con la foto
// de la modelo en ese cuerpo (FotoCuerpo); sin foto, la silueta a 140px. Sin maniquí.
function FotoCuerpo({ prenda, cuerpo }) {
  const forma = normalizarForma(cuerpo);
  const [foto, setFoto] = useState(null);
  useEffect(() => {
    if (!prenda || !forma) return undefined;
    let vigente = true;
    cargarFotoCuerpo(prenda.id, forma).then((src) => { if (vigente) setFoto(src); });
    return () => { vigente = false; };
  }, [prenda, forma]);
  return foto
    ? <img className="banner-prob__foto" src={foto} alt="" />
    : <span className="banner-prob__silueta"><SiluetaCuerpo cuerpo={cuerpo} alto={140} /></span>;
}

export default function BannerProbador({ navegar, prendas = [] }) {
  const movil = useEsMovil();
  const escritorio = useMedia(MEDIA_ESCRITORIO);
  const [hoja, setHoja] = useState(false);
  const ir = (e, hash) => { e.preventDefault(); navegar(hash); };
  const hashShowroom = construirHash(RUTAS.showroom);
  const hashCuerpo = (id) => construirHash(RUTAS.showroom, {}, { c: id });

  const entrarConCuerpo = (id) => {
    const forma = normalizarForma(id);
    if (!forma) return;
    guardarForma(forma);
    marcarFundido();
    navegar(hashCuerpo(formaPorId(forma).idSpec));
  };
  const alProbar = (e) => {
    if (!movil) return ir(e, hashShowroom);
    e.preventDefault();
    const guardado = leerFormaGuardada();
    if (guardado) entrarConCuerpo(guardado);
    else setHoja(true);
  };
  const cerrarHoja = useCallback(() => setHoja(false), []);
  const alQuiz = () => { setHoja(false); marcarFundido(); navegar(construirHash(RUTAS.showroom, {}, { quiz: "1" })); };

  return (
    <section className="banner-prob" aria-labelledby="banner-prob-titulo">
      <div className="banner-prob__maniqui"><Maniqui alto={150} /></div>
      <div className="banner-prob__texto">
        <span className="banner-prob__pastilla">Prueba antes de comprar</span>
        <h2 id="banner-prob-titulo" className="banner-prob__titulo">Probador Virtual</h2>
        <p className="banner-prob__manuscrita">¡Míralo en tu cuerpo!</p>
        <p className="banner-prob__desc">Elige tu tipo de cuerpo y descubre cómo se ve cada prenda en ti.</p>
        <a href={hashShowroom} className="banner-prob__boton" onClick={alProbar} aria-haspopup={movil ? "dialog" : undefined}>
          Probar ahora <span aria-hidden="true">→</span>
        </a>
      </div>
      <ul className="banner-prob__cuerpos" aria-label="Tipos de cuerpo">
        {CUERPOS.map(({ id, nombre }, idx) => {
          const hash = hashCuerpo(id);
          return (
            <li key={id} className={idx >= 4 ? "banner-prob__cuerpo--escritorio" : undefined}>
              <a href={hash} className="banner-prob__cuerpo" aria-label={`Probar en cuerpo ${nombre}`}
                onClick={(e) => { if (!movil) return ir(e, hash); e.preventDefault(); entrarConCuerpo(id); }}>
                {escritorio && <FotoCuerpo prenda={prendaBaseDeCuerpo(prendas, id)} cuerpo={id} />}
                <span className="banner-prob__mini"><SiluetaCuerpo cuerpo={id} alto={70} /></span>
                {/* Celular: ilustración de Magnific/Freepik con la paleta Curvy (public/cuerpos/banner) */}
                <img className="banner-prob__ilustracion" src={`/cuerpos/banner/${id}.svg`} alt="" height={80} loading="lazy" decoding="async" />
                <span className="banner-prob__nombre">{nombre}</span>
              </a>
            </li>
          );
        })}
      </ul>
      {hoja && <HojaCuerpo onElegir={(id) => { setHoja(false); entrarConCuerpo(id); }} onQuiz={alQuiz} onCerrar={cerrarHoja} />}
    </section>
  );
}

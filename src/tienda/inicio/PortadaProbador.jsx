import { useEffect, useMemo, useState } from "react";
import { guardarForma, leerFormaGuardada, formaPorId, normalizarForma } from "../../probador.js";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { marcarFundido } from "../lib/fundido.js";
import { cargarFotoCuerpo } from "../showroom/fotosCuerpo.js";
import { useTransparencia } from "../showroom/transparencia.js";
import { IconoPercha } from "../iconos.jsx";
import { SiluetaCuerpo } from "./siluetas/Siluetas.jsx";
import { CUERPOS, prendaBaseDeCuerpo, prendaPortadaRespaldo } from "./logicaInicio.js";

// Portada de la home en escritorio (min-width 1024px, pedido de Lau 8-dic-2026): reemplaza el slider y el banner
// "Probador Virtual". Fondo: public/showroom/escenario-escritorio.webp (sin archivo, degradado con arcos CSS).
// Columna 1 (30%): título, manuscrita, texto y botón. Columna 2 (24%): modelo sin fondo apoyada abajo
// (config/portada.fotoEscritorio del admin; sin ella, la foto en cuerpo manzana del Top Lencero Cacao).
// Columna 3 (46%): panel de vidrio con los 5 cuerpos (100x190 mín. a 1440px) y debajo una fila con los 2 pasos y el botón; tocar uno lo elige y guarda curvy_cuerpo,
// "Probar ahora" abre el probador con ese cuerpo.

// Foto de la prenda en un cuerpo (fotosForma); null mientras carga o si no hay.
function useFotoCuerpo(prenda, forma) {
  const clave = prenda && forma ? `${prenda.id}_${forma}` : null;
  const [foto, setFoto] = useState({ clave: null, src: null });
  useEffect(() => {
    if (!clave) return undefined;
    let vigente = true;
    cargarFotoCuerpo(prenda.id, forma).then((src) => { if (vigente) setFoto({ clave, src }); });
    return () => { vigente = false; };
  }, [clave, prenda, forma]);
  return foto.clave === clave ? foto.src : null;
}

function FotoTarjeta({ prenda, cuerpo }) {
  const foto = useFotoCuerpo(prenda, normalizarForma(cuerpo));
  return foto
    ? <img className="portada__tarjeta-foto" src={foto} alt="" />
    : <span className="portada__tarjeta-silueta"><SiluetaCuerpo cuerpo={cuerpo} alto={120} /></span>;
}

function FotoModelo({ fotoAdmin, prendaRespaldo }) {
  const respaldo = useFotoCuerpo(fotoAdmin ? null : prendaRespaldo, "manzana");
  const src = fotoAdmin || respaldo;
  const transparente = useTransparencia(src);
  if (!src) return null;
  return <img className={`portada__modelo${transparente === false ? " portada__modelo--opaca" : ""}`} src={src} alt="" />;
}

const Corazon = () => (
  <svg className="portada__corazon" width="32" height="29" viewBox="0 0 38 34" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M19 31C8 23.5 2.5 17 2.5 10.6 2.5 6 6 2.5 10.4 2.5c3.6 0 6.6 2.4 8.6 5.6 2-3.2 5-5.6 8.6-5.6 4.4 0 7.9 3.5 7.9 8.1C35.5 17 30 23.5 19 31z" />
  </svg>
);

const IconoCinta = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect x="2.5" y="8" width="19" height="8" rx="2" />
    <path d="M6 8v3M9.5 8v2M13 8v3M16.5 8v2" />
  </svg>
);

const IconoOjo = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const Check = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export default function PortadaProbador({ navegar, prendas = [], fotoEscritorio = "" }) {
  const [elegido, setElegido] = useState(() => leerFormaGuardada());
  const prendaRespaldo = useMemo(() => prendaPortadaRespaldo(prendas), [prendas]);
  const hashProbador = elegido
    ? construirHash(RUTAS.showroom, {}, { c: formaPorId(elegido).idSpec })
    : construirHash(RUTAS.showroom);

  const elegir = (id) => {
    const forma = normalizarForma(id);
    if (!forma) return;
    guardarForma(forma);
    setElegido(forma);
  };
  const probar = (e) => {
    e.preventDefault();
    if (elegido) marcarFundido();
    navegar(hashProbador);
  };

  return (
    <section className="portada" aria-labelledby="portada-titulo">
      <div className="portada__contenido">
        <div className="portada__texto">
          <h1 id="portada-titulo" className="portada__titulo">Probador<br />Virtual</h1>
          <p className="portada__manuscrita">¡Míralo en tu cuerpo! <Corazon /></p>
          <p className="portada__desc">Descubre cómo te queda cada prenda según tu tipo de cuerpo.</p>
          <a href={hashProbador} className="portada__boton" onClick={probar}>
            <IconoPercha size={24} /> Probar ahora <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="portada__figura">
          <FotoModelo fotoAdmin={fotoEscritorio} prendaRespaldo={prendaRespaldo} />
        </div>

        <div className="portada__panel">
          <span className="portada__pastilla">Selecciona tu tipo de cuerpo</span>
          <ul className="portada__cuerpos" aria-label="Tipos de cuerpo">
            {CUERPOS.map(({ id, nombre }) => {
              const activo = normalizarForma(id) === elegido;
              return (
                <li key={id}>
                  <button type="button" className={`portada__tarjeta${activo ? " portada__tarjeta--activa" : ""}`}
                    aria-pressed={activo} onClick={() => elegir(id)}>
                    {activo && <span className="portada__check"><Check /></span>}
                    <FotoTarjeta prenda={prendaBaseDeCuerpo(prendas, id)} cuerpo={id} />
                    <span className="portada__tarjeta-nombre">{nombre}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="portada__fila">
          <ol className="portada__pasos">
            <li className="portada__paso">
              <span className="portada__paso-icono"><IconoCinta /></span>
              <span>
                <strong>Ingresa tus medidas</strong> (opcional){" "}
                <a href={construirHash(RUTAS.guiaTallas)} onClick={(e) => { e.preventDefault(); navegar(construirHash(RUTAS.guiaTallas)); }}>
                  Guía de tallas
                </a>
              </span>
            </li>
            <li className="portada__paso">
              <span className="portada__paso-icono"><IconoOjo /></span>
              <strong>Visualiza cómo te queda la prenda</strong>
            </li>
          </ol>
          <a href={hashProbador} className="portada__boton portada__boton--panel" onClick={probar}>
            Probar ahora <span aria-hidden="true">→</span>
          </a>
          </div>
        </div>
      </div>
    </section>
  );
}

import { RUTAS, construirHash } from "../lib/rutas.js";
import { CUERPOS } from "./logicaInicio.js";
import { Maniqui, SiluetaCuerpo } from "./siluetas/Siluetas.jsx";

// Tarjeta "Probador Virtual" (spec home.orden_de_secciones[2]): maniquí con medidas, texto, botón y
// miniaturas de cuerpo (celular 4, escritorio 5). Botón y miniaturas van a #/showroom(?c={cuerpo}).
export default function BannerProbador({ navegar }) {
  const ir = (e, hash) => { e.preventDefault(); navegar(hash); };
  const hashShowroom = construirHash(RUTAS.showroom);

  return (
    <section className="banner-prob" aria-labelledby="banner-prob-titulo">
      <div className="banner-prob__maniqui"><Maniqui alto={150} /></div>
      <div className="banner-prob__texto">
        <h2 id="banner-prob-titulo" className="banner-prob__titulo">Probador Virtual</h2>
        <p className="banner-prob__manuscrita">¡Míralo en tu cuerpo!</p>
        <p className="banner-prob__desc">Elige tu tipo de cuerpo y descubre cómo se ve cada prenda en ti.</p>
        <a href={hashShowroom} className="banner-prob__boton" onClick={(e) => ir(e, hashShowroom)}>
          Probar ahora <span aria-hidden="true">→</span>
        </a>
      </div>
      <ul className="banner-prob__cuerpos" aria-label="Tipos de cuerpo">
        {CUERPOS.map(({ id, nombre }, idx) => {
          const hash = construirHash(RUTAS.showroom, {}, { c: id });
          return (
            <li key={id} className={idx >= 4 ? "banner-prob__cuerpo--escritorio" : undefined}>
              <a href={hash} className="banner-prob__cuerpo" onClick={(e) => ir(e, hash)} aria-label={`Probar en cuerpo ${nombre}`}>
                <span className="banner-prob__mini"><SiluetaCuerpo cuerpo={id} alto={70} /></span>
                {/* Celular: ilustración de Magnific/Freepik con la paleta Curvy (public/cuerpos/banner) */}
                <img className="banner-prob__ilustracion" src={`/cuerpos/banner/${id}.svg`} alt="" height={80} loading="lazy" decoding="async" />
                <span className="banner-prob__nombre">{nombre}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

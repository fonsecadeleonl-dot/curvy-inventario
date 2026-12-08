import { useMemo } from "react";
import { ofertaVigente } from "../../utils.jsx";
import { SeccionGridEditorial, SeccionComoComprar, SeccionCTA, SeccionInstagram, Footer } from "../../components/CatalogoPublico.jsx";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { categoriasCirculos, fotoModeloDeCategoria, elegirFavoritas, elegirNovedades, slidesDelSlider } from "../inicio/logicaInicio.js";
import { fotoDe } from "../lib/prenda.js";
import SliderPrincipal from "../inicio/SliderPrincipal.jsx";
import CategoriasCirculos from "../inicio/CategoriasCirculos.jsx";
import BannerProbador from "../inicio/BannerProbador.jsx";
import SeccionFavoritas from "../inicio/SeccionFavoritas.jsx";
import SeccionNovedades from "../inicio/SeccionNovedades.jsx";
import TarjetaProducto from "../inicio/TarjetaProducto.jsx";
import SliderFrases from "../inicio/SliderFrases.jsx";
import PortadaProbador from "../inicio/PortadaProbador.jsx";
import { useMedia, MEDIA_ESCRITORIO } from "../lib/useMedia.js";
import "../inicio/inicio.css";

// #/ — Home nueva, tarea 0.4 (docs/showroom-spec.json → home.orden_de_secciones 1-5):
// slider · círculos de categoría · Probador Virtual · Nuestras favoritas · Lo más nuevo.
// Debajo siguen las secciones de la home anterior que aún no tienen reemplazo (CatalogoPublico.jsx).
export default function PaginaInicio({ prendas, navegar, contenido }) {
  const escritorio = useMedia(MEDIA_ESCRITORIO);
  const slides = useMemo(() => slidesDelSlider(contenido.heroSlides, prendas), [contenido.heroSlides, prendas]);
  const categorias = useMemo(() => categoriasCirculos(contenido.categoriasFS, prendas)
    .map((c) => ({ ...c, fotoModelo: fotoModeloDeCategoria(prendas, c.cat) })), [contenido.categoriasFS, prendas]);
  const novedades = useMemo(() => elegirNovedades(prendas, 6), [prendas]);
  const favoritas = useMemo(() => elegirFavoritas(prendas, 5, novedades.map((p) => p.id)), [prendas, novedades]);

  // Home anterior: las prendas de mayor descuento (4; la 5.ª solo se ve en escritorio desde 1440px, ver inicio.css).
  const conFoto = useMemo(() => prendas.filter(fotoDe), [prendas]);
  const enOfertas = useMemo(() => conFoto.filter(ofertaVigente)
    .sort((a, b) => Number(a.precioOferta) / Number(a.precioVenta) - Number(b.precioOferta) / Number(b.precioVenta))
    .slice(0, 5), [conFoto]);

  const irACatalogo = (cat) => navegar(construirHash(RUTAS.catalogo, {}, cat ? { cat } : {}));
  const irAProducto = (p) => navegar(construirHash(RUTAS.producto, { id: p.id }));

  return (
    <div className="home">
      {/* Escritorio (1024px+, 8-dic-2026): la portada del Probador reemplaza el slider y el banner Probador Virtual. */}
      {escritorio
        ? <PortadaProbador navegar={navegar} prendas={prendas} fotoEscritorio={contenido.portada?.fotoEscritorio} />
        : <SliderPrincipal slides={slides} navegar={navegar} />}
      <CategoriasCirculos items={categorias} navegar={navegar} />
      {!escritorio && <BannerProbador navegar={navegar} prendas={prendas} />}
      <SeccionFavoritas prendas={favoritas} navegar={navegar} />
      <SeccionNovedades prendas={novedades} navegar={navegar} />

      <SeccionGridEditorial titulo="Ofertas de la Semana" prendas={enOfertas} banner={contenido.configOfertas} bg="var(--c-silk-claro)"
        onCardClick={irAProducto} onVerTodas={() => irACatalogo("ofertas")} verTodasTexto="Ver todas las ofertas →"
        renderTarjetaEscritorio={(p) => <TarjetaProducto prenda={p} navegar={navegar} />} />
      <SeccionComoComprar />
      {/* Celular y tablet: franja fucsia de siempre; escritorio (1024px+): banda de frases (inicio.css). */}
      <div className="home-cta-movil"><SeccionCTA onVerCatalogo={() => irACatalogo()} /></div>
      <SliderFrases onVerCatalogo={() => irACatalogo()} />
      <SeccionInstagram fotos={conFoto.slice(0, 6)} />
      <Footer />
    </div>
  );
}

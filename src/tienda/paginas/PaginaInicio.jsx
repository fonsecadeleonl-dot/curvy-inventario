import { useMemo } from "react";
import { ofertaVigente } from "../../utils.jsx";
import { SeccionGridEditorial, SeccionComoComprar, SeccionCTA, SeccionInstagram, Footer } from "../../components/CatalogoPublico.jsx";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { categoriasCirculos, elegirFavoritas, elegirNovedades, slidesDelSlider } from "../inicio/logicaInicio.js";
import { fotoDe } from "../lib/prenda.js";
import SliderPrincipal from "../inicio/SliderPrincipal.jsx";
import CategoriasCirculos from "../inicio/CategoriasCirculos.jsx";
import BannerProbador from "../inicio/BannerProbador.jsx";
import SeccionFavoritas from "../inicio/SeccionFavoritas.jsx";
import SeccionNovedades from "../inicio/SeccionNovedades.jsx";
import "../inicio/inicio.css";

// #/ — Home nueva, tarea 0.4 (docs/showroom-spec.json → home.orden_de_secciones 1-5):
// slider · círculos de categoría · Probador Virtual · Nuestras favoritas · Lo más nuevo.
// Debajo siguen las secciones de la home anterior que aún no tienen reemplazo (CatalogoPublico.jsx).
export default function PaginaInicio({ prendas, navegar, contenido }) {
  const slides = useMemo(() => slidesDelSlider(contenido.heroSlides, prendas), [contenido.heroSlides, prendas]);
  const categorias = useMemo(() => categoriasCirculos(contenido.categoriasFS, prendas), [contenido.categoriasFS, prendas]);
  const novedades = useMemo(() => elegirNovedades(prendas, 6), [prendas]);
  const favoritas = useMemo(() => elegirFavoritas(prendas, 4, novedades.map((p) => p.id)), [prendas, novedades]);

  // Home anterior: solo las 4 prendas de mayor descuento.
  const conFoto = useMemo(() => prendas.filter(fotoDe), [prendas]);
  const enOfertas = useMemo(() => conFoto.filter(ofertaVigente)
    .sort((a, b) => Number(a.precioOferta) / Number(a.precioVenta) - Number(b.precioOferta) / Number(b.precioVenta))
    .slice(0, 4), [conFoto]);

  const irACatalogo = (cat) => navegar(construirHash(RUTAS.catalogo, {}, cat ? { cat } : {}));
  const irAProducto = (p) => navegar(construirHash(RUTAS.producto, { id: p.id }));

  return (
    <div className="home">
      <SliderPrincipal slides={slides} navegar={navegar} />
      <CategoriasCirculos items={categorias} navegar={navegar} />
      <BannerProbador navegar={navegar} />
      <SeccionFavoritas prendas={favoritas} navegar={navegar} />
      <SeccionNovedades prendas={novedades} navegar={navegar} />

      <SeccionGridEditorial titulo="Ofertas de la Semana" prendas={enOfertas} banner={contenido.configOfertas} bg="var(--c-silk-claro)"
        onCardClick={irAProducto} onVerTodas={() => irACatalogo("ofertas")} verTodasTexto="Ver todas las ofertas →" />
      <SeccionComoComprar />
      <SeccionCTA onVerCatalogo={() => irACatalogo()} />
      <SeccionInstagram fotos={conFoto.slice(0, 6)} />
      <Footer />
    </div>
  );
}

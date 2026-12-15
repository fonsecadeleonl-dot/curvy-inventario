import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { LoaderReloj, EstilosTienda, BuscadorPrendas } from "../components/CatalogoPublico.jsx";
import { CarritoProvider } from "./CarritoContext.jsx";
import { useCarrito } from "./lib/carritoContexto.js";
import { RUTAS, construirHash, migrarUrlAntigua } from "./lib/rutas.js";
import { guardarScroll, navegar, scrollDeHistorial, useRuta } from "./lib/useRuta.js";
import HeaderMovil from "./HeaderMovil.jsx";
import HeaderEscritorio from "./HeaderEscritorio.jsx";
import MenuInferior, { ALTO_MENU_INFERIOR } from "./MenuInferior.jsx";
import MenuHamburguesa from "./MenuHamburguesa.jsx";
import BotonWhatsapp from "./BotonWhatsapp.jsx";
import BarraCompraRapida from "./BarraCompraRapida.jsx";
import PaginaInicio from "./paginas/PaginaInicio.jsx";
import PaginaNovedades from "./paginas/PaginaNovedades.jsx";
import PaginaCatalogo from "./paginas/PaginaCatalogo.jsx";
import PaginaProducto from "./paginas/PaginaProducto.jsx";
import PaginaGuiaTallas from "./paginas/PaginaGuiaTallas.jsx";
import PaginaCarrito from "./paginas/PaginaCarrito.jsx";
import { categoriasCirculos } from "./inicio/logicaInicio.js";

// El probador (showroom) es la página más pesada: se descarga solo al entrar a ella.
const PaginaShowroom = lazy(() => import("./paginas/PaginaShowroom.jsx"));

const PAGINAS = {
  [RUTAS.home]: PaginaInicio,
  [RUTAS.novedades]: PaginaNovedades,
  [RUTAS.catalogo]: PaginaCatalogo,
  [RUTAS.producto]: PaginaProducto,
  [RUTAS.showroom]: PaginaShowroom,
  [RUTAS.guiaTallas]: PaginaGuiaTallas,
  [RUTAS.carrito]: PaginaCarrito,
};

// Rutas con barra fija de compra: sin botón flotante de WhatsApp.
const SIN_WHATSAPP = [RUTAS.carrito, RUTAS.producto, RUTAS.showroom];
// La ficha interina (DetalleProducto) trae su propio encabezado con "← Volver".
const SIN_HEADER = [RUTAS.producto];

// Enlaces viejos (/producto/:id, ?categoria=x) pasan a su ruta hash sin dejar entrada extra en el historial.
function migrarEnlaceViejo() {
  const { pathname, search, hash } = window.location;
  const nuevo = migrarUrlAntigua(pathname, search, hash);
  if (!nuevo) return;
  const params = new URLSearchParams(search);
  params.delete("categoria");
  const resto = params.toString();
  window.history.replaceState(window.history.state, "", `/${resto ? `?${resto}` : ""}${nuevo}`);
}

const conStock = (p) => Number(p.stock) > 0;

// Datos de la tienda, cargados una sola vez (misma lectura que hacía CatalogoPublico).
// prendasTodas incluye las de stock 0 (el carrito las necesita para marcar "Agotada"); las páginas reciben `prendas`.
function useDatosTienda() {
  const [prendasTodas, setPrendasTodas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [categoriasFS, setCategoriasFS] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]);
  const [configOfertas, setConfigOfertas] = useState(null);
  const [portada, setPortada] = useState(null);

  useEffect(() => {
    getDocs(collection(db, "categorias")).then((snap) => {
      setCategoriasFS(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)));
    });
  }, []);

  // Banner editable de "Ofertas de la Semana"; si el doc no existe o no tiene imagen, la sección no lo muestra.
  useEffect(() => {
    getDoc(doc(db, "config", "ofertas")).then((snap) => {
      if (snap.exists()) setConfigOfertas(snap.data());
    }).catch((error) => console.error("No se pudo leer config/ofertas:", error));
  }, []);

  // Portada de escritorio: foto de la modelo sin fondo (admin → Configuración → Portada). Sin doc, la portada usa su respaldo.
  useEffect(() => {
    getDoc(doc(db, "config", "portada")).then((snap) => {
      if (snap.exists()) setPortada(snap.data());
    }).catch((error) => console.error("No se pudo leer config/portada:", error));
  }, []);

  useEffect(() => {
    getDocs(collection(db, "heroSlides")).then((snap) => {
      setHeroSlides(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.activo).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)));
    });
  }, []);

  useEffect(() => {
    getDocs(collection(db, "prendas")).then((snap) => {
      setPrendasTodas(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }).catch((error) => console.error("No se pudieron leer las prendas:", error))
      .finally(() => setCargando(false));
  }, []);

  const prendas = useMemo(() => prendasTodas.filter(conStock), [prendasTodas]);
  return { prendas, prendasTodas, cargando, contenido: { categoriasFS, heroSlides, configOfertas, portada } };
}

function TiendaContenido() {
  const ruta = useRuta();
  const { prendas, prendasTodas, cargando, contenido } = useDatosTienda();
  const { prendaCompraRapida, cerrarCompraRapida } = useCarrito();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);

  // Página nueva arranca arriba; atrás/adelante vuelve al scroll guardado de esa entrada (useRuta.js);
  // con ancla (#/#como-comprar) baja a esa sección. Solo cuenta página + params: tocar un filtro
  // (cambia la query) no mueve el scroll. Mientras cargan las prendas no se mueve nada.
  const clavePagina = `${ruta.nombre}|${JSON.stringify(ruta.params)}`;
  const ancla = ruta.params.ancla;
  useEffect(() => {
    if (cargando) return undefined;
    if (!ancla) { window.scrollTo(0, scrollDeHistorial() ?? 0); return undefined; }
    const t = setTimeout(() => document.getElementById(ancla)?.scrollIntoView({ behavior: "smooth" }), 100);
    return () => clearTimeout(t);
  }, [clavePagina, ancla, cargando]);

  // El scroll se guarda en la entrada actual del historial; el navegador no lo restaura por su cuenta.
  useEffect(() => {
    const historial = window.history;
    const previo = historial.scrollRestoration;
    historial.scrollRestoration = "manual";
    let cuadro = 0;
    const alDesplazar = () => {
      if (cuadro) return;
      cuadro = requestAnimationFrame(() => { cuadro = 0; guardarScroll(); });
    };
    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      window.removeEventListener("scroll", alDesplazar);
      cancelAnimationFrame(cuadro);
      historial.scrollRestoration = previo;
    };
  }, []);

  // Cambiar de página (también con atrás) cierra la compra rápida y libera el scroll del body.
  useEffect(() => { cerrarCompraRapida(); }, [clavePagina, cerrarCompraRapida]);

  const cerrarMenu = useCallback(() => setMenuAbierto(false), []);
  const cerrarBuscador = useCallback(() => setBuscadorAbierto(false), []);
  const abrirBuscador = () => setBuscadorAbierto(true);
  const irAFavoritas = () => navegar(construirHash(RUTAS.catalogo, {}, { lista: "favoritas" }));

  const categoriasMenu = useMemo(() => categoriasCirculos(contenido.categoriasFS, prendas), [contenido.categoriasFS, prendas]);

  const Pagina = PAGINAS[ruta.nombre] || PaginaInicio;
  // Mientras cargan las prendas: header, menús y WhatsApp ya visibles; el reloj solo ocupa el área de la página.
  // El probador en celular es una capa a pantalla completa con su propia barra: sin header móvil ni menú inferior.
  const enShowroom = ruta.nombre === RUTAS.showroom;
  const conHeader = cargando || !SIN_HEADER.includes(ruta.nombre);
  const conWhatsapp = !SIN_WHATSAPP.includes(ruta.nombre) && !prendaCompraRapida;
  const sobreSlider = !cargando && ruta.nombre === RUTAS.home;

  return (
    <div className="cv-legible tienda" style={{ minHeight: "100vh", background: "var(--c-silk)", fontFamily: "var(--font-text)" }}>
      <EstilosTienda />
      {conHeader && (
        <>
          {!enShowroom && <HeaderMovil transparente={sobreSlider} onAbrirMenu={() => setMenuAbierto(true)} onBuscar={abrirBuscador}
            onInicio={() => navegar(construirHash(RUTAS.home))} />}
          <HeaderEscritorio ruta={ruta} navegar={navegar} onBuscar={abrirBuscador} onFavoritas={irAFavoritas} categorias={categoriasMenu} />
        </>
      )}

      <main className={`tienda-main${conHeader && !sobreSlider ? " tienda-main--bajo-header" : ""}`}>
        {cargando
          ? <LoaderReloj />
          : <Suspense fallback={<LoaderReloj />}>
              <Pagina prendas={prendas} prendasTodas={prendasTodas} ruta={ruta} navegar={navegar} contenido={contenido} />
            </Suspense>}
      </main>

      {!enShowroom && <MenuInferior ruta={ruta} navegar={navegar} />}
      <MenuHamburguesa abierto={menuAbierto} onCerrar={cerrarMenu} navegar={navegar} />
      {buscadorAbierto && (
        <BuscadorPrendas prendas={prendas} onCerrar={cerrarBuscador}
          onProductoClick={(p) => navegar(construirHash(RUTAS.producto, { id: p.id }))}
          onVerTodos={(q) => navegar(construirHash(RUTAS.catalogo, {}, { q }))} />
      )}
      {conWhatsapp && <BotonWhatsapp />}
      <BarraCompraRapida />

      <style>{`
        /* Celular: el header es fijo (64px) y el menú inferior tapa el final de la página. */
        @media (max-width: 768px) {
          .tienda-main--bajo-header { padding-top: 64px; }
          .tienda-main { padding-bottom: calc(${ALTO_MENU_INFERIOR + 16}px + env(safe-area-inset-bottom, 0px)); }
        }
      `}</style>
    </div>
  );
}

// Tienda pública: rutas hash + un solo carrito. App.jsx la monta para visitantes sin sesión.
export default function Tienda() {
  useState(migrarEnlaceViejo);
  return (
    <CarritoProvider>
      <TiendaContenido />
    </CarritoProvider>
  );
}

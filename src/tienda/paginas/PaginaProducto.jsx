import { DetalleProducto } from "../../components/CatalogoPublico.jsx";
import { RUTAS, construirHash } from "../lib/rutas.js";
import { volver } from "../lib/useRuta.js";
import PaginaPronto from "./PaginaPronto.jsx";

// #/p/{prendaId} — Interino: la ficha anterior (CatalogoPublico.jsx → DetalleProducto), con su propio encabezado.
export default function PaginaProducto({ prendas, ruta, navegar }) {
  const prenda = prendas.find((p) => p.id === ruta.params.id);
  if (!prenda) {
    return (
      <PaginaPronto titulo="Esta prenda ya no está disponible" texto="Mira las demás prendas del catálogo."
        accion={{ texto: "Ver catálogo", onClick: () => navegar(construirHash(RUTAS.catalogo)) }} />
    );
  }
  return (
    <DetalleProducto key={prenda.id} prenda={prenda} todasLasPrendas={prendas}
      onVolver={() => volver(construirHash(RUTAS.catalogo))}
      onCargarProducto={(p) => navegar(construirHash(RUTAS.producto, { id: p.id }))} />
  );
}

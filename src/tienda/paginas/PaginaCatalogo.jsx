import { useCallback, useMemo, useState } from "react";
import { RUTAS, construirHash } from "../lib/rutas.js";
import GrillaProductos from "../catalogo/GrillaProductos.jsx";
import FilaCategorias from "../catalogo/FilaCategorias.jsx";
import FilaTallas from "../catalogo/FilaTallas.jsx";
import FiltrarOrdenar from "../catalogo/FiltrarOrdenar.jsx";
import {
  ORDEN_POR_DEFECTO, TALLAS_FILA, actualizarQuery, chipsDeCategoria, etiquetaCategoria, filtrarPrendas,
  idCategoria, ordenarPrendas, rangoPrecio,
} from "../catalogo/filtros.js";
import { tieneImagen } from "../lib/prenda.js";
import { prendasFavoritas, useFavoritas } from "../inicio/favoritas.js";

const VISTA_CUERPO = "cuerpo";

// #/catalogo?cat=&talla=&vista=&q=&orden=&precio= — Catálogo estilo Mattelsa (spec catalogo). Todo el estado
// de filtros vive en la query del hash: el enlace se puede mandar por WhatsApp y atrás vuelve a la categoría anterior.
export default function PaginaCatalogo({ prendas, ruta, navegar }) {
  const { query } = ruta;
  const { cat, talla, q, precio, lista } = query;
  const orden = query.orden || ORDEN_POR_DEFECTO;
  const enMiCuerpo = query.vista === VISTA_CUERPO;
  const catActiva = idCategoria(cat);
  const rango = rangoPrecio(precio);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const { favoritas } = useFavoritas();
  const soloFavoritas = lista === "favoritas";

  // ?lista=favoritas: solo las del ♡ (localStorage); el resto de filtros se aplica encima.
  const base = useMemo(() => {
    const conFoto = prendas.filter(tieneImagen);
    return soloFavoritas ? prendasFavoritas(conFoto, favoritas) : conFoto;
  }, [prendas, soloFavoritas, favoritas]);
  const chips = useMemo(() => chipsDeCategoria(base, cat), [base, cat]);
  const resultado = useMemo(
    () => ordenarPrendas(filtrarPrendas(base, { cat, talla, q, precio: rango?.id }), orden, q),
    [base, cat, talla, q, rango, orden],
  );

  const hashCon = (cambios) => construirHash(RUTAS.catalogo, {}, actualizarQuery(query, cambios));
  // Categoría = nueva entrada (atrás vuelve a la anterior); el resto reemplaza.
  const elegirCategoria = (id) => navegar(hashCon({ cat: id }));
  const cambiar = (cambios) => navegar(hashCon(cambios), { reemplazar: true });
  const quitarFiltros = () => navegar(hashCon({ cat: "", talla: "", q: "", precio: "" }), { reemplazar: true });

  const contar = useCallback((idRango) => filtrarPrendas(base, { cat, talla, q, precio: idRango }).length, [base, cat, talla, q]);
  const cerrarHoja = useCallback(() => setHojaAbierta(false), []);
  const aplicarHoja = ({ precio: p, orden: o }) => {
    setHojaAbierta(false);
    cambiar({ precio: p, orden: o === ORDEN_POR_DEFECTO ? "" : o });
  };

  const activos = [
    talla && { clave: "talla", texto: `Talla: ${talla}` },
    rango && { clave: "precio", texto: `Precio: ${rango.etiqueta}` },
    q && { clave: "q", texto: `Búsqueda: ${q}` },
  ].filter(Boolean);
  const enHoja = (rango ? 1 : 0) + (orden !== ORDEN_POR_DEFECTO ? 1 : 0);
  const n = resultado.length;

  return (
    <div className="pagina-catalogo">
      <div className="catalogo-controles">
        <FilaCategorias chips={chips} activa={catActiva} onElegir={elegirCategoria} />
        <FilaTallas tallas={TALLAS_FILA} activa={talla || ""} onElegir={(t) => cambiar({ talla: t })} />
        <div className="catalogo-controles__fila">
          <div className="catalogo-vista" role="group" aria-label="Cómo ver las prendas">
            <button type="button" aria-pressed={!enMiCuerpo} className={!enMiCuerpo ? "catalogo-vista--activa" : ""} onClick={() => cambiar({ vista: "" })}>PRODUCTO</button>
            <button type="button" aria-pressed={enMiCuerpo} className={enMiCuerpo ? "catalogo-vista--activa" : ""} onClick={() => cambiar({ vista: VISTA_CUERPO })}>EN MI CUERPO</button>
          </div>
          <button type="button" className="catalogo-filtrar" onClick={() => setHojaAbierta(true)}>
            FILTRAR Y ORDENAR{enHoja > 0 ? ` (${enHoja})` : ""}
          </button>
        </div>
      </div>

      <header className="catalogo-encabezado">
        {q ? (
          <h1>Resultados para “{q}”</h1>
        ) : soloFavoritas && !catActiva ? (
          <h1 className="catalogo-encabezado__categoria">MIS FAVORITAS</h1>
        ) : (
          <h1 className="catalogo-encabezado__categoria">{etiquetaCategoria(cat)}</h1>
        )}
        <p className="catalogo-encabezado__cuenta" aria-live="polite">{n} {n === 1 ? "prenda" : "prendas"}</p>
        {activos.length > 0 && (
          <div className="catalogo-activos">
            {activos.map((a) => (
              <button key={a.clave} type="button" className="catalogo-activo" onClick={() => cambiar({ [a.clave]: "" })} aria-label={`Quitar ${a.texto}`}>
                {a.texto} <span aria-hidden="true">✕</span>
              </button>
            ))}
          </div>
        )}
        {enMiCuerpo && <p className="catalogo-nota">Pronto verás cada prenda en tu tipo de cuerpo. Por ahora, foto de producto.</p>}
      </header>

      {soloFavoritas && base.length === 0 ? (
        <div className="catalogo-vacio">
          <p>Aún no tienes favoritas</p>
          <a href={construirHash(RUTAS.catalogo)} className="btn btn--primario"
            onClick={(e) => { e.preventDefault(); navegar(construirHash(RUTAS.catalogo)); }}>Ver catálogo</a>
        </div>
      ) : n > 0 ? (
        <GrillaProductos prendas={resultado} navegar={navegar} />
      ) : (
        <div className="catalogo-vacio">
          <p>No hay prendas con estos filtros.</p>
          <button type="button" className="btn btn--primario" onClick={quitarFiltros}>Quitar filtros</button>
        </div>
      )}

      {hojaAbierta && (
        <FiltrarOrdenar precio={rango?.id || ""} orden={orden} contar={contar} onAplicar={aplicarHoja} onCerrar={cerrarHoja} />
      )}

      <style>{CSS_CATALOGO}</style>
    </div>
  );
}

const CSS_CATALOGO = `
  .pagina-catalogo { font-family: var(--font-text); color: var(--c-wood); }

  /* Controles fijos bajo el header (64px celular, 72px escritorio). */
  .catalogo-controles { position: sticky; top: 64px; z-index: 500; background: var(--c-silk); padding: 6px 0; box-shadow: 0 6px 12px -10px rgba(48,22,15,.25); }
  @media (min-width: 769px) { .catalogo-controles { top: 72px; } }
  @media (min-width: 1024px) { .catalogo-controles { top: 88px; } }
  .fila-chips { display: flex; gap: 8px; overflow-x: auto; padding: 4px 12px; scrollbar-width: none; }
  .fila-chips::-webkit-scrollbar { display: none; }
  @media (min-width: 769px) { .fila-chips { justify-content: center; flex-wrap: wrap; } }
  .chip-catalogo { flex: 0 0 auto; min-height: 44px; min-width: 44px; padding: 0 16px; border: 1px solid var(--c-blush); border-radius: var(--r-pastilla);
    background: var(--c-silk-claro); color: var(--c-wood); font-family: var(--font-text); font-size: 13px; font-weight: 700; letter-spacing: .08em; cursor: pointer;
    transition: background var(--t-curvy), color var(--t-curvy); }
  .chip-catalogo--talla { padding: 0 12px; font-size: 14px; letter-spacing: 0; }
  .chip-catalogo--activo { background: var(--c-deep); border-color: var(--c-deep); color: var(--c-silk); }

  .catalogo-controles__fila { display: flex; gap: 8px; padding: 4px 12px; align-items: stretch; justify-content: center; }
  .catalogo-vista { display: flex; flex: 1 1 auto; max-width: 340px; border: 1px solid var(--c-deep); border-radius: var(--r-pastilla); overflow: hidden; }
  .catalogo-vista button { flex: 1; min-height: 44px; border: none; background: var(--c-silk-claro); color: var(--c-deep); font-family: var(--font-text);
    font-size: 12px; font-weight: 700; letter-spacing: .06em; cursor: pointer; padding: 0 8px; }
  .catalogo-vista .catalogo-vista--activa { background: var(--c-deep); color: var(--c-silk); }
  .catalogo-filtrar { flex: 0 1 auto; min-height: 44px; padding: 0 14px; border: 1px solid var(--c-wood); border-radius: var(--r-pastilla); background: var(--c-silk-claro);
    color: var(--c-wood); font-family: var(--font-text); font-size: 12px; font-weight: 700; letter-spacing: .06em; cursor: pointer; white-space: nowrap; }

  .catalogo-encabezado { padding: 16px 16px 12px; text-align: center; }
  .catalogo-encabezado h1 { margin: 0; font-family: var(--font-display); font-weight: 500; font-size: 26px; line-height: 1.15; color: var(--c-wood); overflow-wrap: anywhere; }
  .catalogo-encabezado .catalogo-encabezado__categoria { font-family: var(--font-text); font-size: 20px; font-weight: 700; letter-spacing: .14em; }
  .catalogo-encabezado__cuenta { margin: 4px 0 0; font-size: 14px; color: var(--c-wood-suave); }
  .catalogo-activos { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
  .catalogo-activo { min-height: 44px; padding: 0 16px; border: 1px solid var(--c-deep); border-radius: var(--r-pastilla); background: var(--c-silk-claro);
    color: var(--c-deep); font-family: var(--font-text); font-size: 14px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }
  .catalogo-nota { margin: 12px auto 0; max-width: 520px; font-size: 14px; color: var(--c-wood-suave); }

  .catalogo-vacio { padding: 48px 24px; display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
  .catalogo-vacio p { margin: 0; font-size: 16px; color: var(--c-wood-suave); }
`;

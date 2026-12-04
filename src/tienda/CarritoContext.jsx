import { useCallback, useEffect, useMemo, useState } from "react";
import { CarritoContexto } from "./lib/carritoContexto.js";
import * as C from "./lib/carrito.js";

// Un solo carrito para toda la tienda, guardado en localStorage "curvy_carrito".
// Leer con useCarrito() (src/tienda/lib/carritoContexto.js).
export function CarritoProvider({ children }) {
  const [carrito, setCarrito] = useState(() => C.cargarCarrito());
  const [prendaCompraRapida, setPrendaCompraRapida] = useState(null);

  useEffect(() => { C.guardarCarrito(carrito); }, [carrito]);

  const agregar = useCallback((item) => setCarrito((c) => C.agregar(c, item)), []);
  const quitar = useCallback((id, talla) => setCarrito((c) => C.quitar(c, id, talla)), []);
  const cambiarCantidad = useCallback((id, talla, cantidad) => setCarrito((c) => C.cambiarCantidad(c, id, talla, cantidad)), []);
  const abrirCompraRapida = useCallback((prenda) => setPrendaCompraRapida(prenda || null), []);
  const cerrarCompraRapida = useCallback(() => setPrendaCompraRapida(null), []);

  const valor = useMemo(() => ({
    carrito,
    agregar,
    quitar,
    cambiarCantidad,
    cantidadTotal: C.cantidadTotal(carrito),
    total: C.total(carrito),
    prendaCompraRapida,
    abrirCompraRapida,
    cerrarCompraRapida,
  }), [carrito, agregar, quitar, cambiarCantidad, prendaCompraRapida, abrirCompraRapida, cerrarCompraRapida]);

  return <CarritoContexto.Provider value={valor}>{children}</CarritoContexto.Provider>;
}

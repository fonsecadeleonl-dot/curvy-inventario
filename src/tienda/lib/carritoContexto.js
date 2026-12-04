import { createContext, useContext } from "react";

// Contexto separado del Provider (CarritoContext.jsx) para que Vite Fast Refresh funcione.
export const CarritoContexto = createContext(null);

// { carrito, agregar, quitar, cambiarCantidad, cantidadTotal, total,
//   prendaCompraRapida, abrirCompraRapida, cerrarCompraRapida }
export function useCarrito() {
  const valor = useContext(CarritoContexto);
  if (!valor) throw new Error("useCarrito debe usarse dentro de <CarritoProvider>");
  return valor;
}

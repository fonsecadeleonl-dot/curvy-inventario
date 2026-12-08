import { useEffect, useState } from "react";

// true mientras la media query coincide (se actualiza al cambiar el ancho de la ventana).
export function useMedia(consulta) {
  const [coincide, setCoincide] = useState(() => typeof window !== "undefined" && window.matchMedia(consulta).matches);
  useEffect(() => {
    const mq = window.matchMedia(consulta);
    const onChange = (e) => setCoincide(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [consulta]);
  return coincide;
}

export const MEDIA_ESCRITORIO = "(min-width: 1024px)";

import { useEffect, useState } from "react";

// ¿La imagen trae transparencia en el borde? Se mira el contorno de una copia pequeña (32 × 32):
// si algún píxel del borde no es opaco, la foto viene recortada (WebP/PNG con fondo transparente).
// `datos` = Uint8ClampedArray RGBA (ImageData.data).
export function bordeTransparente(datos, ancho, alto, umbral = 250) {
  if (!datos || ancho < 1 || alto < 1) return false;
  const alfa = (x, y) => datos[(y * ancho + x) * 4 + 3];
  for (let x = 0; x < ancho; x++) {
    if (alfa(x, 0) < umbral || alfa(x, alto - 1) < umbral) return true;
  }
  for (let y = 0; y < alto; y++) {
    if (alfa(0, y) < umbral || alfa(ancho - 1, y) < umbral) return true;
  }
  return false;
}

const LADO = 32;
const cache = new Map(); // src → true | false

function medir(src) {
  return new Promise((resolver) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const lienzo = document.createElement("canvas");
        lienzo.width = LADO;
        lienzo.height = LADO;
        const ctx = lienzo.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, LADO, LADO);
        resolver(bordeTransparente(ctx.getImageData(0, 0, LADO, LADO).data, LADO, LADO));
      } catch {
        resolver(false); // imagen de otro dominio sin CORS: se trata como opaca
      }
    };
    img.onerror = () => resolver(false);
    img.src = src;
  });
}

// null mientras mide; luego true (recortada) o false (opaca: se funde con máscara en los bordes).
export function useTransparencia(src) {
  const [medida, setMedida] = useState(() => (src && cache.has(src) ? { src, valor: cache.get(src) } : null));
  useEffect(() => {
    if (!src || cache.has(src)) return undefined;
    let vivo = true;
    medir(src).then((valor) => {
      cache.set(src, valor);
      if (vivo) setMedida({ src, valor });
    });
    return () => { vivo = false; };
  }, [src]);
  if (!src) return null;
  if (cache.has(src)) return cache.get(src);
  return medida?.src === src ? medida.valor : null;
}

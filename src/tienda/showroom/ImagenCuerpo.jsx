import { formaPorId } from "../../probador.js";
import { SiluetaCuerpo } from "../inicio/siluetas/Siluetas.jsx";
import { useImagenExiste } from "./hooks.js";

// Modelo base del cuerpo (public/showroom/cuerpos/{idSpec}.webp, docs/IMAGENES-SHOWROOM.md).
// Mientras esa imagen no exista se muestra la silueta SVG.
const rutaModeloBase = (cuerpo) => `/showroom/cuerpos/${formaPorId(cuerpo)?.idSpec || cuerpo}.webp`;

export default function ImagenCuerpo({ cuerpo, alto = 72 }) {
  const src = rutaModeloBase(cuerpo);
  const existe = useImagenExiste(src);
  if (existe) {
    return <img src={src} alt="" width={(alto * 3) / 4} height={alto} className="sr-imagen-cuerpo" style={{ height: alto, width: "auto" }} />;
  }
  return <SiluetaCuerpo cuerpo={formaPorId(cuerpo)?.idSpec} alto={alto} />;
}

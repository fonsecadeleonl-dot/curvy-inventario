import { WhatsappIcon } from "../components/CatalogoPublico.jsx";
import { waLink } from "./lib/contacto.js";
import { ALTO_MENU_INFERIOR } from "./MenuInferior.jsx";

// Botón flotante de WhatsApp, 52px, a la derecha sobre el menú inferior (celular) o en la esquina (escritorio).
// Tienda.jsx decide cuándo se oculta (rutas con barra fija de compra y compra rápida abierta).
export default function BotonWhatsapp() {
  return (
    <a href={waLink("Hola Curvy Vup! Quiero ver el catálogo de ropa plus size")} target="_blank" rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp" className="boton-whatsapp">
      <WhatsappIcon size={26} />
      <style>{`
        .boton-whatsapp { position: fixed; right: 16px; bottom: calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 640;
          width: 52px; height: 52px; border-radius: 50%; background: var(--c-whatsapp); color: var(--c-silk-claro);
          display: flex; align-items: center; justify-content: center; box-shadow: var(--sombra-boton); text-decoration: none; }
        @media (max-width: 768px) {
          .boton-whatsapp { bottom: calc(${ALTO_MENU_INFERIOR + 12}px + env(safe-area-inset-bottom, 0px)); }
        }
      `}</style>
    </a>
  );
}

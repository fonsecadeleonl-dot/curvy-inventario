// Datos de contacto de la tienda (antes dentro de CatalogoPublico.jsx). Un solo lugar para el número.
export const NUMERO_WA = "573017886206";
export const IG_URL = "https://www.instagram.com/curvy.vup/";
export const IG_HANDLE = "@curvy.vup";

export const waLink = (texto) => `https://api.whatsapp.com/send?phone=${NUMERO_WA}&text=${encodeURIComponent(texto)}`;

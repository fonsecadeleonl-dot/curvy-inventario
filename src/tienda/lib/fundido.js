// Entrada con fundido al probador desde el banner de la home (celular): el banner marca, el probador consume una vez.
const CLAVE = "curvy_fundido_probador";
const sesion = () => {
  try { return window.sessionStorage ?? null; } catch { return null; }
};
export const marcarFundido = () => {
  try { sesion()?.setItem(CLAVE, "1"); } catch { /* sin sessionStorage: entra sin fundido */ }
};
export const consumirFundido = () => {
  try {
    const s = sesion();
    if (s?.getItem(CLAVE) !== "1") return false;
    s.removeItem(CLAVE);
    return true;
  } catch { return false; }
};

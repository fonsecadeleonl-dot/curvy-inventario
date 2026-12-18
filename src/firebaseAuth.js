import { getAuth } from "firebase/auth";
import { app } from "./firebase";

// Autenticación de Firebase, separada de firebase.js para que la tienda pública no la
// descargue. Solo la importan el panel (/admin), el login y App.jsx bajo demanda.
export const auth = getAuth(app);

// Marca en este navegador que hay una sesión de admin, para que App.jsx sepa si debe
// cargar la autenticación al abrir la página principal.
export const MARCA_ADMIN = "curvy-admin";

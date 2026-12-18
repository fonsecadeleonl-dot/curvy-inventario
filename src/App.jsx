import { useState, useEffect, lazy, Suspense } from "react";

import { LoaderInteractivo, globalStyles } from "./utils.jsx";
import Tienda from "./tienda/Tienda.jsx";

// El panel de gestión y el login solo se usan en /admin: se descargan aparte para que
// la tienda pública (lo que ven las clientas en el celular) cargue más liviana.
const PanelAdmin = lazy(() => import("./components/PanelAdmin.jsx"));
const LoginScreen = lazy(() => import("./components/LoginScreen.jsx"));

const pantallaVacia = <div style={{ minHeight: '100vh', background: '#FAF7F4' }} />;

// Debe coincidir con MARCA_ADMIN de firebaseAuth.js (no se importa de allá para no
// meter la autenticación en el paquete de la tienda).
const MARCA_ADMIN = "curvy-admin";
const leerMarcaAdmin = () => { try { return localStorage.getItem(MARCA_ADMIN) === "1"; } catch { return false; } };
const guardarMarcaAdmin = (si) => { try { si ? localStorage.setItem(MARCA_ADMIN, "1") : localStorage.removeItem(MARCA_ADMIN); } catch { /* sin localStorage */ } };

export default function App() {
  // Acceso administrativo solo por ruta directa /admin, sin link visible
  const [mostrarLogin, setMostrarLogin] = useState(window.location.pathname === "/admin");

  // La autenticación (Firebase Auth, pesada) solo se carga en /admin o si este navegador
  // ya tiene una sesión de admin abierta. Las clientas ven la tienda de una vez.
  const [necesitaAuth] = useState(() => window.location.pathname === "/admin" || leerMarcaAdmin());
  const [usuario, setUsuario] = useState(necesitaAuth ? undefined : null);

  useEffect(() => {
    if (!necesitaAuth) return;
    let unsub = () => {};
    let activo = true;
    Promise.all([import("./firebaseAuth.js"), import("firebase/auth")]).then(([{ auth }, { onAuthStateChanged }]) => {
      if (!activo) return;
      unsub = onAuthStateChanged(auth, (user) => { guardarMarcaAdmin(!!user); setUsuario(user); });
    }).catch((error) => { console.error(error); if (activo) setUsuario(null); });
    return () => { activo = false; unsub(); };
  }, [necesitaAuth]);

  // LOGICA PARA USUARIOS NO AUTENTICADOS (El público o tú entrando a loguearte)
  if (usuario === undefined) return pantallaVacia;
  // Solo en local (npm run dev): ?tienda muestra la tienda pública aunque haya sesión de admin.
  const vistaTiendaLocal = import.meta.env.DEV && new URLSearchParams(window.location.search).has("tienda");
  if (usuario === null || vistaTiendaLocal) {
    return (
      <>
        <style>{globalStyles}</style>
        {!mostrarLogin ? (
          // El público ve esto por defecto
          <Tienda />
        ) : (
          // Solo accesible entrando directo a /admin
          <div style={{ position: "relative" }}>
            <button onClick={() => { window.history.pushState({}, "", "/"); setMostrarLogin(false); }} style={{ position: "absolute", top: 20, left: 20, zIndex: 10, background: "rgba(255,255,255,0.5)", backdropFilter: "blur(4px)", border: "1px solid var(--border)", borderRadius: 50, padding: "8px 16px", color: "var(--dark)", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              ← Volver a la Tienda
            </button>
            <Suspense fallback={pantallaVacia}>
              <LoginScreen />
            </Suspense>
          </div>
        )}
      </>
    );
  }

  // Si hay usuario logueado, carga el sistema
  return (
    <Suspense fallback={<><style>{globalStyles}</style><LoaderInteractivo /></>}>
      <PanelAdmin onSalir={() => setMostrarLogin(false)} />
    </Suspense>
  );
}

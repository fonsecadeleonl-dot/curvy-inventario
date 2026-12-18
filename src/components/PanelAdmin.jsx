import { useState, useEffect } from "react";
import { db } from "../firebase";
import { auth } from "../firebaseAuth";
import { collection, getDocs } from "firebase/firestore";
import { signOut } from "firebase/auth";

import { LoaderInteractivo, Icon, globalStyles } from "../utils.jsx";
import Inicio from "./Inicio.jsx";
import Dashboard from "./Dashboard.jsx";
import Inventario from "./Inventario.jsx";
import Ventas from "./Ventas.jsx";
import Configuracion from "./Configuracion.jsx";

// Panel de gestión (/admin). Se carga aparte (React.lazy en App.jsx) para que
// la tienda pública no descargue el código del panel.
export default function PanelAdmin({ onSalir }) {
  const [tab, setTab] = useState("inicio");
  const [filtroInventarioInicial, setFiltroInventarioInicial] = useState(null);
  const [prendas, setPrendas] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const prendasSnap = await getDocs(collection(db, "prendas"));
        const ventasSnap = await getDocs(collection(db, "ventas"));
        const facturasSnap = await getDocs(collection(db, "facturas"));

        setPrendas(prendasSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setVentas(ventasSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setFacturas(facturasSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) { console.error(error); } 
      finally { setCargando(false); }
    };
    fetchData();
  }, []);

  const tabs = [
    { id: "inicio", label: "Inicio", icon: "dashboard" },
    { id: "dashboard", label: "Dashboard", icon: "chart" },
    { id: "inventario", label: "Inventario", icon: "inventory" },
    { id: "ventas", label: "Ventas", icon: "sales" },
    { id: "configuracion", label: "Config", icon: "settings" }
  ];

  if (cargando) return <><style>{globalStyles}</style><LoaderInteractivo /></>;

  return (
    <>
      <style>{globalStyles}</style>
      <div className="app-wrapper">
        <div style={{ padding: "0 16px" }}>
          
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <p style={{ fontFamily: "'Fraunces', serif", fontStyle: "italic", fontSize: 24, fontWeight: 700, color: "var(--rosa-deep)", lineHeight: 1 }}>Curvy</p>
              <p style={{ fontSize: 10, color: "var(--mid)", letterSpacing: 1.5, textTransform: "uppercase", marginTop: 2 }}>Panel de gestión</p>
            </div>
            <button onClick={() => {signOut(auth); onSalir(); window.history.pushState({}, "", "/");}} style={{ background: "transparent", border: "none", color: "var(--danger)", display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, padding: "6px 12px", borderRadius: 8 }}>
               <Icon name="logout" size={14} /> Salir
            </button>
          </div>

          {tab === "inicio"     && <Inicio prendas={prendas} ventas={ventas} facturas={facturas} setFacturas={setFacturas} />}
          {tab === "dashboard"  && <Dashboard prendas={prendas} ventas={ventas} facturas={facturas} onIrAInventario={(categoria) => { setFiltroInventarioInicial({ categoria, ts: Date.now() }); setTab("inventario"); }} />}
          {tab === "inventario" && <Inventario prendas={prendas} setPrendas={setPrendas} filtroInicial={filtroInventarioInicial} />}
          {tab === "ventas"     && <Ventas prendas={prendas} setPrendas={setPrendas} ventas={ventas} setVentas={setVentas} facturas={facturas} setFacturas={setFacturas} />}
          {tab === "configuracion" && <Configuracion />}
        </div>
        
        <nav className="nav-menu no-print">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className="nav-item" style={{ color: tab === t.id ? "var(--rosa)" : "var(--mid)" }}>
              <div style={{ padding: "8px 20px", borderRadius: 100, background: tab === t.id ? "var(--rosa-pale)" : "transparent", transition: "background 0.2s" }}><Icon name={t.icon} size={22} /></div>
              <span style={{ fontSize: 11, fontWeight: tab === t.id ? 700 : 500, marginTop: 4 }}>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}

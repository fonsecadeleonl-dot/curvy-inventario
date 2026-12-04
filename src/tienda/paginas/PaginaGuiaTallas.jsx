import { GuiaTallas } from "../../components/CatalogoPublico.jsx";

const TALLAS_PLUS = ["XL", "2XL", "3XL", "4XL"];

// #/guia-de-tallas — Interino: la guía anterior (tabla plus XL–4XL) como página. Dueña: tarea 1.3.
export default function PaginaGuiaTallas() {
  return <GuiaTallas tallasDisp={TALLAS_PLUS} prenda={null} comoPagina />;
}

# Probador por forma de cuerpo — plan y avance

Pedido original: `PROBADOR.txt`. Este archivo es la memoria del trabajo: se actualiza al cerrar cada fase.

## Hallazgos del proyecto
- Fotos se guardan en base64 dentro de Firestore (sin Firebase Storage). `comprimirImagen` en `src/utils.jsx`.
- Documento `prendas/{id}` ya carga hasta 4 fotos y tiene límite de 1 MiB: las fotos nuevas NO caben ahí.
- Ficha de prenda: `DetalleProducto` en `src/components/CatalogoPublico.jsx` (ya trae `GuiaTallas` genérica, reseñas y `NUMERO_WA`).
- Filtros del catálogo: `PanelFiltros` en el mismo archivo. Panel admin de prendas: `src/components/Inventario.jsx`.
- Ojo: un push a `master` publica solo (GitHub Actions). No se hace push sin permiso.

## Diseño de datos
- En `prendas/{id}` (datos livianos): `idealPara: ["pera","reloj","manzana"]`, `medidas: { S: {busto, cintura, cadera, largo}, ... 4XL }`.
- Colección nueva `fotosForma/{prendaId}_{forma}`: `{ prendaId, forma, foto, fecha }`. Una foto por documento.
- Colección nueva `asiLesQuedo/{id}`: `{ prendaId, talla, foto, fecha, autorizada: true }`. Una foto por documento.
- Fotos reducidas en el navegador: 900 px de ancho, ~150 KB (WebP o JPG). Constantes en `src/probador.js`.
- En la ficha, solo se descarga la foto de la primera forma; las otras al tocar el selector.
- `firestore.rules`: lectura pública; crear/editar/borrar solo el correo administrador. Autorizado publicar SOLO las reglas.

## Fases
| Fase | Qué | Archivos |
|---|---|---|
| 1 | Panel: medidas por talla, "Ideal para", 3 fotos de forma | `Inventario.jsx`, `utils.jsx`, `firestore.rules` |
| 2 | Ficha: selector de cuerpo con revelado 0,8 s, "Imagen de referencia", tabla de medidas por talla, etiqueta "Ideal para…", 2 botones WhatsApp | `CatalogoPublico.jsx` |
| 3 | Catálogo: filtro "Lo que mejor le queda a mi cuerpo" que recuerda la forma | `CatalogoPublico.jsx` |
| 4 | "Así les quedó": subir desde panel (casilla obligatoria "Tengo autorización de la clienta") + galería en ficha + 6 más recientes en inicio | `Inventario.jsx`, `CatalogoPublico.jsx` |
| 5 | Prueba en celular, build, lista de fotos a subir | — |

## Checklist
- ⬜ Fase 1 — datos y panel
  - ✅ `src/probador.js` (formas, tallas S–4XL, medidas, ids de fotos)
  - ✅ `src/components/ProbadorAdmin.jsx`: "Ideal para", medidas por talla, 3 fotos (se guardan al instante; solo al editar una prenda ya guardada)
  - ✅ `Inventario.jsx`: guarda `medidas` e `idealPara`; duplicar copia medidas; borrar prenda borra sus fotos de forma
  - ✅ `firestore.rules` publicadas (19-nov-2026): `esAdmin()` = admin@tienda.com; `fotosForma` y `asiLesQuedo` con lectura pública. Publicar con `firebase deploy --only firestore:rules --project curvylaura-3eaf4` (CLI con la cuenta dueña del proyecto)
  - ✅ Marca `formasConFoto` en `prendas/{id}`: el panel la actualiza al subir/quitar foto y la repara al abrir la prenda
  - ⬜ Prueba en local con la dueña
- 🟡 Fase 2 — ficha de la prenda (selector probado; falta probar medidas e "Ideal para" con datos)
  - ✅ `src/components/ProbadorFicha.jsx`: `EtiquetaIdealPara`, `SelectorCuerpo` (revelado clip-path 0,8 s, carga perezosa, recuerda forma en localStorage `curvy_forma`), `TablaMedidas` (sigue la talla elegida), `BotonesAsesoria` (2 botones WhatsApp, siempre visibles)
  - ✅ Conectado en `DetalleProducto` (`CatalogoPublico.jsx`): etiqueta bajo el título; selector, medidas y botones después de "Necesito ayuda con mi compra"
  - ✅ Probado con "Top Lencero Cacao" (smZppQgLvL6frPfhohOi): selector visible, foto nueva carga al tocar (~0,5 s), revelado 0,8 s, forma recordada; en 390 px sin scroll horizontal
  - ✅ `App.jsx`: `?tienda` (solo `npm run dev`) muestra la tienda aunque haya sesión de admin. Ej.: `http://localhost:5173/producto/<id>?tienda`
  - ⬜ Ver medidas e "Ideal para" con datos (la prenda de prueba los tiene vacíos)
- ⬜ Fase 3 — filtro en catálogo
- ⬜ Fase 4 — "Así les quedó"
- ⬜ Fase 5 — prueba móvil y lista de fotos

## Reglas
- Prenda sin datos nuevos se ve igual que hoy. Selector solo si tiene las 3 fotos.
- Sin instalar paquetes ni deploy sin permiso.

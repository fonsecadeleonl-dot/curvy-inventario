# Tienda pública (`src/tienda/`)

Base de la tarea 0.2 (`docs/showroom-spec.json` → `arquitectura`). `App.jsx` monta `Tienda.jsx` para visitantes sin sesión; el admin (`/admin`) no pasa por aquí.

## Rutas (`lib/rutas.js`)

| nombre        | hash                                   | página                        |
|---------------|----------------------------------------|-------------------------------|
| `home`        | `#/` (ancla: `#/#como-comprar`)        | `paginas/PaginaInicio.jsx`    |
| `novedades`   | `#/novedades`                          | `paginas/PaginaNovedades.jsx` |
| `catalogo`    | `#/catalogo?cat=&talla=&vista=&q=`     | `paginas/PaginaCatalogo.jsx`  |
| `producto`    | `#/p/{prendaId}`                       | `paginas/PaginaProducto.jsx`  |
| `showroom`    | `#/showroom?c=&p=&cat=`                | `paginas/PaginaShowroom.jsx`  |
| `guia_tallas` | `#/guia-de-tallas`                     | `paginas/PaginaGuiaTallas.jsx`|
| `carrito`     | `#/carrito`                            | `paginas/PaginaCarrito.jsx`   |

- `parseHash(hash)` → `{ nombre, params, query }`. Desconocido → `home`. Query sin valores vacíos. `producto` trae `params.id`; `home` puede traer `params.ancla`.
- `construirHash(nombre, params?, query?)` → hash. Usar siempre `RUTAS.*` y esta función, nunca strings a mano.
- `migrarUrlAntigua(pathname, search, hash)`: `/producto/:id` → `#/p/:id`, `?categoria=x` → `#/catalogo?cat=x` (Tienda lo aplica al cargar).
- `lib/useRuta.js`: `useRuta()` (ruta actual), `navegar(hash)` (nueva entrada de historial; el botón atrás funciona), `volver(respaldo = "#/")`.

## Contrato de páginas

Toda página recibe `{ prendas, prendasTodas, ruta, navegar, contenido }`:
- `prendas`: prendas con stock > 0, cargadas una vez en `Tienda.jsx` (`useDatosTienda`).
- `prendasTodas`: todas, también las de stock 0 (el carrito las usa para marcar "Agotada" / "Ya no está disponible").
- Mientras cargan, `Tienda.jsx` muestra header y menús y pone `LoaderReloj` solo en el área de la página.
- `ruta`: `{ nombre, params, query }`.
- `navegar(hash)`.
- `contenido`: `{ categoriasFS, heroSlides, configOfertas }` (Firestore `categorias`, `heroSlides`, `config/ofertas`).

## Carrito (`CarritoContext.jsx` + `lib/carritoContexto.js` + `lib/carrito.js`)

`const c = useCarrito()` (de `lib/carritoContexto.js`, dentro de `<CarritoProvider>`):
- `c.carrito`: `[{ id, nombre, precio, talla, cantidad, foto, cuerpo? }]`
- `c.agregar(item)`: mismo `id` + `talla` suma cantidad. Para una prenda de Firestore: `agregar(itemDesdePrenda(prenda, talla, cantidad?, cuerpo?))`.
- `c.quitar(id, talla)` · `c.cambiarCantidad(id, talla, cantidad)` (< 1 quita la línea)
- `c.cantidadTotal` · `c.total` (números)
- `c.prendaCompraRapida` · `c.abrirCompraRapida(prenda)` · `c.cerrarCompraRapida()`

Puras en `lib/carrito.js`: `agregar, quitar, cambiarCantidad, total, cantidadTotal, mensajeWhatsApp, itemDesdePrenda, cargarCarrito, guardarCarrito, sincronizarCarrito`.
`sincronizarCarrito(carrito, prendasTodas)` compara lo guardado con las prendas de hoy: precio actual (oferta vigente), cantidad topada al stock de la talla y `estado` `disponible` / `agotada` / `no_disponible`. `total`, `cantidadTotal` y `mensajeWhatsApp` solo cuentan las `disponible` (líneas sin `estado` cuentan). Se guarda en `localStorage["curvy_carrito"]`; cualquier fallo del navegador devuelve `[]` / `false`.

Contacto: `lib/contacto.js` (`NUMERO_WA`, `waLink(texto)`, `IG_URL`, `IG_HANDLE`).

## Dueñas de archivos (para trabajar en paralelo)

| archivo | dueña |
|---|---|
| `Tienda.jsx`, `lib/rutas.js`, `lib/useRuta.js`, `HeaderMovil.jsx`, `HeaderEscritorio.jsx`, `MenuInferior.jsx`, `MenuHamburguesa.jsx`, `BotonWhatsapp.jsx`, `Logo.jsx`, `iconos.jsx` | shell (0.2); cambios solo coordinados |
| `paginas/PaginaNovedades.jsx`, `paginas/PaginaCatalogo.jsx` | 0.3 |
| `paginas/PaginaInicio.jsx` | 0.4 / 1.2 |
| `BarraCompraRapida.jsx`, `paginas/PaginaCarrito.jsx`, `lib/carrito.js`, `CarritoContext.jsx` | 0.5 |
| `paginas/PaginaGuiaTallas.jsx` | 1.3 |
| `paginas/PaginaShowroom.jsx`, `paginas/PaginaProducto.jsx` | 2.2 |

Páginas interinas reutilizan piezas exportadas de `src/components/CatalogoPublico.jsx` (`DetalleProducto`, `GuiaTallas`, `SeccionGridEditorial`, `SeccionComoComprar`, `SeccionCTA`, `SeccionInstagram`, `Footer`, `BuscadorPrendas`, `LoaderReloj`, `EstilosTienda`, `SearchIcon`, `WhatsappIcon`). Al reemplazar una página, no borrar esas piezas mientras otra página las use.

## Helpers compartidos

- `lib/prenda.js`: `ORDEN_TALLAS`, `TALLAS_TARJETA`, `DIAS_NUEVO`, `fotoDe`, `tieneImagen`, `fechaCreacion`, `msCreacion`, `esNueva` (0 ≤ días < 30; fecha futura no es nueva), `tallasDeTarjeta` (S–4XL siempre, agotadas marcadas, XS y raras si vienen en el stock), `precioEfectivo`. No copiar estas reglas en otros archivos.
- `lib/useDialogo.js`: `useDialogo(ref, { abierto, onCerrar, inicial })` para ventanas modales (foco inicial, Esc, Tab atrapado, scroll del body bloqueado, foco de vuelta).
- `lib/useRuta.js`: el scroll se guarda por entrada del historial (sessionStorage `curvy_scroll:`); atrás/adelante lo restaura, navegación nueva va arriba.

## Reglas

- Solo tokens de `src/curvy-vup-tokens.css` (paleta v4). Cashmere nunca como texto. Sin emojis en UI nueva. Sin degradados entre colores de la paleta.
- Celular: header fijo 64px (transparente sobre el slider en `home`), menú inferior fijo; `Tienda.jsx` ya deja el padding superior e inferior en `<main>`.
- WhatsApp flotante se oculta en `carrito`, `producto` y con compra rápida abierta (`SIN_WHATSAPP` en `Tienda.jsx`).
- Pruebas: `npm run test` (vitest). Lógica nueva en `lib/` con su `*.test.js`.

# Imágenes del Probador virtual (showroom)

Guía para Lau. Explica qué fotos necesita el probador de la tienda (`#/showroom`), en qué tamaño, dónde se guardan y cómo hacerlas gratis con Gemini.

El probador ya funciona sin estas imágenes: mientras no existan, muestra siluetas dibujadas, un fondo rosado liso y la foto normal de cada prenda. Cada imagen que subas lo va mejorando.

---

## 1. Qué imágenes hacen falta

| Qué | Cuántas | Tamaño | Peso máximo | Dónde va |
|---|---|---|---|---|
| Escenario de computador | 1 | 2400 × 1350 (horizontal) | 250 KB | `public/showroom/escenario-escritorio.webp` |
| Escenario de celular | 1 | 1080 × 1920 (vertical) | 200 KB | `public/showroom/escenario-movil.webp` |
| Modelo base de cada cuerpo | 5 | 1200 × 1600 (vertical 3:4), fondo transparente | 180 KB | `public/showroom/cuerpos/` (nombres abajo) |
| Cada prenda puesta en cada cuerpo | 1 por prenda y cuerpo | 1200 × 1600 (vertical 3:4), fondo transparente | 180 KB | Panel **Inventario** → editar prenda → **Probador por forma de cuerpo** |

Todas en formato **WebP**.

### Nombres exactos de las 5 modelos base

Van en la carpeta `public/showroom/cuerpos/` con estos nombres (tal cual, en minúscula y sin tildes):

- `pera.webp`
- `reloj_arena.webp`
- `manzana.webp`
- `rectangulo.webp`
- `triangulo_invertido.webp`

Se usan en las tarjetas "¿Cómo es tu cuerpo?", en el resultado del quiz y en el panel "Medir en mi cuerpo". Si falta alguna, ese cuerpo sigue mostrando su silueta.

### Escenarios y modelos base: cómo subirlos

Estas 7 imágenes (2 escenarios + 5 modelos) son archivos del sitio, no del panel. Déjalas en esas carpetas y pide que se publiquen con el sitio (un push a `master` publica solo).

### Fotos de cada prenda: cómo subirlas

1. Entra al panel, **Inventario**, y abre la prenda con el lápiz (tiene que estar guardada).
2. Baja a **Probador por forma de cuerpo**.
3. En **Fotos por forma de cuerpo** toca el cuadro del cuerpo y elige la foto. Se guarda al instante.
4. Marca también **Ideal para** con los cuerpos a los que mejor les queda: en el probador esa prenda sale primero para esos cuerpos.

La tienda muestra la foto de un cuerpo apenas la subes. No hace falta subir los 5 cuerpos de una vez.

---

## 2. En qué orden hacerlas

**Fase 1 (empezar aquí):** las 10 prendas que más se venden × 3 cuerpos (Pera, Reloj de arena y Manzana) = 30 fotos. Además el escenario y las 5 modelos base.

**Fase 2:** esas mismas 10 prendas en los 5 cuerpos, y cada prenda nueva con al menos 3 cuerpos.

**Prendas difíciles** (smocking, gasa con forro, mucho encaje, cortes asimétricos): la IA suele cambiarlas. Para esas, mejor no subir foto de IA; el probador muestra la foto normal y un botón para que la clienta pida una foto por WhatsApp.

---

## 3. Cómo hacerlas con Gemini (gratis)

Siempre en la app de imágenes de Gemini (u otra gratuita). Copia y pega cada texto tal cual. Cambia solo lo que está entre corchetes.

### 3.1 Escenario (una sola vez)

Hazlo dos veces: una en formato 16:9 (computador) y otra en 9:16 (celular).

```
Fotografía real de interiores, tomada con cámara, NO render 3D, NO ilustración. Formato [16:9 / 9:16].
Showroom boutique de estilo mediterráneo-caribeño, amplio y vacío, sin personas.
Pared de estuco liso color rosa blush #E8C3BE con arcos, luz cálida desde una ventana alta.
Piso de piedra rosada muy clara, mate.
A la derecha una planta verde en matera de cerámica color crudo. Al fondo lámparas colgantes cálidas desenfocadas.
El centro de la imagen completamente despejado y bien iluminado, para poner a una modelo.
Luz cálida 4800K, suave, de arriba hacia abajo, sombras tenues en el piso.
Cámara de frente, a la altura de la cintura de una persona.
Sin personas, sin maniquíes, sin ropa colgada, sin perchas, sin exhibidores, sin texto, sin logos, sin marcas de agua,
sin colores sobresaturados, nada en el centro de la imagen.
```

### 3.2 Modelo base (una por cada cuerpo, 5 en total)

Usa el mismo texto las 5 veces y cambia **solo** la línea del cuerpo. La cara, el pelo, la pose, la cámara y el fondo tienen que quedar iguales en las 5.

```
Fotografía real tomada con cámara, NO generada, NO ilustración, NO render 3D. Formato vertical 3:4.
Mujer latina colombiana afrodescendiente de la costa caribe, 25 a 32 años, talla 2XL, plus size real, rasgos naturales no idealizados.
Rostro redondo de mejillas llenas, ojos oscuros almendrados de mirada cálida, cejas pobladas de arco suave,
nariz de base ancha y punta redondeada, labios carnosos, sonrisa serena y segura, mirando a la cámara.
Piel morena media cálida con textura real: poros, lunares, vellos finos, brillo natural, sin retoque.
Cabello negro intenso muy largo hasta la cintura, liso con ondas suaves en las puntas, recogido detrás de los hombros para no tapar la ropa.
Maquillaje natural luminoso, ojos en tonos tierra, labios nude rosado.
CUERPO: [pega aquí la línea del cuerpo, ver abajo]
Ropa: camiseta básica ajustada de algodón y leggings, los dos color crudo liso, sin logos. Descalza o con sandalia nude sencilla.
Pose: de pie de frente, cuerpo completo, peso en una pierna, brazos relajados un poco separados del cuerpo, manos abiertas a los lados, mirando a cámara.
Cámara: lente 85 mm, f/5.6, ISO 200, a la altura de la cintura. Cuerpo completo centrado: la cabeza al 6 % del borde de arriba y los pies al 4 % del borde de abajo.
Fondo: estudio liso gris claro #DAD7D2, sin sombras fuertes.
Luz: softbox grande de frente a 45 grados, relleno suave de lado y rebote abajo, 5500K.
Sin ilustración, sin 3D, sin piel de plástico, sin retoque excesivo, sin cara perfectamente simétrica,
sin cuerpo adelgazado ni talla estándar, sin manos deformes ni dedos de más, sin collage, sin texto, sin logos,
sin cortar la cabeza ni los pies.
```

Líneas del cuerpo (una por imagen):

- **Reloj de arena:** cuerpo plus size real con busto y caderas de ancho parecido y cintura claramente definida; abdomen suave, brazos llenos, muslos gruesos que se tocan.
- **Pera:** cuerpo plus size real con caderas y muslos notablemente más anchos que los hombros, busto moderado, cintura definida, glúteos amplios.
- **Manzana:** cuerpo plus size real con volumen concentrado en el abdomen y la zona media, cintura poco definida, busto amplio, piernas proporcionalmente más delgadas.
- **Rectángulo:** cuerpo plus size real con hombros, cintura y caderas de ancho parecido, cintura poco marcada, silueta recta, abdomen suave.
- **Triángulo invertido:** cuerpo plus size real con hombros anchos y busto amplio, caderas más estrechas en proporción, piernas más delgadas.

### 3.3 Vestir a la modelo con una prenda

Sube **dos** imágenes en este orden: primero la modelo base del cuerpo (con fondo gris, antes de quitarlo) y después la foto real de la prenda.

```
Parte de la IMAGEN 1 y cambia ÚNICAMENTE la ropa por la prenda de la IMAGEN 2. No vuelvas a crear la escena.
No cambies: la cara y la expresión, el cabello, el tono y la textura de la piel, las proporciones exactas del cuerpo [nombre del cuerpo],
la pose y la posición de brazos y pies, el encuadre y el tamaño de la modelo, el fondo gris liso, la luz.
La prenda: [describe la prenda: tipo, color exacto, tela, largo, escote, mangas, detalles].
Detalles que deben quedar iguales: [encaje, frunces, botones, lazos, asimetrías...].
La prenda debe caer como caería en un cuerpo [nombre del cuerpo] real de talla 2XL: tensión, pliegues y caída coherentes con ese cuerpo.
Si la prenda es solo de arriba, combínala con pantalón o short neutro crudo o arena. Si es solo de abajo, con blusa básica cruda.
Sin cambiar la cara ni el cuerpo, sin adelgazar el cuerpo, sin una prenda distinta a la de la imagen 2, sin tela plana sin trama,
sin collage, sin texto, sin logos.
```

Si la herramienta lo permite, pinta una máscara solo sobre la ropa (cambio suave, "denoise" entre 0,3 y 0,4).

---

## 4. Quitar el fondo (gratis, en el computador)

Las modelos base y las fotos de prendas van **sin fondo** (transparente), así se ven paradas dentro del escenario.

Con el programa gratuito **rembg** (Python):

```
pip install "rembg[cli]"
rembg p entrada/ salida/
```

- `entrada/` = carpeta con las fotos de Gemini.
- `salida/` = carpeta donde quedan las fotos sin fondo (PNG).

Después conviértelas a WebP de 1200 × 1600, calidad 82 (por ejemplo en https://squoosh.app, gratis, en el navegador) y revisa que pesen menos de 180 KB.

Nota: el panel reduce cada foto de prenda a 900 px de ancho y unos 150 KB antes de guardarla, y conserva la transparencia.

---

## 5. Antes de publicar una foto: lista de revisión

Una foto que no sea fiel a la prenda real **no se publica**. Revisa:

- [ ] El color es el mismo de la prenda real (compara con la foto del producto en pantalla, lado a lado).
- [ ] El largo es el mismo (dónde termina la blusa, el vestido o la bota del pantalón).
- [ ] El escote y las mangas son iguales.
- [ ] Los detalles están: encaje, frunces, botones, lazos, estampado.
- [ ] La tela se ve como la real (brillo, caída, trama).
- [ ] El cuerpo no quedó adelgazado: es el mismo de la modelo base.
- [ ] Cara, pelo y pose iguales a la modelo base de ese cuerpo.
- [ ] Encuadre igual: cabeza al 6 % del borde de arriba y pies al 4 % del de abajo (así no "salta" al pasar de prenda).
- [ ] Manos y dedos bien.
- [ ] Sin texto, logos ni marcas de agua.
- [ ] Fondo transparente, sin bordes grises alrededor del cuerpo.
- [ ] Vertical 3:4, WebP, menos de 180 KB.

En la tienda, debajo de cada foto de IA aparece fijo: "Imagen de referencia generada con IA para mostrar la horma aproximada." y, junto a las tallas, "Tu talla la confirmamos con tus medidas".

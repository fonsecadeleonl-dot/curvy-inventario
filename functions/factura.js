// Lógica del importador de facturas que corre en el servidor (Firebase Functions).
// La clave de Groq solo vive aquí, nunca en el navegador.

export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const GROQ_MODELO = "qwen/qwen3.6-27b";
export const TIPOS_PERMITIDOS = ["image/png", "image/jpeg", "image/webp", "image/gif"];
// Groq acepta imágenes en base64 de hasta 4 MB.
export const MAX_BASE64 = 4 * 1024 * 1024;

export const PROMPT = `Eres un extractor de datos para una tienda de ropa plus-size en Colombia.
Analiza esta imagen de factura de compra y extrae TODOS los productos.

La factura tiene este formato:
- SKU: código único del producto (alfanumérico, puede aparecer como "Ref", "SKU", "Código" o similar)
- Descripción: nombre de la prenda tal cual aparece
- Cantidad: aparece con formato "x1", "x2", "x3" etc — extrae solo el número
- Talla: ejemplos "XL", "2XL", "3XL", "S", "M" — respétalas exactamente como aparecen
- Costo unitario: precio por unidad en pesos colombianos

REGLA CRÍTICA: Si el mismo SKU aparece varias veces con distintas tallas, agrúpalas en UN SOLO objeto con array de tallas.

Responde ÚNICAMENTE con un JSON array, sin texto adicional, sin markdown:
[
  {
    "sku": "ABC123",
    "descripcion": "Blusa manga larga estampada",
    "tallas": [
      {"talla": "XL", "cantidad": 2},
      {"talla": "2XL", "cantidad": 1}
    ],
    "costoUnitario": 38000
  }
]

Reglas:
- costoUnitario: número entero sin puntos ni símbolos (38000 no $38.000)
- cantidad: número entero (extraer el número de "x2" → 2)
- talla: exactamente como aparece en la imagen
- Si no puedes leer un campo con certeza usa null
- NADA fuera del JSON`;

export function extraerJSONArray(texto) {
  const inicio = texto.indexOf("[");
  if (inicio === -1) return null;
  let profundidad = 0;
  let dentroString = false;
  let escape = false;
  for (let i = inicio; i < texto.length; i++) {
    const c = texto[i];
    if (escape) { escape = false; continue; }
    if (c === "\\") { escape = true; continue; }
    if (c === '"') { dentroString = !dentroString; continue; }
    if (dentroString) continue;
    if (c === "[") profundidad++;
    else if (c === "]") {
      profundidad--;
      if (profundidad === 0) return texto.slice(inicio, i + 1);
    }
  }
  return null;
}

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Revisa lo que manda el navegador. Devuelve un mensaje de error o null.
export function validarEntrada(data) {
  const base64 = data?.base64;
  const mediaType = data?.mediaType || "image/png";
  if (typeof base64 !== "string" || !base64) return "Falta la imagen de la factura.";
  if (!/^[A-Za-z0-9+/=]+$/.test(base64)) return "La imagen no está en base64 válido.";
  if (base64.length > MAX_BASE64) return "La imagen es muy grande (máximo 4 MB).";
  if (!TIPOS_PERMITIDOS.includes(mediaType)) return `Tipo de imagen no permitido: ${mediaType}`;
  return null;
}

// Llama a Groq y devuelve el array de productos. fetchFn y esperarFn se pueden
// reemplazar en las pruebas.
export async function extraerProductos({ base64, mediaType = "image/png", apiKey, fetchFn = fetch, esperarFn = esperar }, intento = 0) {
  const res = await fetchFn(GROQ_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODELO,
      temperature: 0.1,
      max_tokens: 2048,
      messages: [{
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64}` } },
          { type: "text", text: PROMPT }
        ]
      }]
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const mensaje = err.error?.message || `HTTP ${res.status}`;
    if (res.status === 429 && intento < 2) {
      const espera = mensaje.match(/try again in ([\d.]+)s/)?.[1];
      await esperarFn((espera ? parseFloat(espera) : 3) * 1000 + 500);
      return extraerProductos({ base64, mediaType, apiKey, fetchFn, esperarFn }, intento + 1);
    }
    throw new Error(mensaje);
  }
  const data = await res.json();
  const texto = data.choices?.[0]?.message?.content?.trim();
  if (!texto) throw new Error("Groq no devolvió respuesta");
  const jsonStr = extraerJSONArray(texto);
  if (!jsonStr) throw new Error("La IA no devolvió JSON válido");
  const productos = JSON.parse(jsonStr);
  if (!Array.isArray(productos)) throw new Error("La IA no devolvió una lista de productos");
  return productos;
}

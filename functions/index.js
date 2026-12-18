import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { extraerProductos, validarEntrada } from "./factura.js";

// La clave se guarda con: firebase functions:secrets:set GROQ_API_KEY
const GROQ_API_KEY = defineSecret("GROQ_API_KEY");

// Misma cuenta que esAdmin() en firestore.rules.
const ADMIN_EMAIL = "admin@tienda.com";

export const extraerFactura = onCall(
  {
    secrets: [GROQ_API_KEY],
    timeoutSeconds: 120,
    memory: "512MiB",
    maxInstances: 3,
  },
  async (request) => {
    if (request.auth?.token?.email !== ADMIN_EMAIL) {
      throw new HttpsError("permission-denied", "Solo el panel admin puede importar facturas.");
    }
    const error = validarEntrada(request.data);
    if (error) throw new HttpsError("invalid-argument", error);

    try {
      const productos = await extraerProductos({
        base64: request.data.base64,
        mediaType: request.data.mediaType || "image/png",
        apiKey: GROQ_API_KEY.value(),
      });
      return { productos };
    } catch (e) {
      logger.error("Groq falló", e);
      throw new HttpsError("internal", e.message || "No se pudo leer la factura");
    }
  }
);

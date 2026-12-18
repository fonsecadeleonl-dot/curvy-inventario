# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Importar factura con IA (Firebase Function)

La lectura de facturas con Groq corre en la función `extraerFactura` (carpeta `functions/`),
así la clave de Groq nunca va en el código del navegador. Solo la cuenta del panel admin puede llamarla.

Puesta en marcha (una vez; requiere el plan Blaze de Firebase):

```bash
cd functions && npm install && cd ..
npx firebase-tools functions:secrets:set GROQ_API_KEY --project curvylaura-3eaf4
npx firebase-tools deploy --only functions --project curvylaura-3eaf4
```

El deploy automático de GitHub Actions solo publica el hosting; la función se publica a mano cuando cambie `functions/`.

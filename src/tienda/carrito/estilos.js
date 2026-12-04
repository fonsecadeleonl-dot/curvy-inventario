// CSS de SelectorCantidad; la pantalla que lo usa lo incluye una sola vez en su <style>.
export const ESTILOS_SELECTOR_CANTIDAD = `
  .selector-cantidad { display: inline-flex; align-items: center; flex-shrink: 0; height: 48px; border-radius: var(--r-pastilla);
    background: var(--c-silk-claro); border: 1px solid var(--c-blush); font-family: var(--font-text); }
  .selector-cantidad button { width: 44px; height: 44px; border: none; background: none; color: var(--c-wood); font-size: 22px; line-height: 1;
    cursor: pointer; border-radius: 50%; transition: background var(--t-curvy); }
  .selector-cantidad button:hover:not(:disabled) { background: var(--c-cashmere-suave); }
  .selector-cantidad button:disabled { color: var(--c-wood-suave); opacity: .4; cursor: default; }
  .selector-cantidad span { min-width: 24px; text-align: center; font-size: 17px; font-weight: 600; color: var(--c-wood); }
`;

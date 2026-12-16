/**
 * Contrato E2E de la bandera PUENTE_UI. No se redefine aquí: se reexporta el atributo que escribe
 * el layout raíz (`src/lib/ui-version.ts`), de modo que app y specs NO pueden desalinearse.
 * Los specs de `e2e/v2/` lo usan para comprobar que de verdad están ante v2 (un servidor
 * reutilizado con la bandera equivocada pasaría en falso cualquier otra aserción).
 */
export { ATRIBUTO_UI, SELECTOR_UI_V2 } from "../../src/lib/ui-version";

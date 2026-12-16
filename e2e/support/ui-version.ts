/**
 * Contrato E2E de la bandera PUENTE_UI. Una sola fuente de verdad para las tareas que construyan
 * la interfaz v2 (T1.3 en adelante): cuando el layout v2 exista, debe marcar el documento con
 * este atributo, y los specs de `e2e/v2/` lo usan para comprobar que de verdad están ante v2
 * (un servidor reutilizado con la bandera equivocada pasaría en falso cualquier otra aserción).
 */
export const ATRIBUTO_UI = "data-puente-ui";
export const SELECTOR_UI_V2 = `html[${ATRIBUTO_UI}="v2"]`;

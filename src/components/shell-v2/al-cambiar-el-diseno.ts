/**
 * Avisa cuando algo puede haber MOVIDO lo que hay en pantalla sin que haya habido scroll ni giro.
 *
 * El caso real: con la BD lenta, el aviso de SIMULACRO llega por streaming (ver SimulacroBannerEnSuSitio), después
 * de que la persona ya abrió el menú o enfocó un control, y empuja la página unos 50 px. Quien midió
 * posiciones antes se queda con una medida vieja.
 *
 * Se vigilan los hijos directos de <body> porque ahí se insertan las bandas; el tamaño de cada uno
 * además del de <body> porque en una página corta (`min-h-full`) el body no crece: se encoge <main>.
 */
export function alCambiarElDiseno(avisar: () => void): () => void {
  if (typeof ResizeObserver === "undefined") return () => {};
  const tamanos = new ResizeObserver(avisar);
  const vigilar = () => {
    tamanos.observe(document.body);
    for (const hijo of document.body.children) tamanos.observe(hijo);
  };
  const hijos = new MutationObserver(() => {
    vigilar(); // observar dos veces el mismo elemento no lo duplica
    avisar();
  });
  vigilar();
  hijos.observe(document.body, { childList: true });
  return () => {
    hijos.disconnect();
    tamanos.disconnect();
  };
}

/**
 * "Saltar al contenido" (WCAG 2.4.1 Bypass Blocks). Invisible hasta recibir el foco con el
 * teclado; al enfocarse se pinta fijo arriba a la izquierda, por encima del aviso de demo (z-50).
 *
 * El destino es el `<main id="contenido">` de cada página pública. Un test
 * (src/components/__tests__/EnlaceSaltar.test.ts) comprueba que TODA página pública declara ese
 * id: un enlace que no lleva a ninguna parte es peor que no tenerlo.
 */
export const ID_CONTENIDO = "contenido";

export function EnlaceSaltar() {
  return (
    <a
      href={`#${ID_CONTENIDO}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-gray-900 focus:shadow-elev-3"
    >
      Saltar al contenido
    </a>
  );
}

/**
 * Una sola función decide qué país significa `?pais=` para TODAS las superficies que lo leen
 * (/sos y sus subrutas, /solicitar y el shell). Antes había dos con reglas distintas y un
 * `?pais=` mal escrito daba 123 en /sos y 112 en /solicitar: la misma persona, dos números.
 *
 * Falla CERRADO: ofrecer el 123 a quien escribió mal su país es el error peligroso, así que
 * solo la AUSENCIA del parámetro es Colombia (el enlace normal de Puente no lo lleva). Todo lo que
 * está presente con contenido pero no se reconoce devuelve PAIS_NO_ENCONTRADO_PARAM, que el registro de
 * emergencia resuelve como "sin certeza" (112 y 911), nunca un número local inventado.
 *
 * Decisión explícita (2026-12-16): `?pais=` VACÍO cuenta como ausente (Colombia). No expresa ninguna
 * intención (un enlace compartido que perdió el valor, un formulario en blanco) y tratarlo como
 * ilegible le quitaba el 123 a quien abre Puente en Colombia, y el asistente de /solicitar ya lo leía así
 * (`paisInicialDesdeParametro`: vacío = Colombia), de modo que shell y asistente podían decir números distintos. Un valor con CUALQUIER carácter
 * ("%20", "<script>", "1a") sigue fallando cerrado.
 */

/** Sin `?pais=`: Colombia, único país donde opera Puente. */
export const PAIS_POR_DEFECTO_PARAM = "CO";

/**
 * "No encuentro mi lugar" y también el valor de todo `?pais=` ilegible: un código que no está en
 * el registro, así que `resolverNumerosEmergencia` devuelve "sin-certeza" (112 de respaldo).
 */
export const PAIS_NO_ENCONTRADO_PARAM = "XX";

/**
 * Alias ISO 3166-1 alpha-3 aceptados. Solo Colombia: es el único código largo que ya circulaba en
 * enlaces. Añadir otro es declarar que ese país es reconocible por su alpha-3; mientras tanto, un
 * alpha-3 desconocido ("MEX") cae a 112, que es seguro.
 */
const ALIAS_ISO3: Readonly<Record<string, string>> = { COL: "CO" };

const DOS_LETRAS = /^[A-Za-z]{2}$/;

/**
 * Normaliza `?pais=` (ausente, texto o lista de Next/URLSearchParams). Con varios valores manda el
 * primero. No recorta espacios: " MX" no es un código, y adivinarlo no aporta nada a un enlace.
 */
export function paisDeParametro(valor: string | string[] | null | undefined): string {
  if (valor === undefined || valor === null) return PAIS_POR_DEFECTO_PARAM;
  const bruto = Array.isArray(valor) ? valor[0] : valor;
  if (typeof bruto !== "string") return PAIS_NO_ENCONTRADO_PARAM;
  if (bruto === "") return PAIS_POR_DEFECTO_PARAM;
  const codigo = bruto.toUpperCase();
  if (Object.hasOwn(ALIAS_ISO3, codigo)) return ALIAS_ISO3[codigo];
  return DOS_LETRAS.test(bruto) ? codigo : PAIS_NO_ENCONTRADO_PARAM;
}

/**
 * Claves de localStorage con las que el teléfono recuerda el caso de la persona. ÚNICA fuente de
 * verdad: antes estaban escritas a mano en tres archivos y, si una se desviaba, "Mi caso"
 * dejaba de encontrar el caso sin ningún error visible.
 *
 * Privacidad: el valor de CLAVE_SEGUIMIENTO es el token de acceso al caso. Vive solo en este
 * teléfono y la persona debe poder borrarlo ("borrar este caso de este teléfono").
 */

/** Identificador del último caso creado en este dispositivo. */
export const CLAVE_ULTIMO_CASO = "puente:ultimo-caso";

/** Token del seguimiento del caso. Sensible: quien lo tenga puede ver el caso. */
export const CLAVE_SEGUIMIENTO = "puente:seguimiento";

/** Todas las claves que identifican un caso en este teléfono (para borrarlas juntas). */
export const CLAVES_DEL_CASO = [CLAVE_ULTIMO_CASO, CLAVE_SEGUIMIENTO] as const;

/** Mínimo del almacén que necesitamos: así se prueba sin navegador. */
export interface AlmacenBorrable {
  removeItem(clave: string): void;
}

/** Borra el caso recordado en este teléfono. No toca nada en el servidor. */
export function olvidarCasoEnEsteTelefono(almacen: AlmacenBorrable): void {
  for (const clave of CLAVES_DEL_CASO) almacen.removeItem(clave);
}

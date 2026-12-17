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

/**
 * Borrador de la solicitud SIN enviar (texto libre, municipio y "para quién"; caduca a las 24 h).
 * Vive aquí, y no en `components/solicitar/borrador.ts`, porque "borrar mi caso" lo tiene que
 * conocer: en un equipo compartido, que es el motivo de ese control, dejarlo atrás dejaría el texto
 * de la persona legible para la siguiente que use el equipo. `borrador.ts` la importa de aquí.
 */
export const CLAVE_BORRADOR = "puente:borrador-solicitud";

/** Todo lo de la persona que queda en este teléfono (para borrarlo junto): el caso y el borrador. */
export const CLAVES_DEL_CASO = [CLAVE_ULTIMO_CASO, CLAVE_SEGUIMIENTO, CLAVE_BORRADOR] as const;

/** Mínimo del almacén que necesitamos: así se prueba sin navegador. */
export interface AlmacenBorrable {
  removeItem(clave: string): void;
}

/** Borra el caso recordado y el borrador sin enviar de este teléfono. No toca nada en el servidor. */
export function olvidarCasoEnEsteTelefono(almacen: AlmacenBorrable): void {
  for (const clave of CLAVES_DEL_CASO) almacen.removeItem(clave);
}

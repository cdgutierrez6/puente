import { createHash } from "node:crypto";

/**
 * Constantes del demo: FUENTE ÚNICA para el seed, el reseteo y quien necesite apuntar a una fila
 * del demo (p. ej. el "entrar como coordinador de ejemplo" del recorrido guiado).
 *
 * Nada de lo que hay aquí es un secreto: son identificadores de datos ficticios. La contraseña del
 * coordinador de ejemplo NO vive en el repo; viene de DEMO_COORD_PASSWORD (ver `guardias.ts`).
 */

/** Todo texto visible sembrado empieza así: un visitante nunca puede confundirlo con un caso real. */
export const PREFIJO_EJEMPLO = "[Ejemplo]";

/**
 * Dominio `.invalid` (RFC 2606): garantizado sin buzón real. Si alguien lo escribe en un
 * formulario, jamás llegará un correo a una persona.
 */
export const EMAIL_COORDINADOR_DEMO = "coordinador.ejemplo@puente.invalid";
export const EMAIL_VOLUNTARIO_DEMO = "voluntario.ejemplo@puente.invalid";
export const EMAIL_CONTACTO_ORG_DEMO = "contacto@ejemplo.invalid";

export const NOMBRE_INCIDENTE_DEMO = "Simulacro — sismo (demostración)";

export { TOKEN_SEGUIMIENTO_DEMO } from "./caso-ejemplo";

/**
 * Rango de teléfonos FICTICIOS: 3000000000–3000000999. Ningún número sembrado puede salir de aquí;
 * un test de propiedad lo garantiza. Formato nacional de 10 dígitos, sin indicativo.
 */
export const BASE_TELEFONO_FICTICIO = 3_000_000_000;
export const CUPO_TELEFONOS_FICTICIOS = 1_000;

export function telefonoFicticio(indice: number): string {
  if (!Number.isInteger(indice) || indice < 0 || indice >= CUPO_TELEFONOS_FICTICIOS) {
    throw new RangeError(`índice de teléfono ficticio fuera de rango: ${indice}`);
  }
  return String(BASE_TELEFONO_FICTICIO + indice);
}

export function esTelefonoFicticio(telefono: string): boolean {
  if (!/^\d{10}$/.test(telefono)) return false;
  const n = Number(telefono);
  return n >= BASE_TELEFONO_FICTICIO && n < BASE_TELEFONO_FICTICIO + CUPO_TELEFONOS_FICTICIOS;
}

const NAMESPACE_DEMO = "puente-demo-v1";

/**
 * UUID determinista (formato v5) derivado de una clave legible. Es lo que hace idempotente el
 * seed: la misma clave produce siempre la misma fila, sin Math.random ni estado previo.
 */
export function idDemo(clave: string): string {
  const h = createHash("sha1").update(`${NAMESPACE_DEMO}:${clave}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50; // versión 5
  h[8] = (h[8] & 0x3f) | 0x80; // variante RFC 4122
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

/** El caso del recorrido (el de `TOKEN_SEGUIMIENTO_DEMO`): su clave en el seed y el id que produce. */
export const CLAVE_CASO_RECORRIDO = "66001:0";
export const ID_CASO_EJEMPLO = idDemo(`caso:${CLAVE_CASO_RECORRIDO}`);

/**
 * Mensajes SEMBRADOS del hilo del caso de ejemplo: los únicos que muestra su enlace público. Lo que un
 * visitante escriba desde el panel de la demo se ve en el panel, nunca en ese enlace. `datos.test.ts`
 * falla si el seed cambia sus mensajes sin actualizar esta lista.
 */
export const IDS_MENSAJES_CASO_EJEMPLO: ReadonlySet<string> = new Set(
  [0, 1, 2, 3].map((n) => idDemo(`mensaje:abierto:${n}`)),
);

export const ID_INCIDENTE_DEMO = idDemo("incidente");
export const ID_ORG_DEMO = idDemo("organizacion");

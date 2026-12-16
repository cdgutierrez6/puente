/**
 * La frase fija "no se registró nada": UNA fuente de verdad para /sos, para el asistente de
 * /solicitar (fuera de Colombia) y para el mensaje de la demo (invariante 4 del juez: debe decirse
 * EXPLÍCITAMENTE que no se creó ningún caso). Vive en `content/` y no en una pantalla porque la
 * leen capas distintas (components y core); `core/` no puede importar de `components/`.
 *
 * El énfasis en "NO" viene de la redacción original del asistente (una persona en peligro debe leer sin
 * duda que nada quedó registrado); un test lo fija.
 *
 * Las tres copias que existían ya habían divergido. Un test (solicitud-no-registrada.test.ts) falla
 * si la frase reaparece escrita a mano fuera de este archivo.
 */
export const TEXTO_NO_REGISTRADA = "Puente no registró ninguna solicitud: aquí NO se crea ningún caso.";

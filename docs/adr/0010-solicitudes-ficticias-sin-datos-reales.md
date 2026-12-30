# ADR-0010: el sitio sin datos reales recibe solicitudes ficticias de punta a punta

- **Estado:** Propuesto. Revierte la parte (a) del [ADR-0007](0007-cambios-visibles-ronda-3.md) (decisión de
  Cristian); debe confirmarla él antes de fusionar o desplegar.
- **Fecha:** 2026-12-29

## Contexto

Con `PUENTE_MODO=demo` el asistente no llamaba a la API y no se podía recorrer "enviar, código de
seguimiento, seguimiento, panel". El proyecto se veía como una maqueta de dos botones. El pedido es
mostrarlo completo, con datos ficticios, sin que nadie crea que atiende emergencias.

## Decisión

El sitio público se presenta como "Proyecto completo, sin datos reales" y recibe solicitudes ficticias
**solo si** alguien lo activa a propósito (`PUENTE_SOLICITUDES_FICTICIAS=1`, apagado por defecto) y además
el reinicio diario que las borra puede correr (`CRON_SECRET` y `DEMO_COORD_PASSWORD`;
`recibeSolicitudesDeEjemplo` en `src/lib/modo.ts`). Sin eso, el comportamiento es el del ADR-0007: 403 y
nada guardado. El modo interno y las rutas siguen llamándose `demo`.

Guardas, todas en el servidor y con pruebas:

| Guarda | Dónde | Prueba |
|---|---|---|
| Rechaza nombre, teléfono, dirección, coordenadas, y teléfono, cédula, correo o dirección en el texto | `core/intake/demo.ts` | `servicio.demo.integration.test.ts` |
| No crea la fila de contacto ni guarda el texto | `core/intake/servicio.ts` | ídem |
| Solo en el simulacro de ejemplo, el único que borra el reinicio | ídem | ídem |
| En el hilo de un caso de visitante solo viajan frases fijas, en los dos sentidos | `core/relay/servicio.ts` | `servicio.visitante.integration.test.ts`, `api/seguimiento/.../route.visitante.integration.test.ts` |
| La pantalla de ese caso no ofrece caja de texto (v1 y v2) | `app/seguimiento/[token]/page.tsx`, `SeguimientoV2.tsx` | `seguimiento-ficticio.test.ts` |
| Aviso fijo de caso ficticio y de conversación de prueba en el seguimiento (v1 y v2) | `components/seguimiento/AvisosCasoFicticio.tsx` | `seguimiento-ficticio.test.ts` |
| Máximo 200 solicitudes ficticias al día entre todos | `api/solicitudes/route.ts` | `route.demo.test.ts` |
| Sin IA: triaje por reglas en el propio servidor | ídem | ídem |
| El caso vence a las 24 h y se rotula `[Ejemplo]` | `core/intake/derivar.ts`, `servicio.ts` | ídem |
| Reinicio diario | `/api/cron/reinicio-demo` | `reinicio-nocturno.test.ts` |
| Máximo 30 solicitudes ficticias al día por IP | ídem | ídem |
| La nota al liberar un caso no se guarda | `app/panel/acciones.ts` | `acciones.test.ts` |
| 20 solicitudes por IP cada 5 minutos, falla cerrado | `api/solicitudes/route.ts` | `route.demo.test.ts` |

## Requisitos del despliegue

- `PUENTE_SOLICITUDES_FICTICIAS=1`, `CRON_SECRET` y `DEMO_COORD_PASSWORD` definidas, solo en Production
  (sin alguna de las tres no se guarda nada).
- Geografía completa cargada (`npm run seed:geo`, [DEPLOY](../DEPLOY.md)). El seed de ejemplo solo trae 8
  municipios: sin la carga, elegir cualquier otro responde «El municipio indicado no existe».

## Riesgo: texto libre de un anónimo que lee otro

Cualquiera entra al panel de ejemplo con un clic y puede tomar el caso que dejó otro visitante. Con texto
libre, la organización podría escribirle «vamos para allá» o insultarlo, y la persona podría escribir su
nombre o su salud (se reprodujo: «Soy Fulano de Tal y tengo diabetes» se aceptaba y quedaba en claro; el
detector no reconoce nombres ni diagnósticos). Por eso el hilo de un caso de visitante
(todo caso del simulacro que no sembró el seed, tenga o no enlace de
seguimiento; `core/demo/caso-visitante.ts`) solo admite las frases de `core/demo/respuestas-ficticias.ts`, en los dos
sentidos, comprobado en el servidor, y las pantallas no ofrecen caja de texto. Contrapartida: quien
prueba no puede conversar libremente en su propio caso.

### Lo que sigue abierto

- **El caso de ejemplo sembrado** (enlace conocido) admite texto libre en los dos sentidos, como antes de
  este ADR: lo que se escriba lo lee cualquiera con ese enlace o en el panel.
- **Otros casos sembrados:** en el panel de ejemplo, quien toma uno puede escribir texto libre en su hilo y
  lo lee quien entre después (todos comparten la cuenta de coordinador). Cerrarlo quitaría algo que ya
  existía antes de este ADR; decide el dueño.
- **Sabotaje entre visitantes:** quien entra como coordinador de ejemplo puede verificar, tomar, descartar o
  completar los casos de otro, y el botón de reinicio los borra todos. No expone datos personales.

## Límites conocidos

- El detector de datos personales es heurístico: un nombre o un número en palabras no se reconocen. El texto
  de la solicitud no se guarda, pero sí viaja al servidor. Los mensajes del hilo sí se guardan hasta el
  reinicio: en casos de visitantes solo frases fijas; en los sembrados, texto libre con el mismo detector.
- Quien entra al panel de ejemplo ve los casos que dejaron otros visitantes (categorías, municipio y
  número de personas).
- Las guardas comprueban que el reinicio está **configurado**, no que se esté ejecutando.
- El tope global (200 al día) limita el ruido; también permite que alguien lo agote y nadie más pueda probar
  el envío ese día (una sola IP llega como mucho a 30).

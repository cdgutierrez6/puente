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
| A un caso de visitante la organización solo le envía frases fijas | `core/relay/servicio.ts` | `servicio.visitante.integration.test.ts` |
| Aviso fijo de caso ficticio y de conversación de prueba en el seguimiento (v1 y v2) | `components/seguimiento/AvisosCasoFicticio.tsx` | `seguimiento-ficticio.test.ts` |
| Máximo 200 solicitudes ficticias al día entre todos | `api/solicitudes/route.ts` | `route.demo.test.ts` |
| Sin IA: triaje por reglas en el propio servidor | ídem | ídem |
| El caso vence a las 24 h y se rotula `[Ejemplo]` | `core/intake/derivar.ts`, `servicio.ts` | ídem |
| Reinicio diario | `/api/cron/reinicio-demo` | `reinicio-nocturno.test.ts` |
| 20 solicitudes por IP cada 5 minutos, falla cerrado | `api/solicitudes/route.ts` | `route.demo.test.ts` |

## Requisitos del despliegue

- `PUENTE_SOLICITUDES_FICTICIAS=1`, `CRON_SECRET` y `DEMO_COORD_PASSWORD` definidas, solo en Production
  (sin alguna de las tres no se guarda nada).
- Geografía completa cargada (`npm run seed:geo`, [DEPLOY](../DEPLOY.md)). El seed de ejemplo solo trae 8
  municipios: sin la carga, elegir cualquier otro responde «El municipio indicado no existe».

## Riesgo: un anónimo escribiendo a otro como si fuera ayuda

Cualquiera entra al panel de ejemplo con un clic y puede tomar el caso que dejó otro visitante. Con texto
libre podría escribirle «vamos para allá» o insultarlo: el lint solo frena enlaces y cobros. Por eso, a un
caso de visitante la organización solo puede enviarle las frases de `core/demo/respuestas-ficticias.ts`
(se comprueba en el servidor) y la conversación lleva un aviso fijo. Lo que sigue abierto: el visitante
sí escribe texto libre hacia el panel, y en el caso de ejemplo sembrado (enlace conocido) cualquiera lee
y escribe, como antes de este ADR.

## Límites conocidos

- El detector de datos personales es heurístico: un nombre o un número en palabras no se reconocen. El texto
  de la solicitud no se guarda, pero sí viaja al servidor. Los mensajes del hilo sí se guardan (con el mismo
  detector) hasta el reinicio.
- Quien entra al panel de ejemplo ve los casos que dejaron otros visitantes (categorías, municipio y
  número de personas).
- Las guardas comprueban que el reinicio está **configurado**, no que se esté ejecutando.
- El tope global (200 al día) limita el ruido; también permite que alguien lo agote y nadie más pueda probar
  el envío ese día.

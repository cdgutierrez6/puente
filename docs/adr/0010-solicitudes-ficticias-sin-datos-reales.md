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
**solo si** el reinicio diario que las borra puede correr (`CRON_SECRET` y `DEMO_COORD_PASSWORD`;
`recibeSolicitudesDeEjemplo` en `src/lib/modo.ts`). Sin eso, el comportamiento es el del ADR-0007: 403 y
nada guardado. El modo interno y las rutas siguen llamándose `demo`.

Guardas, todas en el servidor y con pruebas:

| Guarda | Dónde | Prueba |
|---|---|---|
| Rechaza nombre, teléfono, dirección, coordenadas, y teléfono, cédula, correo o dirección en el texto | `core/intake/demo.ts` | `servicio.demo.integration.test.ts` |
| No crea la fila de contacto ni guarda el texto | `core/intake/servicio.ts` | ídem |
| Solo en un incidente de simulacro | ídem | ídem |
| Sin IA: triaje por reglas en el propio servidor | ídem | ídem |
| El caso vence a las 24 h y se rotula `[Ejemplo]` | `core/intake/derivar.ts`, `servicio.ts` | ídem |
| Reinicio diario | `/api/cron/reinicio-demo` | `reinicio-nocturno.test.ts` |
| 20 solicitudes por IP cada 5 minutos, falla cerrado | `api/solicitudes/route.ts` | `route.demo.test.ts` |

## Requisitos del despliegue

- `CRON_SECRET` y `DEMO_COORD_PASSWORD` definidas (sin ellas no se guarda nada).
- Geografía completa cargada (`npm run seed:geo`, [DEPLOY](../DEPLOY.md)). El seed de ejemplo solo trae 8
  municipios: sin la carga, elegir cualquier otro responde «El municipio indicado no existe».

## Límites conocidos

- El detector de datos personales es heurístico: un nombre escrito en el texto libre no se reconoce. No se
  guarda, pero sí viaja al servidor. Los mensajes del hilo de conversación sí se guardan (con el mismo
  detector) hasta el reinicio.
- Quien entra al panel de ejemplo ve los casos que dejaron otros visitantes (categorías, municipio y
  número de personas).
- Las guardas comprueban que el reinicio está **configurado**, no que se esté ejecutando.
- No hay un tope global: muchas IP podrían llenar el panel de ejemplo hasta el reinicio.

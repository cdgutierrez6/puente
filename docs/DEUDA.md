# Deuda técnica y hallazgos diferidos

> **Bloqueantes para un despliegue público REAL con víctimas** (no resueltos en F0–F5). Los
> hallazgos del juez HOLÍSTICO de sistema van primero:
> - 🔴 **Relay MEDIADO no construido (último metro):** `reveal.ts` devuelve un `handleProxy`
>   identificador, no un canal. Toda org que no sea VERIFICADA_ALTA (el caso COMÚN) no puede
>   contactar a la víctima. Falta el proxy WhatsApp/Twilio. Sin esto, "conectar" depende de orgs
>   verificadas-alta u operación humana.
> - 🔴 **Purga de PII: lógica hecha, falta el CRON.** `core/privacy/purga.ts` (purgarPiiVencida +
>   revocarConsentimiento) implementa y testea la retención/revocación (Ley 1581 Art. 8), pero
>   NADIE la dispara periódicamente — falta el job/cron. Hasta cablearlo, la PII vencida no se borra sola.
> - 🔴 **Cifrado de PII en reposo** (`CasoContacto.telefono/textoOriginal`).
> - 🔴 **Rate-limit distribuido (Redis)** — el actual es en memoria por proceso, nulo en serverless.
> - 🔴 **DPA con Anthropic + minimización de PII** enviada al modelo (transferencia internacional, Ley 1581).
> - 🔴 **Operación humana** del matching (sin coordinadores reales, la app frustra).
>
> Ver docs/PLAN.md §10.bis. El resto de esta lista son mejoras por fase.


Registro de hallazgos de la review de F1 (tech-lead + seguridad + QA) que se decidió **diferir**
conscientemente, con su fase objetivo. Los hallazgos de correctitud/seguridad accionables ya se
resolvieron en F1 (idempotencia atómica, modelo de ItemDeAyuda, XFF, logs sin PII, headers,
consentimiento IA, tests de breaker/ruta/ia/concurrencia).

## Remanente de F2 (no bloquea; el núcleo de coordinación funciona)
- **UI de sugerencias de match**: `core/matching/motor.ts` está construido y probado, pero aún no
  se muestra en el panel (falta el registro de `OfertaAyuda` que lo alimente).
- **Registro self-service de organizaciones + voluntarios** y publicación de `OfertaAyuda`: hoy la
  org/coordinador demo viene del seed. Falta el flujo de alta + vetting por nivel desde la UI.
- **Estado EN_PROGRESO**: el tablero tiene la columna, pero no hay acción para mover ASIGNADO→EN_PROGRESO.

## Remanente de F3 (mapa)
- **Choropleth con polígonos PostGIS**: hoy el mapa usa centroides + círculos. Cargar polígonos
  municipales (geoBoundaries/MGN) daría un coropletas más legible. Requiere habilitar PostGIS +
  loader de ~1.122 polígonos. Enhancement, no bloqueante.
- **Subconteo silencioso**: los casos en municipios sin centroide (`lat` null) se caen del mapa.
  Backfillear centroides de todos los municipios, o exponer un conteo "sin ubicar".
- **Bucketing como alternativa a la supresión**: hoy se suprimen celdas <K; si se quiere señal de
  zonas pequeñas, bucketizar ("<5", "5–20") en vez de bajar K (ver ADR-0002).

## Remanente de F4 (índice de zona)
- **Capas estructurales sin datos**: el índice hoy solo usa `impactoEvento` (de nuestras solicitudes).
  `ipm`/`amenaza`/`exposicion` quedan en 0 hasta seedear: **DANE IPM** municipal, **SGC** (amenaza
  sísmica/SIMMA), **UNGRD** (Emergencias / Atlas de Riesgo). El motor ya acepta las capas; falta el ETL.
- **Feeds en vivo**: ingesta periódica de SGC (ArcGIS catálogo de sismos) y UNGRD (Socrata) → hoy no hay
  cron/poller. Cuando se cablee, alimentan `amenaza` y validan `impactoEvento` con reportes oficiales.
- **Recompute**: `/panel/zonas` recalcula en cada carga (aceptable para v1); mover a job/cron con cache.

## Antes de agregar métricas por zona (F3/F4)
- **Gemelo del sobre-conteo de personas (banderas de vulnerabilidad):** los flags (`ninos`,
  `embarazadas`, …) se replican en TODOS los `ItemDeAyuda` de un caso multi-necesidad. Contar
  "items con niños" sobre-cuenta personas vulnerables. Las estadísticas de vulnerables deben
  contarse a nivel de **CASO**, no de item (o mover los flags al Caso). El `numeroPersonas` ya
  se atribuyó solo al item primario; los flags aún no. No es bug hoy (nada agrega), sí antes de F3/F4.

## Antes de F3 (reveal de contacto)
- **Controles de abuso para reporte de TERCERO** (doxxing/plantado de PII): rate-limit por fuente,
  marcar `NO_VERIFICADO`, y **exigir verificación humana antes de cualquier reveal**. La `latExacta`
  del reporte de tercero es la del reportante, no la de la víctima → no tratarla como ubicación de víctima.
- **`casoId` como token de seguimiento**: si se expone `GET /caso/:id`, el UUID sería un bearer sin
  auth. Decidir un token de seguimiento separado del PK.
- El servicio de reveal (`core/privacy/contract.ts`) aún no existe: auditar deny-by-default,
  ownership por reclamo activo, auditoría inmutable y congelado por cosecha cuando se construya.

## Antes del primer despliegue público / F5 (endurecimiento)
- **Rate-limit distribuido (Redis/Upstash)**: el actual es en memoria por proceso → nulo en
  serverless/multi-instancia. Y la IP debe venir del edge de confianza, no de `x-forwarded-for` crudo.
- **CSP completa**: hoy solo `frame-ancestors 'none'`. Definir `script-src`/`style-src` reales del deploy.
- **Transferencia internacional de PII (Ley 1581)**: el `texto` libre va a Anthropic (EE. UU.).
  Firmar DPA con Anthropic y **minimizar PII enviada al modelo** (redacción antes de clasificar).
- **Retención**: barrido programado que purga/anonimiza al vencer `caducaPiiAt` (job).
- **`prisma.config.ts`**: migrar la config `package.json#prisma` (deprecada para Prisma 7).
- **Separación unit/integration** en la suite (proyecto vitest aparte) para no exigir Postgres en runs unitarios.

## Observabilidad (transversal)
- Logger estructurado con correlation id + scrubber de PII (hoy `console.*`).

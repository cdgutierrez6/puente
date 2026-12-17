# Deuda técnica y hallazgos diferidos

## Estado al 2026-12-15 (rama `feat/puente-produccion`) — léase primero

Resumen de lo cerrado y lo pendiente respecto de los bloqueantes de abajo. El texto original de
cada bloqueante se conserva como historial; esta tabla manda cuando difieren. Verificado contra el
código del árbol, no contra un despliegue real (no hay ninguno todavía: ver `docs/DEPLOY.md`).

| Bloqueante | Estado | Qué falta |
|---|---|---|
| Purga de PII sin cron | **Código cerrado**: `core/mantenimiento` + `GET /api/cron/purga` (Bearer `CRON_SECRET`, lotes reanudables), agendado en `vercel.json` (diario) | Definir `CRON_SECRET` en Vercel (Production), desplegar y ejecutarlo a mano una vez; alertar sobre su 500. Un caso "venenoso" bloquea el lote en cada corrida (el 500 es la señal; mejora: aislar el error por caso). |
| Rate-limit distribuido | **Cerrado con otra solución**: contador atómico en Postgres (`lib/ratelimit-pg.ts`), no Redis; la tabla `rate_limit` se limpia en el mismo cron | Nada bloqueante. Revisar el coste de consultas si el tráfico crece. |
| Cifrado de PII en reposo | **Código cerrado para escrituras nuevas** (verificado en `core/privacy/cifrado.ts`: AES-256-GCM, sobre `v1.<kid>.<iv>.<tag>.<ct>`, AAD `tabla.columna.<idDueño>`; lo usan `intake`, `reveal` y `relay`). Cifra `CasoContacto.{nombre,telefono,direccionExacta,textoOriginal,ubicacionCifrada}` y `RelayMessage.cuerpo`. Sin `PII_ENC_KEYS` (demo) cifrar es identidad. **Límites reales, ver "Reconciliación T0.4" abajo.** | (1) `latExacta`/`lngExacta` (Float) se siguen guardando en claro junto a `ubicacionCifrada`: retirarlos es decisión del dueño. (2) Filas legadas en claro siguen así hasta reescribirse (no hay migración de datos). (3) Herramienta de re-cifrado para poder retirar un kid (hoy retirarlo deja ilegibles sus sobres: `DEPLOY.md` §6). (4) Respaldo de las claves fuera de Vercel y prueba sobre filas reales de un despliegue. |
| DPA con Anthropic + minimización | **Pendiente (decisión del dueño)**. Mitigado: la IA solo corre con `TRIAGE_IA_AUTORIZADA=true` **y** modo distinto de demo | Firmar el DPA y minimizar PII enviada al modelo antes de poner `true`. |
| Relay: canal WhatsApp | **Pendiente** (F7, fork del dueño); canal WEB operativo | Número CO, cuenta BSP/Meta, DPA de transferencia internacional. `RELAY_WHATSAPP_ENABLED` sigue en `false`. |
| Operación humana del matching | **Pendiente** (no es código) | Coordinadores reales. |

## Reconciliación T0.4 (2026-12-15): una sola afirmación sobre el cifrado

Este documento decía a la vez "pendiente: `cifrado.ts` no existe" (tabla de arriba, escrita antes)
y "implementado" (Actualización F5). Se contrastó con el código; la afirmación vigente es esta:

| Hecho | Evidencia en el árbol |
|---|---|
| `core/privacy/cifrado.ts` **existe**: AES-256-GCM, IV aleatorio nuevo por cifrado, AAD ligado a tabla/columna/fila (un sobre copiado a otra fila no descifra), claves por `kid`. | `cifrado.ts`; pruebas `cifrado.test.ts` (roundtrip, alteración, AAD, kid desconocido, rotación) y `cifrado.integration.test.ts`. |
| Se aplica al **escribir**: `CasoContacto.{nombre,telefono,direccionExacta,textoOriginal,ubicacionCifrada}` y `RelayMessage.cuerpo`. Se descifra solo en `reveal` (tras auditar) y en el hilo del relay. | `core/intake/servicio.ts`, `core/privacy/reveal.ts`, `core/relay/servicio.ts`. |
| Sin `PII_ENC_KEYS` el cifrador es identidad (modo demo). Con claves mal formadas falla al arrancar. | `crearCifrador`, `configDesdeValores`; validación en `lib/env.ts`. |
| **NO cubierto**: (a) `latExacta`/`lngExacta` en claro (el código dice "no se retiran sin decisión del dueño"); (b) filas anteriores al cifrado, devueltas tal cual (migración perezosa, sin barrido); (c) no existe herramienta de re-cifrado (no hay código que lo haga: búsqueda sin resultados fuera de `cifrado.ts` y su prueba); (d) protege volcados y lectura por SQL, **no** el compromiso del proyecto de Vercel (quien lee las variables lee la clave). | Lectura de `intake/servicio.ts` y búsqueda en `src` y `scripts`. |

Decisión pendiente del dueño (retirar o no los Float en claro): no se toca nada. Esta sección
**corrige** el estado; no elimina ningún texto histórico. Los ADR 0003 a 0005 (estado
*Propuesto*) recogen las decisiones de arquitectura del plan 2026-12.

Lo que esta reconciliación NO verificó: que un despliegue real tenga las claves puestas ni que sus
filas estén cifradas (no hay despliegue; ver `docs/DEPLOY.md`).

## Riesgos aceptados de dependencias (`npm audit --omit=dev`, 2026-12-15)

El job `auditoria` de CI ejecuta `npm run audit:prod` (`scripts/auditar-prod.ts`): falla ante
cualquier aviso **alto o crítico** que no esté nombrado por su GHSA en `RIESGOS_ACEPTADOS`
(`scripts/auditoria-dependencias.ts`), y también si una aceptación llega a su fecha límite. No se
silencia nada a ciegas: lo aceptado se imprime en cada corrida.

| Aviso | Paquete | Estado | Plan |
|---|---|---|---|
| GHSA-7589-6fvf-x4pw (ReDoS, `Schema.TemplateLiteral`) | `effect` ≤ 3.22.0, vía `prisma` → `@prisma/config` | **Resuelto** sin salto mayor: `overrides.effect = ~3.22.6` en `package.json` (`@prisma/config@6.19.3` lo fija exacto en 3.21.0). Solo lo usa el CLI de Prisma, no el runtime de la app. | Quitar el override cuando Prisma publique un `@prisma/config` con `effect` ≥ 3.22.1. Verificar tras cada `npm ci` que `prisma generate`/`migrate deploy` sigan funcionando. |
| GHSA-mrhx-c7xc-m3w5 (memoria agotable en `$ZodArray`) | `zod` < 4.6.6 | **Aceptado hasta 2027-02-15.** El aviso describe el código de zod 4.x; Puente usa zod 3.25 con la API v3 y no importa `zod/v4`. npm lo marca igual por rango de versión y el único arreglo es el salto mayor 3→4. Mitigación: los `z.array(...)` de `src/` llevan `.max()` (comprobado por búsqueda, no por test) y Vercel limita el tamaño del cuerpo de las peticiones. | Migrar a zod 4 (cambia mensajes de error, `z.string().email()`, `errorMap`) en una rama aparte con su review; hacerlo antes de 2027-02-15 o renovar la aceptación con fundamento nuevo. |

Las `devDependencies` (vitest 2.x, etc.) no entran en `--omit=dev` y se revisan con Dependabot.

## Hallazgos de la ronda G4 (robustez de entorno / rate-limit) pendientes de otra zona

- `idempotency_key` no tiene índice por `creado_en`: el barrido por rango hace un recorrido
  completo de la tabla. Aceptable mientras la tabla sea pequeña; añadir `@@index([creadoEn])`
  (migración aditiva) si crece.
- `emailNormalizadoSchema` (`core/organizaciones/schema.ts`) no limita la longitud. El limitador
  ya resume claves largas con SHA-256 (`lib/ratelimit-claves.ts`), pero el email sin `.max(254)`
  sigue llegando hasta Argon2/consulta. Añadir `.max(254)`.

Nuevo desde la preparación de producción:

- **Despliegue**: `vercel.json` (región `iad1`, cron diario, `maxDuration` de la purga) y
  `docs/DEPLOY.md`. La región debe coincidir con la de Neon; confirmarla es una decisión abierta.
- **Carrera migración/despliegue**: Vercel y `deploy-db.yml` arrancan con el mismo *push*; no hay
  forma de que el primero espere al segundo. Se mitiga entregando los cambios de esquema en dos
  merges (migración aditiva primero). Solución de fondo: desplegar a producción desde Actions
  (`vercel deploy --prebuilt`) después de migrar, o un *deployment check*.
- **Plan de Vercel**: Hobby cubre el cron diario pero es de uso no comercial y sin acuerdo de
  tratamiento de datos; decidir el plan antes del piloto con datos reales.
- **Preview con BD aparte**: crear la rama de Neon `preview` y limitar allí las variables de
  Preview (no se ha hecho; es configuración de consola).
- **Script `db:seed:demo`**: el job E2E de `ci.yml` lo invoca y `package.json` no lo define
  (el seed existe en `prisma/seed-demo.ts`); mientras falte, ese job falla a propósito.
- **E2E**: `npm run e2e` existe pero no hay `playwright.config` ni carpeta `e2e/` en el árbol.

### Actualización F5 (calidad de pruebas y operación) — 2026-12-15

Correcciones al estado de arriba (verificadas en el árbol; la tabla anterior queda como estaba):

- **Cifrado de PII en reposo: implementado** (`core/privacy/cifrado.ts`, usado por `intake`,
  `reveal` y `relay`, con `cifrado.test.ts` y `cifrado.integration.test.ts`). Sigue pendiente la
  herramienta de re-cifrado para retirar claves y verificarlo sobre filas reales de un despliegue.
  *(Matiz T0.4: "implementado" significa escrituras nuevas; los Float `latExacta`/`lngExacta` y las
  filas legadas siguen en claro. Ver "Reconciliación T0.4".)*
- **`db:seed:demo` y `db:reset:demo` existen** en `package.json`; **E2E existe** (`playwright.config.ts`
  + `e2e/`). Las dos líneas "Nuevo desde la preparación" que decían lo contrario están obsoletas.
- **Operación**: runbook en `docs/OPERACION.md`.

Calidad de pruebas, medida (no estimada):

- 104 archivos / 1001 tests unit verdes. **Cobertura solo-unit: 62,9 % de líneas, 89,4 % de ramas**;
  falla los umbrales de líneas (70 % global, 90 % privacy/relay) **a propósito de medición**: los
  servicios que usan Postgres solo los cubre integración. Los umbrales aplican a
  `npm run test:coverage` (unit + integración, como en CI); esa corrida combinada **no se ejecutó
  en esta fase** (no se corren tests de BD aquí), así que no hay cifra combinada verificada.
- Superficie con cobertura unit baja (la cubre integración o E2E, no verificado aquí):
  `core/coordinacion/servicio` (0 %), `core/matching/sugerencias` (0 %), `core/zones/computo`
  (7 %), `core/organizaciones/{aprobacion,registro}` (8-12 %), `core/privacy/purga` (2,5 %),
  `core/relay/{cierre,seguimiento}` (0-4 %), `lib/ratelimit-pg` (0 %), `app/api/auth` (0 %,
  re-export de Auth.js). `lib/password.ts` pasó de 9 % a cubierto con `password.test.ts` (nuevo).
- **Mutation testing**: el job `mutation.yml` original **no funcionaba** (dos fallos reales):
  (1) `npx --package ...` aísla el entorno y Stryker aborta sin `typescript`; (2) el runner de
  Stryker no filtra proyectos de `vitest.workspace.ts` y arrastraba los tests de integración, que
  abortan sin BD. Arreglado con `stryker.config.json`, `vitest.mutation.config.ts` y
  `vitest.mutation.workspace.ts` + instalación `--no-save` en CI. Resultado medido sobre
  `src/core/triage`: **57,5 % de puntaje** (290 muertos, 195 sobrevivientes, 20 sin cobertura de
  506); `schema.ts` 6 % (el JSON-schema del tool no se asevera en detalle), `reglas.ts` 58 %,
  `prioridad.ts` 95 %. Es deuda de **calidad de aserciones**, no de cobertura: líneas ejecutadas
  pero cambios que ningún test detecta. Sobre `privacy`/`relay`/`permisos` (config
  final, solo tests unit, sin los módulos que solo cubre integración): **75 %** (392 muertos, 111
  sobrevivientes, 20 sin cobertura de 523). Por archivo: `consentimiento`/`geo` 100 %,
  `vigencia` 98 %, `lint-mensaje` 86 %, `permisos` 80 %, `cifrado` 73 %, **`reveal` 57 %** (el
  más débil: 58 sobrevivientes en el módulo que decide quién ve un teléfono). Con los módulos de
  BD incluidos y solo tests unit el puntaje es 48 %, por eso se excluyeron (`purga`, `relay/cierre`,
  `relay/seguimiento`, `relay/servicio`): **quedan sin medir por mutación**. Umbral `break` = 65.
- **Pendiente**: `.gitignore` no ignora `.stryker-tmp/` ni `reports/` (fuera de la zona de F5);
  `tsc` no tiene script npm (CI usa `npx tsc --noEmit`); el workflow `ci.yml` nunca se ha
  ejecutado en GitHub Actions (solo validado como YAML).

---

## Historial: bloqueantes del despliegue inicial (2026-09)

> **Bloqueantes para un despliegue público REAL con víctimas** (no resueltos en F0–F5). Los
> hallazgos del juez HOLÍSTICO de sistema van primero:
> - 🔴 **Relay MEDIADO — canal WEB CONSTRUIDO; falta el canal externo (WhatsApp).** El "último metro"
>   ya funciona por WEB (hilo tokenizado org↔víctima sin exponer teléfonos; `core/relay` + `lib/relay`),
>   cubriendo AUTO_REPORTE (la víctima sostiene su follow-token). PENDIENTE (fork del dueño, F7): el
>   adaptador WhatsApp VIVO para víctimas phone-only / TERCERO — número CO + cuenta BSP/Meta Cloud API
>   + **DPA de transferencia internacional firmado** (Ley 1581). Diseñado tras el flag
>   `RELAY_WHATSAPP_ENABLED` (hoy stub); al implementarlo, reconciliar mensajes PENDIENTE con recibos
>   del proveedor (webhook idempotente por externalId) + circuit-breaker.
> - 🔴 **Purga de PII: lógica hecha, falta el CRON.** `core/privacy/purga.ts` (purgarPiiVencida +
>   revocarConsentimiento) implementa y testea la retención/revocación (Ley 1581 Art. 8), pero
>   NADIE la dispara periódicamente — falta el job/cron. Hasta cablearlo, la PII vencida no se borra sola.
> - 🔴 **Cifrado de PII en reposo** (`CasoContacto.telefono/textoOriginal`, y `RelayMessage.cuerpo` = texto libre). *[Nota T0.4: ya implementado para escrituras nuevas en `core/privacy/cifrado.ts`; ver la sección "Reconciliación T0.4" al inicio del documento para lo que sigue abierto. Se conserva el texto como historial.]*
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
- ✅ **UI de sugerencias de match** — `/panel/sugerencias` (gateada a COORDINADOR/ADMIN).
- ✅ **Registro self-service de organizaciones + vetting** — `/ayudar/registro` → `/panel/organizaciones`
  (aprobar BASICA/VERIFICADA_ALTA · revocar). Alimenta el matching vía `OfertaAyuda`.
- ✅ **Estado EN_PROGRESO** — acción `ASIGNADO→EN_PROGRESO` cableada.

### Review de F2 (registro self-service) — hallazgos RESUELTOS (tech-lead + security + QA + llm-judge)
Tras un RECHAZO del juez (score 3.1/5) se corrigieron en la misma rama:
- 🔒 **BAC en descartar** (punto ciego del juez): `descartarItem` ignoraba `sol` → un voluntario podía
  cerrar items y liberar reclamos ajenos. Ahora enforca ownership + `puedeOperar` en la acción. Tests.
- 🔒 **`/panel/sugerencias` sin gate de rol**: se agregó `requerirCoordinacion()` (helper único que usan
  sugerencias + organizaciones) y se ocultó el link a no-coordinadores.
- 🔒 **reveal no fallaba cerrado**: una org revocada con reclamo residual seguía revelando (mediado).
  Ahora `reveal.ts` rechaza `NIVEL_INSUFICIENTE` si la org no está aprobada; y `revocarOrganizacion`
  libera los reclamos ACTIVOS en transacción (revocación con efecto operativo inmediato). Tests.
- 🔒 **Gate denylist→allowlist**: `orgAprobada` y el filtro de matching enumeran `{BASICA,VERIFICADA_ALTA}`
  (fail-closed ante un nivel nuevo del enum). Test exhaustivo sobre el enum.
- 🧱 **SSoT**: la regla "quién opera" vive en `core/organizaciones/permisos.ts` (usada por acciones y
  panel); la derivación de IP en `lib/ip.ts` (usada por las 3 rutas públicas).
- 🧪 Tests nuevos: schema/consentimiento, `permisos` (incl. invariante `undefined<n`), ruta POST
  (400/409/429/500-sin-fuga), carrera P2002 + rollback, revocación, descartar cross-org.

### Diferido / decisiones conscientes de esta review
- ⚖️ **Enumeración de emails (409 EMAIL_EN_USO)**: el auditor pedía respuesta neutra. **Decisión:**
  se MANTIENE el 409 honesto (la UX de un registro self-service necesita decir "correo ya usado"),
  mitigado por el rate-limit por IP ahora sobre fuente de confianza (`lib/ip.ts`). Tradeoff aceptado;
  revisar si se endurece el modelo de amenaza. *(Pendiente de OK del dueño.)*
- 📝 **Consentimiento Ley 1581 sin versión/alcance**: hoy solo `acuerdoDatosAceptadoEn` (timestamp).
  Falta guardar la VERSIÓN/texto de la política aceptada (Art. 9/12) y un artefacto de consentimiento
  para el User de contacto. Enhancement legal, no bloqueante del flujo.
- 🗺️ **`zonaCobertura` vacío = todo el país**: a escala (muchas orgs auto-registradas sin municipios)
  inunda de candidatos de cobertura nacional al coordinador. Decidir: ¿exigir ≥1 zona, o rankear por
  cercanía? No es bug hoy; sí a escala.
- 🧾 **Vetting sin traza de actor (repudiation / A09)**: `aprobar/revocarOrganizacion` no registran QUIÉN
  lo hizo (solo `notasLiberacion` genérico). Habilitar/cortar acceso a PII es sensible → falta `aprobadoPorId`
  /`revocadoPorId` (o tabla de auditoría). Requiere migración; diferido con ticket (la revelación de contacto
  SÍ se audita, esto no).
- ⏱️ **Micro-carrera residual en `descartarItem`**: el chequeo de ownership y la mutación ya están en la
  misma transacción y la liberación va acotada por `filtroPropiedad` (un no-privilegiado NUNCA libera
  reclamo ajeno). Queda una ventana estrechísima donde un item del pool podría cerrarse a estado terminal
  si otra org lo reclama en el instante exacto (bajo READ COMMITTED). Sin impacto de PII; endurecer con un
  guard de estado si se observa en la práctica.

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
- **Sesión: la ventana del JWT sigue abierta (hasta 10 h)**: el rol y la suspensión se leen de la BD en cada decisión bajo `/panel` y `/api/panel` (`usuario-vigente.ts`), pero el token en sí no se revoca: el logout no lo invalida y el proxy (edge) sigue dejando pasar a `/panel` con un JWT robado hasta que venza, aunque la BD luego lo deniegue. Solución de fondo (cambio de schema, decisión aparte): `tokenVersion` en `User` comparado en `usuarioVigente`, o sesiones en BD (Auth.js database strategy).

## Observabilidad (transversal)
- Logger estructurado con correlation id + scrubber de PII (hoy `console.*`).

## E2E v2 en CI (2026-12-16)
- CI corre TODOS los specs de `e2e/v2/` (proyectos `v2` y `v2-pixel-7`, Chromium) contra un segundo `next start` con `PUENTE_UI=v2` en el puerto 3100; el job pasa el directorio, así que un spec nuevo entra solo. Local (build de producción, `PUENTE_MODO=demo`, BD `puente_e2e`): 228 passed en ~3,6 min con 2 workers, sin specs separados por fallo previo. Esa parte NO se ha podido ejecutar en un runner real desde esta sesión: la primera corrida del PR es su verificación (el tiempo del runner puede ser mayor; el paso tiene `timeout-minutes: 15`).
- **Deuda: WebKit/Safari sin CI.** El proyecto `v2-iphone-13` (WebKit; `tel:` y geolocalización se comportan distinto en Safari de iPhone) es opt-in y CI instala solo Chromium. Para activarlo: `npx playwright install --with-deps webkit` en el workflow y `PUENTE_E2E_WEBKIT=1` en el paso v2. Hoy un fallo específico de Safari solo se ve en local (`PUENTE_E2E_V2=1 PUENTE_E2E_WEBKIT=1 npx playwright test --project=v2-iphone-13`).
- **Nota local**: `next start` en producción rechaza `localhost`/`127.0.0.1` en `DATABASE_URL` y exige `pgbouncer=true`; en Windows sin alias de host se usó `127.0.0.2` con `?schema=public&pgbouncer=true`. Si el Chromium de esta versión de Playwright no está descargado, `PLAYWRIGHT_CHROMIUM_EXECUTABLE` apunta a otro ya instalado.

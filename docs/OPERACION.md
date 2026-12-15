# Operación de Puente (runbook)

Guía para quien **opera** el despliegue en Vercel + Neon. Es complementaria a `docs/DEPLOY.md`
(el cómo detallado de cada consola) y a `docs/DEUDA.md` (lo que falta). Aquí: lo mínimo para
levantar, reiniciar y vigilar el sistema sin leer todo lo demás.

> **Estado de verificación.** Nada de esto se ha ejecutado contra un Vercel/Neon reales (no hay
> despliegue todavía). Lo que sí está verificado: el esquema de variables (`src/lib/env.ts`,
> con tests), los workflows (YAML válido; CI y mutación ejecutados localmente en parte) y los
> comandos de BD. Corrija este documento con lo que encuentre la primera vez.

## 1. Variables de entorno en Vercel

Fuente de verdad: `src/lib/env.ts`. Plantilla: `.env.example`. Tabla completa por entorno
(Production / Preview / Development, cuáles son *Sensitive*): `docs/DEPLOY.md` §2.

| Variable | Demo | Piloto / producción | Notas |
|---|---|---|---|
| `PUENTE_MODO` | `demo` | `piloto` o `produccion` | **Obligatoria en producción, también en demo**: sin ella el build y el arranque fallan (no hay "demo" silencioso). Debe estar definida también al **construir**, no solo al ejecutar. Preview siempre `demo`. La demo **no acepta datos reales**. |
| `DATABASE_URL` | Neon **pooled** (`-pooler`, `pgbouncer=true`) | igual | Usa la app. En producción `env.ts` **rechaza** una URL que no sea pooled (host `-pooler` o `?pgbouncer=true`) y una que apunte a localhost. |
| `DIRECT_URL` | Neon directa | **obligatoria** | La usa `prisma migrate` (pgbouncer rompe sus locks). |
| `AUTH_SECRET` | 32+ caracteres | 32+ caracteres, distinto por entorno | `openssl rand -base64 32`. |
| `CRON_SECRET` | recomendable | **obligatoria** (32+) | `openssl rand -hex 32`. Sin ella la purga responde 500. |
| `PII_ENC_KEYS` | opcional | **obligatoria** | JSON `{"k1":"<base64 de 32 bytes>"}`. Guardar copia fuera de Vercel. |
| `PII_ENC_ACTIVE_KID` | si hay `PII_ENC_KEYS` | **obligatoria** | kid con el que se cifra lo nuevo. |
| `TRIAGE_IA_AUTORIZADA` | `false` | `true`/`false` declarado | `true` exige DPA con Anthropic firmado. |
| `NEXT_PUBLIC_TILES_URL` | opcional | recomendable | Plantilla https `{z}/{x}/{y}` del proveedor de teselas del mapa. Si falta, se usa el default de `src/app/(public)/mapa/page.tsx`. Su origen **debe** coincidir con `ORIGEN_TILES` de `src/lib/csp.ts`, o el navegador bloquea las teselas y el mapa queda en blanco. |
| `NEXT_PUBLIC_TILES_ATTRIBUTION` | opcional | si el proveedor lo exige | Texto de atribución. |
| `DEMO_COORD_PASSWORD` | para sembrar el demo (12+) | **no usar** | Sin valor fijo en el repo. |

Las `NEXT_PUBLIC_*` se incrustan **en el build**: cambiarlas exige redesplegar, no solo guardar.

Para CI y pruebas locales (no son de Vercel): `DATABASE_URL_TEST` (BD exclusiva de tests de
integración; su nombre debe contener `test`, la guarda aborta si no), `DATABASE_URL_E2E` (BD
exclusiva del E2E; su nombre debe contener `e2e`; ver §4) y `DIRECT_URL`.

### 1.1 Primer despliegue en Vercel: secuencia exacta

Hágalo en este orden; cada paso tiene su verificación y no se pasa al siguiente sin ella. Es el
camino para el **primer** despliegue sobre una BD vacía (modo `demo`). Nada de esto se ha
ejecutado contra consolas reales: corrija el documento con lo que encuentre.

1. **Crear Neon y sus ramas.**
   - Proyecto Neon en la región que coincida con `regions` de `vercel.json` (`gru1` ↔ `aws-sa-east-1`).
   - Rama `main` (producción, vacía) y rama `preview` (vacía, aparte). Nunca apunte Preview a la de producción.
   - Copie de cada rama **dos** cadenas: *pooled* (host `-pooler`) y *directa* (sin `-pooler`).
   - Verificación: `psql "<directa>" -c "select 1"` responde.
2. **Variables en Vercel** (Settings → Environment Variables; tabla de §1 y `docs/DEPLOY.md` §2).
   - Production: `PUENTE_MODO=demo`, `DATABASE_URL` (pooled), `DIRECT_URL` (directa), `AUTH_SECRET`,
     `CRON_SECRET`, `TRIAGE_IA_AUTORIZADA=false`, `RELAY_WHATSAPP_ENABLED=false`, y las
     `NEXT_PUBLIC_TILES_*` si hay proveedor de teselas (se incrustan en el build).
   - Preview: lo mismo con las cadenas de la rama `preview`, `AUTH_SECRET` **distinto** y `PUENTE_MODO=demo`.
   - Verificación: ninguna variable de Production repite valor en Preview; `PUENTE_MODO` existe en
     ambos (sin ella el build falla a propósito).
3. **Migrar ANTES de promover.** Con la BD vacía todavía no hay tráfico, así que se hace a mano:
   `Actions → Deploy DB → Run workflow` (rama `master`) y aprobar el Environment `production`
   (secreto `DIRECT_URL`). Alternativa desde su equipo, con la conexión **directa** (no la guarde en
   archivos): `DATABASE_URL=<directa> DIRECT_URL=<directa> npx prisma migrate deploy`.
   - Verificación: el job termina verde; `select count(*) from _prisma_migrations` devuelve el
     número de carpetas de `prisma/migrations/`.
   - Después, una sola vez: `npm run seed:geo` y `npm run seed:zonas` (misma conexión directa en `DATABASE_URL`).
4. **Sembrar el demo** (solo modo `demo`): con `DATABASE_URL` = la **directa** de Production,
   `SEED_DEMO=1 DEMO_COORD_PASSWORD=<12+ caracteres> npm run db:seed:demo`. Anote la contraseña
   en su gestor, no en el repo. Retire `SEED_DEMO` si la dejó en Vercel.
   - Verificación: el comando imprime `Demo sembrado: N casos...`.
5. **Desplegar.** Merge a `master` (o *Redeploy* si el proyecto ya está importado). El build
   corre `npm run vercel-build` con `NODE_ENV=production`: valida el entorno completo.
   - Verificación: el build termina verde; si falla con "Configuración de entorno inválida", el
     mensaje nombra la variable (nunca el valor).
6. **Verificar el despliegue.**
   - `GET /api/salud` → `200`, `db: ok`, `modo: demo`.
   - `/` muestra el banner de demo; `/mapa` pinta teselas (si queda en blanco: `NEXT_PUBLIC_TILES_URL`
     contra `ORIGEN_TILES` de `src/lib/csp.ts`).
   - Ingresar como coordinador de ejemplo y abrir el panel.
   - Ejecutar el cron una vez a mano (§ cron de `docs/DEPLOY.md`) y comprobar `fallos: []`.

**La carrera migración/despliegue y cómo cerrarla.** Tras el primer despliegue, un *push* a
`master` que cambie el esquema dispara a la vez Vercel y `Deploy DB`; Vercel no espera. Hoy se
mitiga con **dos merges** (migración aditiva primero). Hay dos formas de cerrarla del todo; elegir
una es decisión del dueño y **ninguna está implementada**:

- *A. Migrar dentro del build, solo en producción.* Cambiar el comando de build a
  `prisma generate && (if [ "$VERCEL_ENV" = "production" ]; then prisma migrate deploy; fi) && next build`
  (necesita `DIRECT_URL` disponible en el build de Production). La migración corre antes de que
  el despliegue nuevo se promueva, y los previews no migran nada. Se pierde la aprobación humana de
  `Deploy DB`; y siguen siendo obligatorias las migraciones aditivas (el código viejo sigue
  sirviendo mientras tanto). Exige actualizar `src/__tests__/vercel-config.test.ts`, que hoy
  impone lo contrario.
- *B. Job previo con verificación de despliegue.* Mantener `Deploy DB` y activar en Vercel
  *Deployment Checks* exigiendo ese check de GitHub antes de promover a producción. Conserva la
  aprobación humana. No verificado: confirmar en la documentación vigente de Vercel que el check
  soporta workflows disparados por el mismo *push*.

## 2. Orden de despliegue (la migración va ANTES)

1. Merge a `master` con CI verde.
2. Si hay cambios en `prisma/`: `Deploy DB` (`.github/workflows/deploy-db.yml`) corre con
   aprobación humana del Environment `production`. Vercel **no espera** a ese job: arrancan juntos.
3. Por eso un cambio de esquema se entrega en **dos merges**: (1) migración aditiva, esperar a que
   `Deploy DB` termine en verde; (2) el código que la usa. Nunca al revés.
4. Verificar `GET /api/salud` → `200` con `db: ok` y el `modo` esperado.

Rollback de código: *Instant Rollback* en Vercel (seguro porque las migraciones son aditivas).
Rollback de datos: restauración a punto en el tiempo de Neon, último recurso.

## 3. Reiniciar la demo

La demo acumula casos que crean los visitantes. Para dejarla como nueva (solo en modo `demo`; el
seed se bloquea solo en piloto/producción):

```bash
# Desde su equipo, con DATABASE_URL = la conexión DIRECTA de la BD de demo.
DEMO_COORD_PASSWORD=<12+ caracteres> npm run db:reset:demo
# Si el entorno es de producción de Vercel además: SEED_DEMO=1 (retirarla después).
```

`db:reset:demo` borra lo que dejaron los visitantes y resiembra. Es idempotente. No lo ejecute
contra una base que haya recibido casos reales: no distingue (por eso piloto usa una BD nueva).

## 4. CI/CD: qué corre y dónde

| Workflow | Cuándo | Qué hace |
|---|---|---|
| `ci.yml` › `auditoria` | push/PR | `npm audit --omit=dev --audit-level=high` |
| `ci.yml` › `calidad` | push/PR | migrate deploy, `prisma migrate diff` (schema = migraciones), `npm run lint`, `npx tsc --noEmit`, `next build`, `npm run test:coverage` (unit **e** integración con umbrales) |
| `ci.yml` › `e2e` | push/PR | build real + seed demo + `npm run e2e` (Playwright + axe) sin `ANTHROPIC_API_KEY` |
| `deploy-db.yml` | push a master que toca `prisma/` | migraciones de producción con aprobación |
| `mutation.yml` | nocturno / manual | Stryker sobre `privacy`, `relay`, `permisos` (informativo, no bloquea PR) |

`DIRECT_URL` y `DATABASE_URL_TEST` están definidas en el job `calidad` (migrar y tests de
integración); el job `e2e` solo necesita `DATABASE_URL`/`DIRECT_URL`.

### BD del E2E (separada de la de integración)

Los tests de integración truncan y siembran su BD; el E2E necesita el seed demo intacto. En CI
ya son bases distintas (servicios Postgres separados: `puente_test` en `calidad`, `puente_e2e` en
`e2e`). **En local** se separan con `DATABASE_URL_E2E`:

1. Cree la base (el nombre debe contener `e2e`):
   `docker exec <contenedor-postgres> createdb -U puente puente_e2e` (o `createdb puente_e2e`).
2. Defina `DATABASE_URL_E2E=postgresql://puente:puente@localhost:5440/puente_e2e?schema=public`.
3. Prepárela (migrar y sembrar el demo; el seed lee `DATABASE_URL`/`DIRECT_URL`):
   ```bash
   DATABASE_URL="$DATABASE_URL_E2E" DIRECT_URL="$DATABASE_URL_E2E" npx prisma migrate deploy
   DATABASE_URL="$DATABASE_URL_E2E" DIRECT_URL="$DATABASE_URL_E2E" DEMO_COORD_PASSWORD=<12+ caracteres> npm run db:seed:demo
   ```
   En PowerShell: `$env:DATABASE_URL=$env:DATABASE_URL_E2E; $env:DIRECT_URL=$env:DATABASE_URL_E2E; ...`.
4. `npm run build` y `npm run e2e`: `playwright.config.ts` arranca `next start` con esa base. Si
   `DATABASE_URL_E2E` no está definida se conserva el flujo anterior (usa `DATABASE_URL`).
   Ojo: `next build` y `next start` corren con `NODE_ENV=production`, así que ahí `env.ts` exige
   `PUENTE_MODO`, rechaza `localhost` y exige una URL **pooled**. Para una BD local use un alias de
   host (como `db.e2e.internal` en el job de CI, vía `hosts`) y añada `&pgbouncer=true` a la URL
   que usa la app (la de migrar/sembrar no lo necesita).

### Cobertura y mutación: qué mide cada una (y sus límites)

- **Cobertura** (`vitest.config.ts`): solo lógica de servidor (`core`, `lib`, `api`, `proxy`).
  Umbrales: 70 % líneas global, 60 % ramas; `core/privacy` y `core/relay` 90 %/80 %. **Solo se
  cumplen sumando unit + integración** (`npm run test:coverage`). Correr solo `--project unit`
  da ~63 % de líneas y falla los umbrales: es esperado, porque servicios que hablan con Postgres
  (`coordinacion`, `intake`, `matching`, `purga`, `ratelimit-pg`) solo los ejercita el proyecto de
  integración.
- **Mutación** (`stryker.config.json`): usa `vitest.mutation.config.ts` (solo tests unit).
  Excluye `purga`, `relay/cierre`, `relay/seguimiento` y `relay/servicio` porque solo los cubre
  integración (con tests unit saldrían 0 % y ocultarían la señal): esos módulos **no tienen medición
  de mutación**. Último resultado local: 75 % (umbral `break` 65); el más débil es
  `core/privacy/reveal.ts` (57 %).
  Local: `npm i --no-save --no-package-lock --ignore-scripts @stryker-mutator/core@10.1.1
  @stryker-mutator/vitest-runner@10.1.1` y luego `npx stryker run`.
  **No** usar `npx --package ...`: aísla el entorno y falla por no encontrar `typescript`.

## 5. Qué falta para piloto y producción

Detalle y estado actualizado en `docs/DEUDA.md`. Lo que **no es código** y bloquea recibir casos
reales:

1. **DPA con Anthropic** firmado y minimización de PII antes de poner `TRIAGE_IA_AUTORIZADA=true`
   (hasta entonces el triage usa reglas; es válido operar así).
2. **WhatsApp (F7)**: número CO, cuenta BSP/Meta y DPA de transferencia internacional.
   `RELAY_WHATSAPP_ENABLED` sigue en `false`; el canal web funciona.
3. **Operación humana**: coordinadores reales que atiendan los casos. Sin ellos la app frustra a
   quien pide ayuda.
4. Plan de Vercel/Neon con acuerdo de tratamiento de datos, BD nueva para el piloto (no reutilizar
   la de demo), dominio propio con HTTPS, `CRON_SECRET` + alerta sobre el 500 del cron.
5. Checklist completo de promoción: `docs/DEPLOY.md` §7.

## 6. Diagnóstico rápido

| Síntoma | Mirar |
|---|---|
| El proceso no arranca | El mensaje de `env.ts` nombra la variable que falta o es inválida (nunca el valor). |
| Mapa en blanco | `NEXT_PUBLIC_TILES_URL` con origen distinto de `ORIGEN_TILES` (CSP lo bloquea); consola del navegador. |
| `/api/salud` 503 | BD inalcanzable: `DATABASE_URL`, región Vercel vs Neon. |
| Cron 500 | `CRON_SECRET` ausente/corto o una purga falla (logs, campo `restantes`). |
| CI rojo en `Verificar que schema.prisma coincide` | Se cambió el schema sin migración. |
| CI rojo en cobertura | Un umbral de `vitest.config.ts`; el log dice cuál. No bajarlo para ponerlo en verde. |

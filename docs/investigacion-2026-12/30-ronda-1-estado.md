# Ronda 1 — estado al cierre (rama feat/puente-v2)

Fecha: 2026-12-15. Escrito por el integrador de la Ola 2. Es literal: lo que no corrió, dice que no corrió.

## Qué se construyó (solo añadido, nada borrado)

| Tarea | Qué entró | Estado |
|---|---|---|
| T0.3 | `.github/workflows/ci.yml` (job `ci-ok`, sonar, dependency-review), `scorecard.yml`, `sonar-project.properties` | parcial: nunca corrió en Actions con estos cambios |
| T0.5 | `README.md` (es) y `README.en.md` (en), con tabla "funciona hoy / no existe todavía" | parcial |
| T1.3 | `src/components/shell-v2/*` (cabecera, barra de emergencia, barra inferior, apariencia, navegación) y `src/app/(public)/layout.tsx` tras `PUENTE_UI` | parcial |
| T1.4 | Invariantes de diseño en `src/__tests__/diseno/*` (emojis y jerga, rojo solo emergencia, contraste, patrocinio fuera de SOS) | completo |
| T3.2 | Geografía mundial aditiva: migración M1 (+ `down.sql`), `src/core/geo/*`, `scripts/seed-geo-mundial.ts` | parcial: nada corrió contra BD |
| T4.2 | `.github/workflows/release.yml` (imagen a GHCR, firma, release en borrador) | parcial: sin tag de prueba |
| T4.4 | `scripts/sandbox.ts`, `docker-compose.sandbox.yml`, `docs/SANDBOX.md` | parcial: nunca se levantó |
| T4.6 | `scripts/smoke-despliegue.ts` + su test | parcial: no se ejecutó contra una instancia |

## Arreglos de integración hechos en esta pasada

1. `scripts/sandbox.ts`: `tsc` fallaba (`NODE_ENV` obligatorio en `ProcessEnv` por el augment de Next). Se introdujo el tipo `EntornoPlano` y un cast único al llamar a `spawnSync`.
2. `src/test/invariantes/demo-escrituras.test.ts`: la acción `src/components/shell-v2/acciones.ts` no estaba clasificada. Se añadió al INVENTARIO como EXENTA (solo guarda tema/contraste en cookie con valor de lista cerrada; no persiste nada del visitante). No se tocó ningún test existente salvo añadir esa entrada.
3. `scripts/sandbox.test.ts` (nuevo, 10 tests) y `scripts/*.test.ts` añadido al proyecto `unit` de `vitest.workspace.ts`. Cubre `verificarComposeSandbox`, `construirEntornoCompose`, `parsearArgumentos`, `generarSecretos`.
4. `src/__tests__/readme.test.ts` (nuevo, 7 tests): enlaces relativos de ambos README existen, declaran que nadie atiende SOS y el 123, y no usan promesas prohibidas (una frase entre comillas se considera mención, no promesa).

## Verificado y con qué comando

| Comprobación | Comando | Resultado |
|---|---|---|
| Schema Prisma | `npx prisma validate` (con URLs ficticias) y `npx prisma generate` | válido, cliente generado |
| Tipos | `npx next typegen` y `npx tsc --noEmit` | 0 errores |
| Lint | `npx eslint .` | 0 errores, 12 warnings (`src/components/ui/Boton.tsx`, variables `_v/_t/...` sin usar) |
| Unit | `npx vitest run --project unit` | 140 archivos aprobados; 1519 tests más los 17 añadidos (sandbox y readme) pasan |
| Build | `PUENTE_MODO=demo DATABASE_URL=...db.build.invalid... npx next build` | compila; 23 páginas. Registra errores "Can't reach database server" durante el prerender, esperados con host inexistente |

## NO verificado

- **Docker Desktop no arrancó en esta máquina** (`docker info` queda colgado incluso tras lanzarlo). Por eso no corrieron:
  - `npx vitest run --project integration --no-file-parallelism` (incluye `src/core/geo/__tests__/geo.integration.test.ts`).
  - Aplicar la migración M1, ejecutar `down.sql` y reaplicar; `scripts/seed-geo-mundial.ts`.
  - **E2E v1 de Playwright contra el build de producción: 0 de N ejecutados** (necesitan Postgres `puente_e2e`). No hay cifra de pasan/fallan; no se afirma nada.
  - `scripts/sandbox.ts iniciar|reiniciar|destruir`.
  - `scripts/smoke-despliegue.ts` contra una instancia.
- E2E y axe de v2 (`e2e/v2/shell.spec.ts`, con `PUENTE_E2E_V2=1`): no corrieron. Contraste de tema oscuro y alto contraste, y comportamiento de `<details>` con foco/Escape: sin verificar en navegador.
- Workflows de GitHub (`ci.yml`, `release.yml`, `scorecard.yml`): no se ejecutaron; solo revisión de sintaxis por lectura.
- Que el diagrama mermaid del README se renderice en GitHub; que DEPLOY-EN-UN-CLIC y AUTOALOJAMIENTO funcionen de punta a punta.
- No se tocó ninguna URL de Neon ni de Vercel. No se instalaron dependencias.

## Pendiente (por dueño)

**Decisiones de Cristian**
- D15: crear proyecto en SonarCloud y secreto `SONAR_TOKEN`; confirmar `sonar.organization` y `sonar.projectKey`.
- Marcar `ci-ok` como check requerido en master y develop.
- Perfil de GitHub Sponsors sigue en borrador: al publicarlo, quitar la frase "si el enlace aún no abre" de ambos README.
- Emojis en v1 de persona afectada (`Confirmacion.tsx`, `FormularioSolicitud.tsx`, `MensajeCampo.tsx`): propuesta de sustituirlos por SVG de `src/components/ui`; no se tocaron (regla #6.0). La lista `EMOJIS_V1_CONOCIDOS` es un trinquete.
- Relajar `Caso.codMpio` (D8, requiere 3 confirmaciones) y retirar `zonaCoberturaCodMpio[]`: sin cambios.
- Si se quiere el 123 fijo (sticky) en todas las rutas: decisión de producto; hoy la barra es "siempre presente y primera en el DOM".
- arm64 en release; paquetes GHCR nacen privados, hacerlos públicos.

**Tareas siguientes**
- T1.1/T1.3: unificar `data-ui="v2"` (layout raíz) con `data-puente-ui` (contrato de `e2e/support/ui-version.ts`); hoy el `test.fixme` de `e2e/v2/arranque.spec.ts` sigue abierto.
- Fusión de bandas demo+simulacro (informe 10 §4.2): no hecha; exige editar `DemoBanner` o el layout raíz.
- `src/app/(auth)/layout.tsx` y `src/app/seguimiento/layout.tsx` siguen con `BandasPublicas` (v1): con v2 no llevan el shell nuevo.
- Barra inferior en `/` y `/sos`: decidir en T2.1/T5.2.
- Cada página nueva (T2.2, T2.3, T2.4, T5.2) añade UNA línea en `shell-v2/navegacion.ts`; el patrocinio nunca en rutas de ayuda.
- T3.2 / mapa: `src/core/zones/mapa.ts` sigue agrupando por `codMpio` sin roll-up K=5; conectar `agregarConRollup`. `Caso.geoUnidadId` solo lo rellena el seed: asignarlo en el intake.
- T3.1: el ETL de GeoNames debe adoptar la fila manual de Colombia (nivel 0).
- T4.1: el Dockerfile no se ha construido; de él dependen release, sandbox y smoke.
- T4.6: job de CI con `docker compose -f docker-compose.prod.yml up --wait` + `smoke-despliegue.ts`; script npm `smoke`.
- T0.4: `docs/DEUDA.md` afirma que CI nunca corrió en Actions; es falso (hay corridas verdes en feat/puente-produccion).
- T0.5/T0.3: badges reales (CI, licencia, Scorecard) tras la primera corrida.
- T4.7: la revisión formal (tech-lead, security-auditor, QA y llm-judge) de sandbox, release y shell v2 no se ha hecho; los autores aplicaron el criterio a mano.
- Revisar con security-auditor que la protección CSRF de Next para la acción `fijarApariencia` baste tras el proxy de producción.
- Incoherencia sin tocar: `src/components/ui/clases.ts` usa el fallback `#1d4ed8` para `--color-accion` y el token real es `#0b5563`.

## Oportunidades de mejora

1. Levantar Docker (o una BD de CI) y correr integración + E2E antes de commitear: hoy la Ronda 1 está verificada solo hasta unit, tipos, lint y build.
2. Un test que cruce las filas "No existe todavía" del README con `src/content/estado-piloto.ts` y `docs/DEUDA.md`, para que no se desactualicen.
3. Renombrar pares de archivos que solo difieren en mayúsculas (ya hubo una colisión `apariencia.ts`/`Apariencia.tsx`) y añadir un test que lo prohíba.

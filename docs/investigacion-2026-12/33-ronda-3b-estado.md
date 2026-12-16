# Ronda 3b - estado (cierre de integración de la Ola B+C+D)

Rama `feat/puente-v2`. Sin commit (lo hace el orquestador). Docker no disponible.

## Qué hay en el árbol de trabajo (sin commitear)

- Modo demo sin persistencia: cambios en `src/core/intake/demo.ts`, `src/components/solicitar/*`, `src/components/solicitar-v2/enviar.ts`, con tests (`servicio.demo.pii.test.ts`, `route.demo.test.ts`, `cero-pii.integration.test.ts` ajustado).
- `/sos`: `CompartirUbicacion.tsx`, `textos.ts`, enlace de dictado (`dictar-enlace.test.ts`, `compartir-ubicacion.test.ts`).
- Navegación v2: `rutas-de-ayuda.ts` con test, ajustes en `BarraInferior`, `CabeceraV2`, `MenuPlegable`, `navegacion.ts`.
- `/recursos` y su test; `content/hoja-de-ruta.ts`; ADR 0007 (cambios visibles de la ronda 3).
- Invariantes de diseño ampliados (`src/__tests__/diseno/*`), `playwright.config.ts` y comentario en `ci.yml`.
- No se tocó `prisma/schema.prisma` ni migraciones. No se añadieron dependencias (ninguna reportada como necesaria).

## Verificado

| Qué | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc --noEmit` | 0 errores |
| Lint | `npx eslint .` | 0 errores, 13 warnings (`_`/`_v`... sin usar; 12 en `ui/Boton.tsx`, 1 en `solicitar/__tests__/sin-guardar.test.ts`) |
| Unit | `npx vitest run --project unit` | 204 archivos, 2955 pasan, 1 skipped, 0 fallos |
| Build | `npx next build` con `PUENTE_MODO=demo`, `DATABASE_URL`/`DIRECT_URL` a `db.build.invalid` | OK; aparecen `/sos`, `/sos/atrapado*`, `/sos/cerca`, `/recursos/[amenaza]`, `/recursos/prepara-tu-telefono` |

## NO verificado

- Integración (`--project integration`): no hay BD de tests (Docker no disponible).
- E2E Playwright: no se corrió; selectores y textos de los specs nuevos son estimación.
- `prisma validate`/`generate`: no aplican, schema sin cambios.
- axe, contraste, 320-1920 px, navegador real, foco, geolocalización denegada, red caída.
- Sin service worker: `/sos/atrapado` no sigue funcionando sin red al navegar (hueco mayor, juez 14).

## Pendientes

- Specs E2E `alertas.spec.ts` y `wizard-amenaza.spec.ts` (de ronda 3).
- Limpiar los 13 warnings de eslint (no bloquean).
- Migración M3 y pruebas de integración cuando haya Docker.
- DECISION PENDIENTE: ninguna nueva en esta pasada.

# Ronda 2 (Olas B+C+D): estado de cierre

Fecha: 2026-12-15. Rama `feat/puente-v2`. Sin Docker: integración y E2E NO corrieron.

## Qué se construyó
- T2.5: rutas nuevas en `src/lib/sitio.ts`, sitemap y `e2e/support/navegacion.ts` (`RUTAS_NUEVAS_R2`).
- T3.4: selector de lugar (`src/components/lugar/`: combobox accesible, select nativo, prefill como pregunta, `useGeoPais`).
- T3.6: asistente de solicitud v2 (`src/components/solicitar-v2/`, tras `PUENTE_UI=v2`); en demo no hace POST.
- T3.7: seguimiento v2 (`src/components/seguimiento-v2/`) y conmutador mapa/lista.
- T5.4: `SimulacroDemo.tsx` para `/sos` en demo (con test de fuente nuevo).
- T3.8 y T5.5: specs E2E `e2e/v2/victima.spec.ts` y `e2e/v2/sos.spec.ts` (escritos, sin correr).

## Arreglos del integrador
- `useGeoPais.ts`: dos errores de lint `react-hooks/set-state-in-effect`. El resultado se guarda con la clave de su petición y "cargando" se deriva; el comportamiento es el mismo.
- `rojo-solo-emergencia.test.ts`: `AvisoPeligro.tsx` añadido a la lista blanca (es riesgo para la vida y lleva el 123).
- `diseno/utiles.ts`: `esRojo` contaba blanco y grises como rojo (matiz 0); ahora los excluye. Falso positivo con `#ffffff` del asistente. El test sigue detectando rojos reales.
- Nuevo `src/components/sos/__tests__/simulacro-demo.test.ts`: sin fetch/almacenamiento/geolocalización/`tel:`, sin promesas ni patrocinio, rango de `moverPaso`.

## Verificado (y con qué)
- `npx tsc --noEmit`: sin errores.
- `npx eslint .`: 0 errores; 12 avisos preexistentes en `ui/Boton.tsx`.
- `npx vitest run --project unit`: 171 archivos, 1945 pruebas (más las 14 nuevas del simulacro), todas verdes.
- `PUENTE_MODO=demo DATABASE_URL=...db.build.invalid... npx next build`: compila y genera las 30 páginas. Durante el prerender se registra "Can't reach database server" desde `src/core/incidentes/activo.ts` (el build no tiene BD); no rompe el build.
- Sin cambios en `prisma/schema.prisma`: no se corrió `prisma generate`/`validate`.

## NO verificado
- Integración (`--project integration`): requiere BD de tests (Docker no disponible).
- E2E (`victima.spec.ts`, `sos.spec.ts`, WebKit/Chromium móvil): sin BD ni navegadores; selectores son hipótesis leídas del código.
- Visual, 320 px, contraste, teclado y lector de pantalla del asistente, selector, seguimiento y simulacro.
- Medición del caso simple (<= 45 s con 5 personas).

## Pendientes y decisiones (nada se borró)
1. DECISION PENDIENTE: en demo el formulario v1 de `/solicitar` aún crea un caso de ejemplo (TTL 24 h). El invariante 1 pide que no cree nada; el asistente v2 sí cumple. Decide Cristian si v1 también deja de crearlo.
2. `public/geo/manifiesto.json` está sin publicar: sin los JSON reales `/api/geo/CO` falla y el paso 1 del asistente muestra "No se pudo cargar la lista". El prefill por cercanía no tiene datos (sin centroides).
3. `SimulacroDemo` no está montado en `/sos` ni exportado en `src/components/sos/index.ts`. Su paso 1 fija el 123; fuera de Colombia habría que pasar el número por props.
4. `RUTAS_NUEVAS_R2` no está en `RUTAS_PUBLICAS` de `e2e/support/matriz.ts` (invariantes-demo exige aviso de demo y 123 en cada ruta); y el menú v2 (`shell-v2/navegacion.ts`) no las lista.
5. Playwright: faltan proyectos WebKit (iPhone 13) y Chromium móvil (Pixel 7) para `v2/sos.spec.ts`; instalar con `npx playwright install webkit`.
6. Copy: `PRIORIDAD_HUMANA` ("Alta - se atenderá lo antes posible") roza una promesa de tiempo; revisar con copywriter-senior. El consentimiento y las claves de localStorage están duplicados entre v1 y `solicitar-v2`.
7. 'Actualizar mi ubicación' en seguimiento no se implementó; el rechazo del servidor en respuestas rápidas no muestra la causa.
8. Falta la pasada de review (tech-lead, seguridad, QA, llm-judge) de estas piezas.

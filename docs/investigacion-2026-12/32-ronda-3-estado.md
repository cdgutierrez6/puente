# Ronda 3 - estado (cierre de integración)

Rama `feat/puente-v2`. Sin commit (lo hace el orquestador). Docker no estaba disponible.

## Qué se construyó (Ola B+C+D)

- T10.3 catálogo de amenazas (`src/content/amenazas.ts`) con tests.
- T10.9 contenido de la persona atrapada: consejos (borrador y provisional), tarjeta de 5 líneas, plantillas SMS, chips.
- T10.14 guías de consejos en borrador por amenaza (sismo, inundación, deslizamiento, incendio forestal, tsunami, volcán) y fallback IFRC.
- T10.10 `/sos/atrapado` (+ `/ubicacion`, `/dictar`) y `src/components/sos-atrapado`.
- T10.12 `/sos/cerca` (quien está fuera y ayuda a alguien atrapado) y `src/components/sos-cerca`.
- T10.13 `/recursos/prepara-tu-telefono` y la tarjeta `public/tarjeta-atrapado.svg`.
- T10.15 `/recursos` con selector de amenaza y `/recursos/[amenaza]`.
- T10.25 rutas registradas en `sitio.ts`, navegación v2 y matriz E2E.
- T10.26 specs E2E nuevos (parcial: faltan `alertas.spec.ts` y `wizard-amenaza.spec.ts`).

## Arreglos de integración hechos en esta pasada

1. `src/components/solicitar/Confirmacion.tsx`: eslint falló (`no-html-link-for-pages`) porque ahora existen rutas bajo `/recursos/`. Se cambió `<a href="/recursos">` por `<Link>`. Mismo destino, mismo texto.
2. `src/__tests__/diseno/superficies.ts`: se añadieron `sos-atrapado`, `sos-cerca` y las 4 páginas nuevas de SOS a las superficies protegidas, al conjunto de páginas de emergencia (sin patrocinio) y a las carpetas v2. Solo se añadió.
3. `src/__tests__/diseno/rojo-solo-emergencia.test.ts`: al cubrir `sos-atrapado`, el invariante del rojo marcó `LlamarPrimero.tsx`. Es el botón de llamada al número local, la misma función que `LineaEmergencia.tsx`; se añadió a la lista blanca con su razón. El invariante sigue activo para todo lo demás.

## Verificado (comando, resultado)

| Qué | Comando | Resultado |
|---|---|---|
| Tipos | `npx next typegen` + `npx tsc --noEmit` | 0 errores |
| Lint | `npx eslint .` | 0 errores, 12 warnings previos (`_v`, `_t`... en `ui/Boton.tsx`) |
| Unit | `npx vitest run --project unit` | 198 archivos, 2726 pasan, 1 skipped, 4 todo, 0 fallos |
| Build | `npx next build` con `PUENTE_MODO=demo` y `DATABASE_URL` a `db.build.invalid` | OK; 36 páginas; aparecen `/sos/atrapado`, `/sos/atrapado/ubicacion`, `/sos/atrapado/dictar`, `/sos/cerca`, `/recursos/[amenaza]`, `/recursos/prepara-tu-telefono` |

El build imprime un `PrismaClientInitializationError` por `db.build.invalid`: es esperado (no hay BD en build) y la página lo maneja; el build termina bien.

## NO verificado

- Integración (`--project integration`): Docker no disponible, no se corrió.
- E2E Playwright (incluidos los 4 specs nuevos de `e2e/v2/`): no se corrió; los selectores y textos son una estimación.
- axe, contraste, 320-1920 px, render en navegador real, foco, geolocalización denegada, red caída.
- Sin service worker: `/sos/atrapado` no funciona sin red al navegar a otra pantalla. Es el mayor hueco funcional (juez 14). La pantalla lo dice.
- Ninguna migración ni `schema.prisma` tocados en esta ronda (M3 pendiente, se prueba con BD).
- No se instaló ninguna dependencia (ninguna tarea la pidió).

## Pendientes y decisiones (para Cristian)

Seguridad vital / contenido:
- Todo consejo está en BORRADOR salvo la tarjeta mínima del atrapado (UNGRD págs. 40-41, provisional). Faltan firmas humanas (contenido, idioma, fuentes, legal, USAR/Bomberos, médico).
- Abrir el PDF de la UNGRD y confirmar "evita gritar" en la tarjeta; si no está, sale esa línea y se regenera la imagen (`-u`).
- "Golpea tres veces cada pocos minutos" quedó fuera: es de la Cruz Roja Americana. Decidir si se agrega `redcross.org` a la lista blanca.
- Aviso de gas (juez 14, punto 3) sigue como borrador; falta bloqueo `EXPERTO_USAR` en `tipos.ts`.
- "Por el agua" y "Lodo, tierra o nieve" ocultan la tarjeta mínima (lectura conservadora); confirmar.
- Los consejos de inundación y las fuentes de EE. UU. van con ámbito global (la UI avisa "no es guía oficial de tu país").

Cableado pendiente:
- `CONSEJOS_REGISTRADOS` y `FUENTES` (resolver.ts / fuentes.ts) siguen vacíos: hay que sumar `CONSEJOS_ATRAPADO`, `CONSEJOS_AYUDAR_A_ATRAPADO`, `FUENTES_ATRAPADO`, `CONSEJOS_BORRADOR_V1`, `FUENTES_GUIAS_V1` (y editar el test que exige `FUENTES` vacío). Aun cableados, no se muestran sin firma.
- Mover `FRASES_INMOVILIDAD_PROHIBIDAS` a `FRASES_PROHIBIDAS`; reescribir en T10.21 "llegará" (lo detecta la lista negra).
- Permitir "N95" en el lint de números de T10.4 o aceptar la redacción actual.
- `promesas.test.ts` debe recorrer `TODOS_LOS_TEXTOS_ATRAPADO` (el test `paginas.test.ts` ya aplica la misma lista).
- Botón A3 "Ayudar a que me encuentren" (T10.11) y Wake Lock de A4 no están.
- `DEPARTAMENTOS_PACIFICO` duplica `REGIONES_PACIFICO` de tsunami.ts (una sola fuente de verdad pendiente); ambos sobre-cubren por usar departamentos.
- Al aplicar M3a: los tests "ninguna propuesta existe ya en TIPOS_INCIDENTE" y "esperan M3a" se pondrán rojos a propósito; hay que vaciar `TIPOS_AMENAZA_PROPUESTOS` y reetiquetar incendio/inundación.
- `PLAZO_REVERIFICACION_DIAS` es null (D-A6): al fijarlo se activa el test de caducidad.
- DIMAR e IDIGER no están en la lista blanca de dominios: decisión editorial.

Producto:
- `/apoyar` no está en el menú v2 (tests lo prohíben); se enlaza desde portada, pie o `/para-empresas`.
- `/alertas` no existe (T10.19); debe devolver 404 mientras `ALERTAS_EXTERNAS=off`.
- Indexación de `/buscar-persona`, `/recursos/[amenaza]` y `/recursos/prepara-tu-telefono`: hoy no se indexan.
- Selector de municipio (T5.3) pendiente en `/sos/atrapado`; hoy campo libre.
- CI: instalar `npx playwright install webkit chromium` y definir `PUENTE_E2E_V2=1` para los proyectos móviles.
- Faltan `alertas.spec.ts` y `wizard-amenaza.spec.ts` (dependen de T10.19 y T10.20).
- Falta aviso de apoyo psicosocial para quien espera y alternativa para personas sordas.
- La tabla GSM-7 de `armarSmsAlguienAtrapado` no está verificada contra 3GPP TS 23.038.

## Invariantes del juez

Cubiertos por tests unitarios en verde: rojo solo en emergencia, promesas prohibidas, sin patrocinio en páginas de emergencia (ahora incluye las 4 nuevas), fuente única, privacidad del caso. Demo sin persistencia: tests `route.demo` en verde (la prueba con BD real, `cero-pii.integration`, no corrió).

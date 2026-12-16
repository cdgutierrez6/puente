# 20 - Plan maestro de construccion de Puente

Fecha: 2026-12-15. Autor: fusion de los informes 01-07 (investigacion) y 10-12 (diseno). Metodo: `senior-project-planner` (iteraciones y RFC-tareas) + `arquitecto-senior` (limites, contencion de archivos, ADR).

**Alcance de este documento.** Es un plan, no codigo. Se leyo la estructura real del repo (rutas, e2e, workflows, ADR existentes, `vercel.json`, `package.json`), no cada archivo. Las cifras externas heredan las marcas NO VERIFICADO de los informes 01-07. Los plazos son estimaciones mias: dependen de las horas por semana que Cristian pueda dar (pregunta D14) y se recalibran con ese dato.

---

## 0. Vision y tesis

Puente tiene dos funciones que se tratan con calendarios distintos:

1. **Herramienta util en catastrofes**: capa de coordinacion de casos con privacidad por diseno (K=5, retencion corta), organizacion por zona, ciclo de vida auditable, pensada para conexion pobre. Se conecta a los buscadores de personas existentes en lugar de competir con ellos (informe 01).
2. **Vitrina de ingenieria e impacto social** que consiga patrocinadores en GitHub Sponsors (tiers vigentes 3/10/25 USD), deje que empresas la prueben en minutos y sea facil de difundir.

El pedido "completo desde ya" se cumple en **tres capas** (informe 12):

| Capa | Que es | Depende de | Cuando |
|---|---|---|---|
| A. Construido | Web, PWA, selects mundiales, UI nueva, SOS (nivel 0 abierto; niveles 1 y 2 construidos pero apagados) | Codigo | ~16-20 semanas (estimacion) |
| B. Probable | Demo publica segura, sandbox, despliegue en un clic, auto-alojamiento, /apoyar, /para-empresas | Codigo | ~4-8 semanas (estimacion), en paralelo con A |
| C. Operando | Atencion real de victimas por coordinadores y organizaciones | Personas, convenios, abogado, DPA | Por zona, con gates. No es codigo |

**Principio rector: el nivel que se anuncia es siempre el nivel que existe.** Hoy nadie atiende alertas SOS (DEUDA.md, OPERACION.md). Un boton de panico que nadie atiende es el mayor riesgo de dano del proyecto. Por eso el SOS se construye completo pero se abre por niveles detras de un interruptor.

### Niveles del SOS
- **N0 (abierto desde I5)**: primero "Llamar al numero local de emergencias", compartir ubicacion con una persona de confianza, codigo de ubicacion dictable (Plus Code). No hay servidor ni promesa.
- **N1 (apagado hasta Gate 3)**: cola prioritaria en `/panel/sos` con coordinador de turno. Interruptor `SOS_ATENCION` (fail-safe `SIN_TURNO`).
- **N2 (apagado hasta Gate 3)**: derivacion a la organizacion de la zona (promocion humana a Caso + Item).

### Gates (cada uno es una lista de hechos; si falla una casilla, se retrocede)
| Gate | Significa | Condiciones (todas) |
|---|---|---|
| G0 | Demo publica segura | CI verde en Actions; cero PII real (test); banda "demo" visible; SECURITY.md; /apoyar con advertencia; axe 0 serious/critical; revision en paralelo + llm-judge aprobada |
| G1 | Sandbox y auto-alojamiento | `docker compose` levanta en maquina limpia con el smoke test; Deploy to Vercel documentado; guia "Evalua en 1 hora" cronometrada por una persona externa |
| G2 | Piloto en una zona | Organizacion aliada firmada; coordinadores nombrados; abogado revisa base juridica; DPA/ToS de Vercel, Neon y Anthropic verificados; Vercel Pro; entidad legal decidida; MFA y sesiones cerradas |
| G3 | SOS N1/N2 abierto | SLA medido en simulacro de 2 horas; protocolo de escalado (15/30/60 min) ensayado; `SOS_ATENCION=ACTIVA` solo con turno; transparencia publica de alertas sin atender |

---

## 1. Reglas de construccion (se aplican a TODAS las tareas)

- **REGLA #6.0 - solo anadir.** Ningun task borra ni reduce rutas, contratos de API, componentes o tests. Todo cambio visual entra tras la bandera `PUENTE_UI` (v1 por defecto, v2 opcional). Retirar v1, relajar `Caso.codMpio`, cambiar licencia MIT o cambiar el manifest/promesa PWA son **DECISIONES PENDIENTES de Cristian (3 confirmaciones en intercambios distintos)** y no estan en este plan como trabajo.
- **REGLA #9 - mantenible.** Una fuente de verdad por dato; funciones puras testeadas; invariantes fragiles = tests que rompen el build (lista en seccion 6); comentarios del porque; ADR por decision cara. Cada tarea cierra con documentacion actualizada en el mismo commit.
- **Do No Harm.** Ninguna superficie promete rescate, tiempos ni "ayuda en camino". El numero de emergencia va primero. Ninguna pantalla de SOS, solicitud o seguimiento contiene patrocinio ni enlaces de donacion.
- **Patrocinio honesto.** Cero cifras, testimonios, logos o "impacto" inventados. Todo numero tiene fuente verificable o se rotula "ejemplo". Se separa explicitamente "apoyar el software" de "donar a damnificados".
- **Idioma.** Contenido en espanol; identificadores como estan en el repo.

### Definition of Done comun (se hereda; las tareas solo agregan lo especifico)
1. `npm run lint`, `npm run typecheck`, `test:unit` y `test:integration` verdes. Se recuentan las cifras (hoy se citan 1149 / 146 / 242; recontar antes de publicar cualquier numero).
2. E2E existentes de v1 verdes sin editar sus expectativas. Los E2E v2 viven en un proyecto Playwright aparte.
3. axe: 0 violaciones serious/critical en cada ruta nueva, en 320, 390 y 1280 px, claro y oscuro.
4. Sin desborde horizontal de 320 a 1920 (matriz existente de `e2e/support/matriz.ts`).
5. Presupuesto propuesto (se mide primero en T0.1 y se ajusta): JS inicial <=100 KB gz en rutas criticas (/, /sos, /solicitar), fuentes <=150 KB, Lighthouse movil Accesibilidad >=95; Rendimiento y LCP se fijan tras la linea base (no se prometen umbrales sin medir).
6. Sin dependencia nueva sin justificacion escrita en la tarea; las dependencias se instalan en serie (ver 3.2).
7. Tarea que toca schema: migracion aditiva, reversible, con test de invariante; es T2 y pasa por `/sdd`.

---

## 2. Resolucion de tensiones entre los informes

| Tension | Resolucion |
|---|---|
| 02 define flujo SOS en 4 pantallas; 10 lo reduce a 2 toques con consentimiento escrito junto al boton | Se adopta el de 2 toques **sujeto a** la revision del abogado sobre el consentimiento y a un test de comprension con 5 personas. Si falla, se vuelve al flujo de 02. |
| 05 pone el contrato `/api/v1` primero; 12 pone lo visible (demo, patrocinio) primero | Dos carriles en paralelo con archivos disjuntos: carril Vitrina (I0-I2, I4) y carril Plataforma (I3, I5-I8). |
| 11 propone dos proyectos Vercel + dos Neon; 07 quiere demo de bajo costo | Demo publica en un proyecto; real/piloto en otro cuando exista G2. Hasta G2 no hay datos reales, asi que un solo proyecto basta. La marca de despliegue (T8.6) se construye antes de que exista el segundo. |
| 03 propone GeoNames mundial; Caso solo acepta `codMpio` Colombia | Fase 1: selector mundial alimenta SOS y demo; Caso sigue solo Colombia. Relajar `codMpio` = decision D8 (recomendacion: no en el piloto). |
| 10 renombra "mis reclamos" y toca el panel | Solo etiquetas visibles nuevas bajo v2; los nombres accesibles que fijan los E2E ('Tomar caso', 'Ver contacto', 'Mas acciones') no cambian. |
| /ayudar dice "Puente nunca te pedira dinero" y /apoyar pide apoyo | Se reconcilia el texto en T2.2: la frase se acota a "Puente nunca te pide dinero a ti como persona afectada o voluntaria; el apoyo al software es opcional y esta en /apoyar", y se revisa con abogado. Es un cambio de copy, no de funcionalidad. |
| DEUDA.md se contradice sobre el cifrado | T0.4 lo reconcilia leyendo `cifrado.ts` y deja una sola afirmacion verificada por test. |

---

## 3. Mapa de trabajo

### 3.1 Iteraciones (resumen)

| It. | Nombre | Semana (estim.) | Valor visible | Gate | Eje |
|---|---|---|---|---|---|
| I0 | Confianza y linea base | 1-2 | Repo con aspecto de proyecto serio: SECURITY, CONTRIBUTING, CI, README v1, linea base de capturas y peso | - | PATROCINIO |
| I1 | Sistema de diseno v2 | 2-4 | Nueva identidad visual, cabecera, barra inferior, modo oscuro y alto contraste (tras bandera) | - | UI |
| I2 | Vitrina y demo | 3-6 | Portada de vitrina, /apoyar, /para-empresas, /hoja-de-ruta, /transparencia, demo guiada de 90 s, Open Graph | **G0** | PATROCINIO |
| I3 | Pedir ayuda sin escribir | 4-8 | Selects de pais/region/municipio, wizard de 6 pasos, fichas con iconos | - | UI + geografia |
| I4 | Probar y desplegar | 5-9 | Docker compose, Deploy to Vercel, sandbox, imagen GHCR con SBOM, guia "Evalua en 1 hora" | **G1** | PATROCINIO |
| I5 | Seguridad vital N0 y numeros de emergencia | 6-10 | /sos con "Llamar al 123" primero, compartir, Plus Code; numeros versionados | - | SOS |
| I6 | Contrato API v1 y PWA offline-first | 8-13 | `/api/v1` con OpenAPI, instalable, cola offline, TWA Android | - | Plataforma |
| I7 | i18n y legal | 10-14 | Politica y terminos, consentimiento versionado, ingles en superficies publicas | - | Plataforma |
| I8 | SOS N1/N2 y panel | 13-20 | Cola /panel/sos, MFA, restyle del panel (todo apagado hasta G3) | **G2/G3 condicionados a personas** | SOS |
| I9 | Lanzamiento | 18-22 | GIF/video, README final, post listo para aprobar, dossiers de programas, review final | - | PATROCINIO |

Las iteraciones se solapan **solo** cuando sus archivos son disjuntos (ver 3.2). I0, I1 y la ETL de geografia (T3.1) arrancan juntas.

### 3.2 Reglas de contencion de archivos (el repo es uno solo, sin worktrees)

Archivos "calientes" con **un unico dueno por iteracion**. Ninguna otra tarea paralela los toca; si necesita un cambio, lo pide al dueno o espera.

| Archivo / zona | Dueno por iteracion | Nota |
|---|---|---|
| `src/app/globals.css`, `src/app/layout.tsx` | T1.1 (I1); luego T7.2 (I7) | tokens y fuentes; luego i18n |
| `src/app/(public)/layout.tsx` | T1.3 | shell v2 |
| `src/lib/sitio.ts`, `src/app/sitemap.ts`, `e2e/support/navegacion.ts` | T2.5 (I2), T5.6 (I5) | registro de rutas, una tarea al cierre |
| `prisma/schema.prisma` + `prisma/migrations/**` | **cola de migraciones**: M1 T3.2 (geo), M2 T7.4 (consentimiento+metricas), M3 T8.2 (SOS) | nunca dos a la vez; cada una es T2 `/sdd` |
| `src/lib/env.ts` | T1.6 (PUENTE_UI), T8.3 (SOS_*), T8.6 (marca) | en serie; todo en `env.ts` (fail-fast, una fuente) |
| `src/proxy.ts` | T7.2 | unico cambio; test de nonce y /panel |
| `package.json` / `package-lock.json` | **Un solo carril de dependencias**: se instala en serie, un commit por dependencia, nunca dentro de una tarea paralela | cada tarea declara su dependencia; el orquestador la instala antes |
| `README.md` | T0.5, luego T9.2 | el resto de las tareas escribe en `docs/` |
| `playwright.config.ts`, `e2e/support/*` | T1.6 | los E2E v2 de otras tareas solo agregan archivos en `e2e/v2/` |
| `vercel.json`, `next.config.ts` | T4.1 (standalone, additive), T2.7 (cron demo) | en serie |
| `CHANGELOG.md` | T0.2, T0.6, T9.5 | resto lo alimenta con fragmentos en `docs/changelog.d/` si se quiere |

Todas las demas tareas se limitan a **directorios nuevos propios**. La columna "Archivos" de cada tarea es la promesa de disjuncion.

---

## 4. Tareas por iteracion

Convencion: `Skills` = skills senior que la tarea invoca de verdad (`Skill(skill="...")`). `Riesgo`: B/M/A. "Dep" = dependencias duras. Cada tarea hereda la DoD de la seccion 1.

### I0 - Confianza y linea base (semanas 1-2) - Eje PATROCINIO

Objetivo: que el repo, visto desde afuera, inspire confianza (Vercel OSS, GitHub SOSF y Digital Public Goods exigen estas senales; informe 07).

**T0.1 Linea base visual y de peso.** Capturas de v1 en 320x568, 390x844 y 1280x800 (claro y, si existe, oscuro), Lighthouse movil de `/`, `/solicitar`, `/mapa`, `/recursos`, tamano de JS y fuentes. Archivos: `docs/investigacion-2026-12/baseline/**`, `scripts/baseline-visual.ts` (nuevos). Dep: ninguna. Skills: `ux-senior`, `performance-engineer`. Aceptacion: 12 capturas versionadas; tabla de metricas; los umbrales de la DoD punto 5 se ajustan con estos datos. Riesgo: B. (El informe 10 se escribio sin ver la app renderizada; esta tarea cierra esa brecha antes de aprobar el rediseno.)

**T0.2 Archivos de comunidad.** `SECURITY.md` (contacto de reporte, alcance, plazos honestos), `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md` (como correr tests, tareas "good first issue"), `GOVERNANCE.md` (mantenedor unico declarado, ruta de sucesion), `CHANGELOG.md` inicial, `.github/ISSUE_TEMPLATE/**`, `.github/PULL_REQUEST_TEMPLATE.md`; test `src/__tests__/comunidad.test.ts` que falla si falta alguno. Dep: ninguna. Skills: `technical-writer`, `senior-security-auditor`. Aceptacion: archivos presentes; test verde; GitHub "Community standards" sin faltantes (verificable por Cristian en el repo). Riesgo: B.

**T0.3 CI endurecido y badges.** Revisar `ci.yml` (nunca se ejecuto en Actions segun DEUDA.md): job de e2e, cache, permisos minimos, acciones fijadas por SHA; `scorecard.yml`; `sonar-project.properties` (token y cuenta: decision D15); badges reales (CI, licencia, Scorecard). Archivos: `.github/workflows/ci.yml` (solo anadir jobs), `.github/workflows/scorecard.yml`, `sonar-project.properties`. Dep: D1 (merge) conviene primero. Skills: `devops-cloud-senior`, `senior-security-auditor`. Aceptacion: primera ejecucion verde en Actions en un PR de prueba; badges apuntan a ejecuciones reales (no estaticos inventados). Riesgo: M (primera ejecucion real puede mostrar fallos latentes).

**T0.4 Reconciliar deuda y ADR.** Corregir la contradiccion de DEUDA.md sobre cifrado leyendo `cifrado.ts`; anadir ADR `0003-sos-puerta-de-entrada`, `0004-geografia-mundial-aditiva`, `0005-despliegues-separados-y-api-v1` (borradores del informe 11 seccion 10, estado "propuesto"). Archivos: `docs/DEUDA.md` (solo corregir y anadir), `docs/adr/0003..0005`. Dep: ninguna. Skills: `arquitecto-senior`, `technical-writer`. Aceptacion: DEUDA.md sin afirmaciones contradictorias (revisadas contra codigo); ADR con contexto, opciones, decision, consecuencias y disparador de revision. Riesgo: B.

**T0.5 README ejemplar v1 (ES y EN).** Que es y que NO es, tabla "funciona hoy / no existe todavia" (incluye "nadie atiende SOS hoy"), inicio rapido, arquitectura en un diagrama, seguridad, como apoyar (enlace a Sponsors, sin widgets). Sin GIF aun (llega en T9.1). Archivos: `README.md`, `README.en.md`. Dep: T0.2. Skills: `technical-writer`, `copywriter-senior`. Aceptacion: todo numero tiene fuente o dice "ejemplo"; enlaces verificados por un test de enlaces internos; ninguna afirmacion de impacto. Riesgo: B.

**T0.6 Release v0.2.0.** Version, CHANGELOG, SBOM (generado en T4.2; aqui solo el tag y notas). Dep: D1, T0.2, T0.3. Archivos: `package.json` (version solamente), `CHANGELOG.md`. Skills: `tech-lead-senior`. Aceptacion: tag y notas publicadas por Cristian. Riesgo: B.

**Review gate I0** (tech-lead + security + qa en paralelo, luego llm-judge) sobre el diff documental/CI.

### I1 - Sistema de diseno v2 (semanas 2-4) - Eje UI

Direccion (informe 10): rojo solo para "riesgo para la vida" (SOS, 123, error critico); marca azul-verdoso `#0B5563` sobre papel calido `#FBF8F3`; tipografia Lexend + Source Sans 3 autoalojadas (o una sola familia si la medicion en 2G sale mal); iconos SVG propios; modo oscuro y alto contraste. **Depende de D7 (color/tipografia).** Mientras D7 no se resuelva, solo se pueden hacer T1.2 y T1.5.

**T1.1 Tokens, temas y fuentes.** Bloque aditivo `@theme` (papel/accion/emergencia), temas oscuro y alto contraste, `next/font`. Archivos: `src/app/globals.css`, `src/app/layout.tsx`. Dep: D7, T0.1. Skills: `ui-ux-pro-max`, `frontend-senior`, `web-design-pro-2026`. Aceptacion: v1 sin cambios visuales con la bandera en v1 (comparacion de capturas contra T0.1); contrastes medidos por test (texto 16,3:1, marca 8,4:1, emergencia 6,6:1 segun informe 10; el test los recalcula); fuentes <=150 KB. Riesgo: M (toca la raiz del layout).

**T1.2 Iconos y componentes base.** ~24 SVG en linea y componentes (`Boton`, `Ficha`, `Paso`, `BarraPasos`, `Campo`, `Aviso`). Sin dependencia nueva. Archivos: `src/components/ui/**`. Dep: ninguna. Skills: `ui-ux-pro-max`, `frontend-senior`. Aceptacion: tests de componente; objetivos tactiles >=44 px; nombres accesibles; Storybook no se anade. Riesgo: B.

**T1.3 Shell v2.** Cabecera con menu por 4 publicos (persona afectada, voluntaria, organizacion, apoyo/empresa), barra inferior movil, `BarraEmergencia` (mismo texto y `tel:` que `SafetyBanner`), fusion de bandas demo/simulacro, selector de Apariencia (cookie). Archivos: `src/components/shell-v2/**`, `src/app/(public)/layout.tsx`. Dep: T1.1, T1.2, T1.6. Skills: `ux-senior`, `ui-ux-pro-max`, `frontend-senior`. Aceptacion: con v1, el layout actual intacto; con v2, "Saltar al contenido" y el 123 siempre visibles; foco visible; E2E de navegacion v2. Riesgo: M.

**T1.4 Invariantes de diseno como build roja.** Lista negra de emojis y jerga en superficies de persona afectada, contraste de tokens, "rojo solo en emergencia", "sin enlaces de patrocinio dentro de /sos, /solicitar, /seguimiento". Archivos: `src/__tests__/diseno/**`. Dep: T1.1. Skills: `senior-qa-engineer`. Aceptacion: cada invariante tiene un test que **falla** si se viola (se demuestra con un caso negativo). Riesgo: B.

**T1.5 Glosario y lista de jerga.** Ampliar `glosario.ts` (k-anonimato, hilo mediado, token...) y lista de palabras prohibidas; microcopy antes/despues del informe 10. Archivos: `src/content/glosario.ts`, `src/content/__tests__/**`. Dep: ninguna. Skills: `copywriter-senior`, `ux-senior`. Aceptacion: test de que todo termino marcado tiene definicion; lectura de nivel de comprension revisada por una persona no tecnica. Riesgo: B.

**T1.6 Bandera `PUENTE_UI` y proyecto E2E v2.** `src/lib/ui-version.ts` lee la bandera desde `env.ts` (unico dueno de esa variable); proyecto Playwright `v2` con su servidor. Archivos: `src/lib/env.ts` (solo anadir variable), `src/lib/ui-version.ts`, `playwright.config.ts`, `e2e/v2/**`, `e2e/support/*` (solo anadir). Dep: ninguna (va primero de I1). Skills: `senior-qa-engineer`, `backend-senior`. Aceptacion: por defecto v1; los 242 E2E existentes corren sin cambios; un E2E v2 minimo pasa. Riesgo: M.

### I2 - Vitrina y demo (semanas 3-6) - Eje PATROCINIO - cierra Gate 0

Portada doble con el mismo codigo: `PUENTE_MODO=demo` muestra la vitrina ("Probar la demo (60 s)", "Apoyar en GitHub Sponsors", "Para empresas") con el 123 siempre visible arriba; `piloto`/`produccion` muestran persona afectada primero. `immersive-landing` solo en el heroe de la vitrina como arquetipo C (SVG/CSS, sin video ni WebGL), con scroll reversible y alternativa estatica (decision del informe 10: la velocidad y la accesibilidad pesan mas que el efecto; no aplica a SOS, formulario ni panel). Skills de la iteracion: `web-design-pro-2026` (front door), `immersive-landing`, `ux-senior`, `ui-ux-pro-max`, `frontend-senior`, `po-senior`, `growth-strategist-senior`, `copywriter-senior`.

**T2.1 Portada vitrina y heroe SVG ("el puente que se completa").** Archivos: `src/app/(public)/page.tsx`, `src/components/vitrina/**`. Dep: T1.3. Aceptacion: LCP medido y comparado con T0.1; alternativa estatica con `prefers-reduced-motion`; el 123 visible sin scroll en 320 px; en modo piloto/produccion la portada de persona afectada se mantiene (test); axe 0. Riesgo: M.

**T2.2 /apoyar y libro de fondos.** Pagina solo con enlace externo a `https://github.com/sponsors/cdgutierrez6` (sin widgets ni formulario de pago; la CSP los bloquearia), tiers 3/10/25 conservados, propuesta de monto libre y tier Organizacion (precio = D9), meta publica con destino de fondos, **libro de fondos** como `data/fondos.csv` versionado en git y un test que verifica coherencia entre CSV y pagina. Advertencia permanente: "apoyar el software no es donar a damnificados". Reconciliacion de la frase de /ayudar. Archivos: `src/app/(public)/apoyar/**`, `src/content/apoyo.ts`, `data/fondos.csv`, `src/app/(public)/ayudar/page.tsx` (solo la frase, ver seccion 2). Dep: T1.3, D9 (precios, costo real, destino de fondos). Skills: `saas-monetization-expert`, `copywriter-senior`, `ux-senior`, `frontend-senior`; el texto legal lo revisa `legal-advisor` (referencia) y luego el abogado (D6). Aceptacion: ninguna cifra sin fuente (la meta usa el costo real que entregue Cristian; sin costo real, la barra de meta no se muestra); test de que /apoyar no contiene `<form>` ni recursos de terceros; test de invariante "sin enlaces de patrocinio" en rutas de emergencia. Riesgo: M (confianza y confusion con donar a damnificados).

**T2.3 /para-empresas.** Casos de uso por sector **rotulados como hipotesis, no clientes**; "Evalua en 1 hora" (T4.5 provee la guia), sandbox, auto-alojamiento, seguridad (enlaza a SECURITY.md y /confianza), canal de contacto (D9). Archivos: `src/app/(public)/para-empresas/**`, `src/content/empresas.ts`. Dep: T1.3. Skills: `growth-strategist-senior`, `copywriter-senior`, `po-senior`. Aceptacion: sin logos ni testimonios; test que prohibe esas cadenas; el patrocinio no ofrece acceso a casos (texto explicito). Riesgo: B.

**T2.4 /hoja-de-ruta y /transparencia.** Hoja de ruta publica con estado real (hecho / en curso / no existe); /transparencia con metricas honestas ("no medido aun" es respuesta valida) y, cuando exista SOS N1, alertas sin atender. Archivos: `src/app/(public)/hoja-de-ruta/**`, `src/app/(public)/transparencia/**`, `src/content/hoja-de-ruta.ts`. Dep: T1.3. Skills: `po-senior`, `technical-writer`. Aceptacion: cada item enlaza issue o ADR; test de que ningun item "hecho" carece de enlace a evidencia. Riesgo: B.

**T2.5 Registro de rutas.** Alta de `/apoyar`, `/para-empresas`, `/hoja-de-ruta`, `/transparencia` en `sitio.ts`, `sitemap.ts` y la lista de rutas publicas de E2E. Archivos: `src/lib/sitio.ts`, `src/app/sitemap.ts`, `e2e/support/navegacion.ts`, `src/lib/__tests__/sitio.test.ts` (solo anadir casos). Dep: T2.2, T2.3, T2.4. Skills: `frontend-senior`, `senior-qa-engineer`. Aceptacion: `paginas.test.ts` y `sitio.test.ts` verdes; sitemap incluye las rutas; el estandar de metadatos de cada pagina (titulo, descripcion, canonical). Riesgo: B.

**T2.6 Open Graph por ruta y manifest enriquecido.** Variantes de `opengraph-image.tsx` por ruta; `manifest.ts` con `screenshots` y `shortcuts` (no anade service worker: **no cambia la promesa del manifest**, ver D4). Archivos: `src/app/opengraph-image.tsx`, `src/app/manifest.ts`, `public/og/**`. Dep: T1.1. Skills: `web-design-pro-2026`, `seo-technical-nextjs` (segunda opinion si esta instalada), `ui-ux-pro-max`. Aceptacion: validacion de OG en un test que lee las metas; imagenes <=300 KB; `sitio.test.ts` ajustado si cambia la marca. Riesgo: B.

**T2.7 Demo pulida y recorrido de 90 s.** Pagina `/demo` ya existe: se extiende (no se reemplaza) con recorrido guiado, boton "Entrar al panel de ejemplo" **solo en modo demo** (404 con test fuera de demo), cron de reinicio nocturno de los datos sinteticos, cada pantalla rotulada "datos de ejemplo". Primeros 30 segundos: criterio de comprension probado con 5 personas (no-codigo, ver seccion 9). Archivos: `src/app/(public)/demo/**`, `src/core/demo/**`, `src/app/api/cron/reinicio-demo/route.ts`, `vercel.json` (cron). Dep: T1.3. Skills: `ux-senior`, `backend-senior`, `senior-security-auditor`. Aceptacion: test de cero PII real en la base de demo; `e2e/publico/invariantes-demo.spec.ts` sigue verde; el cron respeta el limite de Hobby (diario) o se declara el limite; la ruta de panel de ejemplo devuelve 404 fuera de demo. Riesgo: M.

**T2.8 Analitica propia sin cookies (condicionada a D10).** Contadores agregados de eventos (clic en CTA, fin de recorrido) sin identificadores ni terceros. **Requiere migracion** (cola M2). Archivos: `src/core/metricas/**`, `src/app/api/metricas/evento/route.ts`, migracion M2. Dep: D10, T0.4. Skills: `backend-senior`, `senior-security-auditor`, `analytics-measurement-senior`. Aceptacion: ningun dato personal ni IP persistidos (test); la CSP no cambia; sin consentimiento de cookies porque no hay cookies. Si D10 es "no", la tarea se descarta y se miden solo las metricas de GitHub. Riesgo: M.

**T2.9 Gate 0.** Revision en paralelo (`tech-lead-senior` + `senior-security-auditor` + `senior-qa-engineer`) -> `llm-judge`; checklist WCAG 2.2 AA; Lighthouse contra linea base; prueba de comprension. Aceptacion: veredicto sin bloqueantes. Riesgo: B.

### I3 - Pedir ayuda sin escribir y geografia (semanas 4-8) - Eje UI + datos

**T3.1 ETL geografico.** `scripts/geo/**`: baja un snapshot fijado de GeoNames (CC BY 4.0; confirmado en informe 03, **a re-verificar en la fuente**), genera matriz de cobertura por pais y nivel, mide tamanos reales, aplica gate de calidad (7 dimensiones del informe 03). Colombia sigue saliendo de DANE DIVIPOLA. Sin tocar la base. Dep: ninguna. Skills: `data-engineer`, `backend-senior`. Aceptacion: matriz de cobertura generada y publicada; tamanos reales medidos (los del informe son estimaciones); licencia y atribucion por fila; no se promete "todo el mundo" antes de ver la matriz. Riesgo: M (calidad desigual de GeoNames).

**T3.2 Schema geografico aditivo (M1).** `geo_fuente_release`, `geo_unidad` (jerarquica, id estable, `validoHasta` en vez de borrar, `legacyCodDane` 1:1 con `Municipio`), `geo_unidad_nombre`, `organizacion_cobertura`; una sola columna nullable `Caso.geoUnidadId`. **No se relaja `codMpio`** (D8). Archivos: `prisma/schema.prisma`, `prisma/migrations/**`, `src/core/geo/**`, `scripts/seed-geo-mundial.ts`. Dep: T3.1, T0.4. Skills: `arquitecto-senior`, `backend-senior`, `senior-security-auditor`, `database-design` (referencia). Aceptacion: migracion reversible; test de invariante `Municipio <-> GeoUnidad` (todos los DANE presentes, 1:1); `/api/municipios` responde igual (test de contrato existente); K=5 se conserva con roll-up al padre. Via `/sdd` (T2). Riesgo: A.

**T3.3 Lectura geografica.** Endpoint de solo lectura, JSON estatico versionado con shards por ADM1 cuando un pais supera ~1.500 filas, cacheable. Archivos: `src/app/api/geo/**`, `src/core/geo/lectura/**`, `public/geo/**`. Dep: T3.2. Skills: `backend-senior`, `performance-engineer`. Aceptacion: Colombia <=~30 KB crudo (informe 03, verificar); cabeceras de cache; rate-limit; sin peticiones externas desde el cliente (la geocodificacion externa esta prohibida para coordenadas SOS). Riesgo: B.

**T3.4 `SelectorLugar`.** Select nativo <=~50 opciones, combobox accesible con filtro si hay mas, "No encuentro mi lugar" siempre, prefill por ubicacion resuelto **localmente**. Reutiliza la logica de `ComboboxMunicipio` existente (no se borra). Archivos: `src/components/lugar/**`. Dep: T1.2, contrato de T3.3 (puede desarrollarse contra un mock). Skills: `frontend-senior`, `ux-senior`, `senior-qa-engineer`. Aceptacion: pruebas de tildes, teclado, lector de pantalla (NVDA/TalkBack, manual) y 320 px; sin escribir obligatorio. Riesgo: M.

**T3.5 `componerTexto` puro.** Funcion que genera el `texto` que exige el contrato actual a partir de las selecciones. Archivos: `src/components/solicitar-v2/componerTexto.ts` y su test. Dep: ninguna (lee el contrato existente). Skills: `backend-senior`, `senior-qa-engineer`. Aceptacion: test de equivalencia con `ATAJOS`; test que demuestra que **nunca** produce un telefono (el servidor rechaza con 422); test que verifica que la prioridad del triaje por reglas no empeora para las mismas necesidades. Riesgo: M.

**T3.6 Wizard de 6 pasos.** Pais, region, municipio -> fichas de categoria con icono (mapeo 1:1 con `CategoriaNecesidad`) -> contadores de personas y casillas de vulnerabilidad -> ubicacion de un toque -> revision -> enviar. Mismo `POST /api/solicitudes`. Enlace "Escribir en vez de elegir" abre el formulario v1. Solo Colombia envia hasta que D8 cambie. Archivos: `src/components/solicitar-v2/**`, `src/app/(public)/solicitar/page.tsx` (conmuta por `PUENTE_UI`). Dep: T3.4, T3.5, T1.3. Skills: `ux-senior`, `frontend-senior`, `ui-ux-pro-max`. Aceptacion: flujo completo en <=45 s y <=3 pantallas efectivas para un caso simple (se mide con 5 personas); sin teclear obligatorio salvo telefono si el usuario quiere dejarlo; sin jerga; fuera de Colombia informa el numero de emergencia local y deja contacto de organizaciones sin crear Caso. Riesgo: M.

**T3.7 Confirmacion, seguimiento y mapa v2.** Respuestas rapidas por botones en el seguimiento; mapa con vista Lista por defecto en conexion lenta y conmutador Mapa/Lista. Archivos: `src/components/seguimiento-v2/**`, `src/app/seguimiento/[token]/page.tsx`, `src/app/(public)/mapa/page.tsx`. Dep: T3.6. Skills: `frontend-senior`, `ux-senior`. Aceptacion: K=5 intacto (tests de `mapa-calidad.spec.ts` verdes); estados sin "ayuda en camino". Riesgo: M.

**T3.8 E2E v2 de persona afectada.** `e2e/v2/victima.spec.ts` equivalente al de v1, axe en 320/390/1280. Dep: T3.6. Skills: `senior-qa-engineer`. Riesgo: B.

**Review gate I3** (3 en paralelo -> llm-judge). El schema pasa ademas por `/sdd` completo.

### I4 - Probar y desplegar (semanas 5-9) - Eje PATROCINIO - cierra Gate 1

**T4.1 Contenedor y docker compose de produccion.** `Dockerfile` multi-stage, `docker-compose.prod.yml` (app + Postgres), `.dockerignore`; salida `standalone` de Next solo si los docs de Next 16 en `node_modules/next/dist/docs/` lo respaldan (AGENTS.md avisa que difiere). Archivos: `Dockerfile`, `docker-compose.prod.yml`, `.dockerignore`, `next.config.ts` (solo anadir), `docs/AUTOALOJAMIENTO.md`. Dep: ninguna. Skills: `devops-cloud-senior`, `devops-hostinger-senior`, `senior-security-auditor`. Aceptacion: arranque en maquina limpia con `docker compose up`; usuario no-root; sin secretos en la imagen; healthcheck. Riesgo: M.

**T4.2 Imagen en GHCR con SBOM.** Workflow de release: build, SBOM, firma si es viable, publicacion. Archivos: `.github/workflows/release.yml`. Dep: T4.1, T0.3. Skills: `devops-cloud-senior`. Aceptacion: etiqueta de release dispara imagen; SBOM adjunto; permisos minimos; acciones por SHA. Riesgo: M.

**T4.3 Deploy to Vercel y variables.** `.env.example` con **solo nombres** de variables y descripcion (nunca valores), boton Deploy to Vercel con las variables listadas, guia de Neon. Archivos: `.env.example`, `docs/DEPLOY-EN-UN-CLIC.md`, `docs/DEPLOY.md` (solo anadir). Dep: ninguna. Skills: `devops-cloud-senior`, `technical-writer`. Aceptacion: un test comprueba que `.env.example` lista exactamente las variables de `env.ts`; la guia indica el limite de Vercel Hobby para uso no comercial (D5). Riesgo: B.

**T4.4 Sandbox de empresas.** `npm run sandbox` y `docker-compose.sandbox.yml` con datos sinteticos rotulados, sin PII, sin IA, reinicio limpio. Archivos: `scripts/sandbox.ts`, `docker-compose.sandbox.yml`, `docs/SANDBOX.md`. Dep: T4.1. Skills: `devops-cloud-senior`, `backend-senior`, `senior-qa-engineer`. Aceptacion: test de cero PII y de que el sandbox no puede conectar a la base real (marca de despliegue, ver T8.6 para la version completa). Instancias efimeras **alojadas por empresa** no entran: es decision de demanda (D2). Riesgo: M.

**T4.5 Guia "Evalua Puente en 1 hora".** Pasos cronometrados, checklist de seguridad para evaluadores, casos de prueba sugeridos. Archivos: `docs/EVALUA-EN-1-HORA.md`. Dep: T4.1, T4.4. Skills: `technical-writer`, `po-senior`. Aceptacion: una persona **externa** la completa en <=60 min sin ayuda (prueba humana, la registra Cristian). Riesgo: B.

**T4.6 Smoke test de despliegue.** Script que verifica salud, modo, ausencia de PII y cabeceras CSP en cualquier despliegue (Vercel, compose, sandbox). Archivos: `scripts/smoke-despliegue.ts`, `src/app/api/salud/**` (solo lectura, ver T8.6 para la marca). Dep: T4.1. Skills: `senior-qa-engineer`, `devops-cloud-senior`. Aceptacion: corre en CI contra el contenedor. Riesgo: B.

**T4.7 Gate 1** (review en paralelo + llm-judge).

### I5 - Seguridad vital N0 y numeros de emergencia (semanas 6-10) - Eje SOS

**T5.1 `EmergencyNumberRecord` versionado.** Modelo con confianza, fuente primaria, fecha de consulta y proxima revision (6 meses). Colombia se **deriva** de `informacion.ts` para no duplicar (una fuente de verdad); 123, 119, 132 y 144 verificados contra la Resolucion CRC 5937/2020 (informe 04); 112 y 125 solo tras verificacion humana (D13). Siembra desde libphonenumber (Apache-2.0) con confianza media. Con confianza baja se muestra bloque "sin certeza" con 112 y 911. Archivos: `src/content/emergencia/**`, `scripts/emergencia/**`. Dep: ninguna. Skills: `backend-senior`, `arquitecto-senior`, `senior-qa-engineer`. Aceptacion: test de contrato que falla si un registro de confianza alta carece de `fuentePrimariaUrl` y `fechaConsulta`; test de igualdad con `informacion.ts` para CO; el pais del numero sale de la ubicacion del evento, no del idioma. Riesgo: M (un numero equivocado es dano directo).

**T5.2 Pagina `/sos` nivel 0.** Primera pantalla: "Llamar al <numero>" (`tel:`) antes de cualquier accion; texto fijo "no reemplaza la linea de emergencias" y "no garantizamos respuesta"; compartir con persona de confianza (hoja de compartir del sistema o `sms:`/WhatsApp con texto prellenado); Plus Code calculado en el cliente (Apache 2.0). **Sin boton "Avisar a Puente"** mientras `SOS_ATENCION` no exista. Archivos: `src/app/(public)/sos/**`, `src/components/sos/**`, `src/lib/pluscode.ts`. Dep: T1.3, T5.1. Skills: `ux-senior`, `frontend-senior`, `senior-security-auditor`, `ui-ux-pro-max`. Aceptacion: test de que el primer elemento enfocable es la llamada; copy fijo presente; cadena "en camino"/"ayuda llega" prohibida (test); sin red no depende de nada del servidor; SOS **fuera** del mapa y de exportes. Riesgo: M.

**T5.3 Geolocalizacion cliente con degradacion honesta.** Solo contexto seguro y primer plano; umbrales propuestos (<=50 m precisa, 50-500 aproximada, >500 sin pin y cae a selects); siempre muestra el radio de precision; no envia coordenadas a terceros. Archivos: `src/lib/geoloc/**`. Dep: ninguna. Skills: `frontend-senior`, `senior-security-auditor`. Aceptacion: pruebas unitarias de los umbrales; ninguna peticion externa con coordenadas (test de red en E2E). Riesgo: M (comportamiento erratico de iOS Safari: se prueba en dispositivo real, ver seccion 9).

**T5.4 SOS simulado en demo.** Simulacro cliente rotulado "ejercicio", no persiste nada. Archivos: `src/components/sos/SimulacroDemo.tsx`. Dep: T5.2. Skills: `frontend-senior`, `ux-senior`. Aceptacion: en modo demo se ve el recorrido; ningun `fetch` a servidor (test). Riesgo: B.

**T5.5 E2E de SOS N0.** Proyectos WebKit y Chromium movil; axe; 320 px; permiso de ubicacion denegado; modo avion. Archivos: `e2e/v2/sos.spec.ts`. Dep: T5.2, T5.3. Skills: `senior-qa-engineer`. Riesgo: B.

**T5.6 Registro de `/sos`.** `sitio.ts`, `sitemap.ts`, navegacion. Dep: T5.2. Riesgo: B.

**Review gate I5** con enfasis en Do No Harm: el `llm-judge` recibe la lista de invariantes 1-3 (seccion 6) y verifica que el copy no promete rescate.

### I6 - Contrato API v1 y PWA offline-first (semanas 8-13) - Plataforma

**T6.1 Spike service worker (1 dia).** Serwist (`@serwist/turbopack`) vs service worker a mano, compatibilidad con CSP con nonce y Turbopack de Next 16; hay contradiccion de version en la documentacion de Serwist (informe 05). Entrega un documento con la decision. Archivos: `docs/investigacion-2026-12/spike-sw.md` (y un prototipo desechable fuera de `src/`). Dep: ninguna. Skills: `frontend-senior`, `senior-security-auditor`. Aceptacion: decision con pruebas de que `worker-src 'self'` se cumple y `/panel` no se cachea. Riesgo: M.

**T6.2 Service worker, precache y outbox.** Precache de shell, `/sos`, `/solicitar`, `/recursos` y listas geograficas; outbox en IndexedDB con `idempotencyKey` generada al crear el borrador; "Enviado" solo tras el 201; limites de iOS declarados (sin Background Sync: la cola se vacia con la app abierta). **Condicionada a D4: anadir service worker cambia la promesa actual del manifest = 3 confirmaciones.** Archivos: `src/sw/**`, `src/lib/offline/**`, `public/sw.js` (generado). Dep: T6.1, D4. Skills: `frontend-senior`, `senior-qa-engineer`, `senior-security-auditor`. Aceptacion: E2E en modo avion y 2G; el SW nunca cachea `/panel` ni `/api/**` sensibles; reintento con backoff y jitter. Riesgo: A.

**T6.3 Contrato `/api/v1`.** Alias de las rutas actuales (que **siguen intactas**) con OpenAPI 3.1 generado desde zod, `Idempotency-Key` obligatoria en escrituras, errores `problem+json` (RFC 9457), test de contrato en CI. La compatibilidad de `zod-to-openapi` con zod 3.25 esta NO VERIFICADA: primer paso de la tarea es probarla; alternativa: openapi escrito a mano con test que lo compara con los esquemas. Archivos: `src/app/api/v1/**`, `src/lib/api/**`, `docs/api/openapi.yaml`. Dep: T0.4. Skills: `backend-senior`, `arquitecto-senior`, `technical-writer`, `senior-security-auditor`. Aceptacion: los tests de integracion de las rutas viejas pasan sin editar; contrato verificado; sin exponer campos PII nuevos. Riesgo: M.

**T6.4 Rate-limit compuesto.** Clave IP + `X-Device-Id`; presupuesto propio para `/v1/sos`; respuestas 429 con `Retry-After`. Archivos: `src/lib/ratelimit-claves.ts`, `src/lib/__tests__/**`. Dep: T6.3. Skills: `backend-senior`, `senior-security-auditor`. Aceptacion: el identificador de dispositivo es aleatorio (no huella); pruebas con fast-check. Riesgo: M. **Nota:** en `/v1/sos` el abuso se ordena, nunca se rechaza (T8.3).

**T6.5 TWA Android.** Configuracion Bubblewrap, `assetlinks.json`, ubicacion solo en primer plano (sin `ACCESS_BACKGROUND_LOCATION`), preparar la declaracion de ubicacion precisa exigida desde 27-ene-2027 (fecha del informe 05, a verificar) y el cierre de prueba (12 testers por 14 dias para cuentas personales nuevas, a verificar). Archivos: `twa/**`, `public/.well-known/assetlinks.json`, `docs/TIENDAS.md`. Dep: T6.2, D4, D16 (cuenta de Play). Skills: `devops-cloud-senior`, `technical-writer`. Aceptacion: APK/AAB firmado generado localmente; no se publica sin D4 y D16. iOS: solo PWA instalada; no se paga la cuenta de Apple antes de un piloto (decision D4). Riesgo: A.

**T6.6 Exportacion HXL/CSV.** Exportacion agregada (nunca PII, nunca SOS) en `/api/v1/export`. La ingesta CAP queda **fuera de este plan** hasta verificar si el Agregador de Alertas de la CRC publica CAP (NO VERIFICADO). Archivos: `src/core/exportar/**`, `src/app/api/v1/export/**`. Dep: T6.3. Skills: `data-engineer`, `backend-senior`. Aceptacion: columnas HXL validas; test de que ninguna fila contiene campos PII ni de SOS. Riesgo: B.

**T6.7 E2E offline.** `e2e/v2/offline.spec.ts`. Dep: T6.2. Skills: `senior-qa-engineer`.

### I7 - i18n y legal (semanas 10-14) - Plataforma

**T7.1 Spike next-intl con `proxy.ts` (1 dia).** Verifica que el nonce de CSP sobrevive y que `/panel` sigue protegido. Entrega documento y decision. Archivos: `docs/investigacion-2026-12/spike-intl.md`. Skills: `frontend-senior`, `senior-security-auditor`. Riesgo: M.

**T7.2 Internacionalizacion de superficies publicas.** `localePrefix: as-needed` con `es` por defecto (las URLs actuales no cambian); panel en espanol sin prefijo; test que falla si `/en/panel` o `/pt/panel` son accesibles sin sesion. Es la unica tarea que toca `proxy.ts` y debe correr **sola**, cuando I1-I5 estan integradas, porque mueve rutas publicas. Archivos: `src/proxy.ts`, `src/i18n/**`, `src/app/layout.tsx`, `src/app/(public)/**` (restructuracion), `messages/es.json`. Dep: T7.1, I1-I5 integradas. Skills: `frontend-senior`, `arquitecto-senior`, `senior-security-auditor`, `senior-qa-engineer`. Aceptacion: los 242 E2E y las 1149 unitarias pasan **sin cambiar expectativas**; nonce intacto (E2E de CSP existente); paridad de claves por test. Riesgo: A.

**T7.3 Ingles (ola 1).** `messages/en.json` con niveles A/B/C: el nivel A (seguridad vital) solo se activa con manifiesto `revisado: true` firmado por hablante nativo; si no, se cae a es con aviso. Archivos: `messages/en.json`, `src/i18n/revision.ts`. Dep: T7.2, revisor (no-codigo). Skills: `technical-writer`, `copywriter-senior`. Aceptacion: test de paridad y de que sin manifiesto el nivel A no se sirve en ese idioma. pt y fr se programan solo cuando haya revisor. Riesgo: M.

**T7.4 Politica de privacidad, terminos y consentimiento versionado (M2).** Paginas `/privacidad` y `/terminos` (con encabezado "borrador pendiente de revision legal" hasta D6), guardado de version + texto + marca de tiempo del consentimiento, consentimiento granular y separado para ubicacion precisa (opt-in). Archivos: `src/app/(public)/privacidad/**`, `src/app/(public)/terminos/**`, `src/content/legal/**`, migracion M2, `src/core/privacy/**` (solo anadir). Dep: T3.2 (cola de migraciones), D6. Skills: `legal-advisor` (referencia), `backend-senior`, `senior-security-auditor`, `technical-writer`. Aceptacion: el texto de consentimiento visto por la persona queda versionado y recuperable; ninguna pagina afirma cumplimiento certificado. Riesgo: A.

**T7.5 Minimizacion hacia Anthropic.** Verificar y reforzar que el triaje solo recibe el texto minimo (sin nombre, telefono, direccion ni coordenadas); `TRIAGE_IA_AUTORIZADA=false` por defecto; el triaje no decide solo. Archivos: `src/core/triage/**` (solo anadir filtros y tests). Dep: ninguna. Skills: `ai-engineer`, `senior-security-auditor`, `backend-senior`. Aceptacion: test que inspecciona el payload saliente. Riesgo: M.

### I8 - SOS N1/N2 y panel (semanas 13-20) - Eje SOS - requiere `/sdd` completo

**T8.0 Especificacion `/sdd` del SOS.** OpenSpec (`proposal`, `design`, `tasks`). Dep: D3, D6, T0.4. Skills: `senior-project-planner`, `arquitecto-senior`.

**T8.1 MFA y sesiones de coordinador.** JWT de 10 h y `tokenVersion` (DEUDA.md) deben cerrarse **antes** de que alguien revele ubicaciones reales; no se encontro MFA para coordinadores (informe 11). Archivos: `src/lib/auth*.ts`, `src/lib/usuario-vigente.ts`, migracion si hay tabla de sesiones (en cola M3). Dep: T8.0. Skills: `backend-senior`, `senior-security-auditor`. Aceptacion: login reciente (propuesta 4 h) para revelar; revocacion inmediata probada; tests de `sesion.spec.ts` verdes. Riesgo: A.

**T8.2 Schema del SOS (M3).** `alerta_sos`, `alerta_sos_evento` (append-only con trigger), `config_operativa`, `despliegue_marca`, `notificacion_guardia`. Ubicacion y telefono cifrados con AES-GCM (`PII_ENC_KEYS`, AAD por fila/columna); sin IP; retencion <=7 dias (D12). Archivos: `prisma/schema.prisma`, `prisma/migrations/**`. Dep: T8.0, T3.2, T7.4. Skills: `arquitecto-senior`, `backend-senior`, `senior-security-auditor`. Aceptacion: migracion reversible; test de que las columnas PII estan cifradas; el evento es append-only por trigger. Riesgo: A.

**T8.3 Servicio SOS y API v1.** `AlertaSOS` como entidad aparte con **promocion humana** a Caso + Item (reutiliza reclamo, relay y reveal). Sin IA. Acepta siempre y ordena despues (excepcion deliberada fail-open, testeada), dedupe por indice ciego HMAC con respuesta identica con o sin duplicado, `X-Device-Id` aleatorio, prueba de trabajo liviana solo como senal de prioridad. `POST/PATCH/GET` y cancelar. Archivos: `src/core/sos/**`, `src/app/api/v1/sos/**`, `src/lib/env.ts` (SOS_MODO, PII_INDEX_KEY, SOS_TOKEN_SECRET...), `src/core/mantenimiento/**` (tarea de vencimiento). Dep: T8.2, T6.3, T6.4, T8.1. Skills: `backend-senior`, `senior-security-auditor`, `arquitecto-senior`. Aceptacion: invariantes 8-14 del informe 11 como tests; purga probada; sin coordenadas en logs. Riesgo: A.

**T8.4 Cola `/panel/sos` y notificacion de guardia.** Polling adaptativo, acciones (tomar, contactar, derivar, escalar al numero de emergencia, cerrar, descartar, revelar con auditoria); Web Push solo como despertador sin PII; outbox durable `notificacion_guardia` (`after()` es best-effort segun los docs de Next 16.5.1); escalamiento a 15/30/60 min. Archivos: `src/app/panel/sos/**`, `src/core/guardia/**`. Dep: T8.3. Skills: `backend-senior`, `frontend-senior`, `ux-senior`. Aceptacion: el panel funciona sin push; probado con 5 coordinadores simulados; las organizaciones nunca ven el SOS, solo el Caso promovido. Riesgo: A.

**T8.5 Boton "Avisar a Puente".** Flujo de 2 toques (consentimiento escrito junto al boton, cuenta atras de 5 s con cancelar, detalles despues de enviar), "Llamar" siempre primero. **Detras de `SOS_ATENCION`** (fail-safe `SIN_TURNO`: el boton no se renderiza). Archivos: `src/components/sos-avisar/**`, `src/app/(public)/sos/**` (solo anadir slot). Dep: T8.3, T5.2, T6.2. Skills: `ux-senior`, `frontend-senior`, `ui-ux-pro-max`, `senior-security-auditor`. Aceptacion: invariantes 1-7 del informe 02; con `SIN_TURNO` ni se renderiza ni se acepta por API. Riesgo: A.

**T8.6 Marca de despliegue.** Tabla `despliegue_marca` verificada al arrancar para evitar apuntar la demo a la base real o al reves. Archivos: `src/instrumentation.ts`, `src/app/api/salud/**`, `src/lib/env.ts` (anadir). Dep: T8.2. Skills: `devops-cloud-senior`, `backend-senior`. Aceptacion: marca incoherente -> la app arranca en solo lectura (test). Riesgo: M.

**T8.7 Restyle del panel por tokens.** Cambia tokens y etiquetas visibles ("mis reclamos" -> "Mis casos") sin tocar los nombres accesibles que fijan los E2E; densidad ajustable; modo oscuro y alto contraste. Archivos: `src/app/panel/**` (excepto `sos`), `src/components/panel/**`. Dep: T1.1, T8.6. Skills: `ux-senior`, `frontend-senior`, `ui-ux-pro-max`. Aceptacion: `e2e/panel/*` verdes sin cambios; axe. Riesgo: M.

**T8.8 Invariantes del SOS.** Los 7 del informe 02 y los 7 de abuso/privacidad del informe 11, como build roja. Archivos: `src/core/sos/__tests__/invariantes.test.ts`, `e2e/v2/sos-atencion.spec.ts`. Dep: T8.5. Skills: `senior-qa-engineer`, `senior-security-auditor`.

**T8.9 Gate 3 (organizativo, ver seccion 9).** Simulacro de 2 horas con coordinadores reales; protocolo de "si nadie responde".

**Review gate I8** en paralelo (tech-lead, security con STRIDE del informe 11, qa) -> llm-judge. Es T2: llm-judge obligatorio.

### I9 - Lanzamiento (semanas 18-22) - Eje PATROCINIO

**T9.1 GIF y video de la demo.** Grabacion con Playwright de los recorridos (persona afectada, panel, SOS N0). Archivos: `scripts/grabar-demo.ts`, `docs/assets/**`. Dep: I2-I5. Skills: `frontend-senior`, `ux-senior`. Aceptacion: <=3 MB por GIF, subtitulos, todo rotulado "datos de ejemplo". Riesgo: B.

**T9.2 README final.** GIF, badges reales, tabla "funciona hoy / no existe", conteo de pruebas recontado ese dia. Archivos: `README.md`, `README.en.md`. Dep: T9.1. Skills: `technical-writer`, `copywriter-senior`. Riesgo: B.

**T9.3 Post de lanzamiento (borrador para aprobar).** Show HN (con demo probable, sin pedir votos), post tecnico, LinkedIn, mensaje a comunidades civic-tech LATAM, correo a ONG. **No se publica nada**; Cristian aprueba y publica. Archivos: `docs/lanzamiento/**`. Dep: T9.2. Skills: `copywriter-senior`, `growth-strategist-senior`, `technical-writer`. Aceptacion: ninguna cifra sin fuente; ninguna promesa de SOS; checklist previa (demo, README EN/ES con GIF, SECURITY.md, /apoyar, issues good-first-issue). Riesgo: M.

**T9.4 Dossiers de programas.** Un documento por programa con evidencia: Neon OSS (elegible hoy, aplicar antes, ver seccion 9), Vercel OSS (reabre en enero segun informe 07, fecha NO VERIFICADA), Digital Public Goods (mapa de evidencias de los 9 indicadores), GitHub Secure Open Source Fund (hacia dias 60-90, con Scorecard y pentest). Archivos: `docs/lanzamiento/programas/**`. Dep: T0.2, T0.3. Skills: `technical-writer`, `po-senior`. Aceptacion: cada requisito citado enlaza la pagina oficial con fecha de consulta; lo no verificado dice NO VERIFICADO. Riesgo: B.

**T9.5 Review final global y release.** Los tres revisores en paralelo sobre el conjunto, `llm-judge`, recuento de pruebas, Lighthouse y axe finales, CHANGELOG, tag. Dep: todo. Skills: `tech-lead-senior`, `senior-security-auditor`, `senior-qa-engineer`, `llm-judge`.

---

## 5. Grafo de dependencias y paralelismo

```
Carril Vitrina:     T0.1-T0.6 -> T1.* -> T2.* (G0) -> T4.* (G1) -> T9.*
Carril Plataforma:  T3.1 -> T3.2(M1) -> T3.3 -> T3.4 -> T3.6 -> T3.7
                    T5.1 -> T5.2 -> T5.5
                    T6.1 -> T6.2 ; T6.3 -> T6.4 -> T6.6
                    T7.1 -> T7.2 (sola) -> T7.3 ; T7.4(M2) ; T7.5
                    T8.0 -> T8.1 + T8.2(M3) -> T8.3 -> T8.4 + T8.5 -> T8.8
```

Lotes paralelos seguros (archivos disjuntos entre si):
- Lote A (semana 1): T0.1, T0.2, T0.4, T3.1, T3.5, T1.2, T1.5, T5.1, T6.1, T7.5.
- Lote B (semanas 2-4): T0.3, T0.5, T1.1, T1.6, T3.2, T4.1, T4.3, T6.3.
- Lote C (semanas 4-7): T1.3, T1.4, T2.1, T2.2, T2.3, T2.4, T2.6, T2.7, T3.3, T3.4, T4.2, T4.4.
- T2.5, T5.6, T7.2, T7.4 y todo lo de la cola de migraciones corren **solos o en serie** por las zonas calientes.

Camino critico: T1.1 -> T1.3 -> T2.x -> G0 (la vitrina) y, por la plataforma, T3.2 -> T7.4 -> T8.2 -> T8.3 -> T8.4/T8.5 -> G3. El camino critico del **SOS abierto** no es de codigo: es D3 y la seccion 9.

---

## 6. Invariantes que rompen el build

1. El primer elemento accionable de `/sos` es la llamada al numero local de emergencias.
2. El copy "no reemplaza la linea de emergencias" y "no garantizamos respuesta" esta presente en toda superficie SOS.
3. Prohibido en cualquier superficie: "ayuda en camino", "a salvo", "rescate garantizado", "24/7" (salvo ventana horaria declarada).
4. El reenvio de un SOS es idempotente; "Enviado" solo aparece tras el 201.
5. El SOS nunca aparece en `/mapa`, exportes ni analitica.
6. Sin pin de mapa con precision peor que 500 m.
7. E2E de SOS en WebKit (iOS) y Chromium (Android).
8. Ningun 429/5xx por abuso en `/v1/sos` (se ordena, no se rechaza).
9. Columnas PII del SOS cifradas; evento append-only.
10. Logs sin coordenadas ni telefonos.
11. Marca de despliegue incoherente -> sin escrituras.
12. Respuesta identica con o sin duplicado (sin oraculo de rastreo).
13. Ninguna ruta de emergencia, solicitud o seguimiento contiene enlaces de patrocinio.
14. `/apoyar` sin formularios ni recursos de terceros.
15. Rojo solo para emergencia; sin emojis ni jerga en superficies de persona afectada.
16. `/en/panel` y `/pt/panel` inaccesibles sin sesion; el nonce de CSP sobrevive.
17. Todo registro de numero de emergencia de confianza alta tiene fuente primaria y fecha.
18. Ninguna cifra publica sin fuente o rotulo de ejemplo (libro de fondos coherente con pagina).
19. `/api/municipios` y las rutas actuales siguen respondiendo igual (contratos conservados).

---

## 7. Gate de review de cada iteracion

1. `tech-lead-senior`, `senior-security-auditor` y `senior-qa-engineer` **en paralelo** sobre el diff (incluye `security-review` ejecutable y `gstack-qa` en navegador real cuando hay UI).
2. `llm-judge` como auditor externo con rubrica; recibe la lista de invariantes de la seccion 6 y verifica el copy de Do No Harm.
3. Correccion de bloqueantes y re-ejecucion. Nada se descarta (SDD: si un gate falla, fix tasks y re-apply).
4. Tareas T2 (schema, SOS, API v1, i18n sobre `proxy.ts`, pagos/donaciones) pasan ademas por `/sdd` completo. Llm-judge es obligatorio en T2, recomendado en T1.

---

## 8. Decisiones de Cristian

Cada una con opciones, recomendacion y por que es suya. Las marcadas (3C) exigen tres confirmaciones en intercambios distintos por REGLA #6.0.

**D1. Merge del PR #12 y primera ejecucion de CI.** Opciones: (a) mergear ya y corregir lo que CI muestre; (b) corregir antes en la rama; (c) esperar. Recomendacion: (b)+(a): ejecutar CI en la rama y mergear cuando este verde. Es suya porque es la rama de produccion y el repositorio publico es la cara del proyecto; el mismo DEUDA.md dice que CI nunca corrio en Actions.

**D2. Datos reales ya vs piloto vs solo demo.** Opciones: (A) abrir datos reales publicos ya; (B) demo excelente + sandbox + auto-alojamiento ahora y piloto por zona cuando existan los gates; (C) solo demo para siempre. Recomendacion: B. Es suya porque recibir datos de victimas crea responsabilidad legal personal (Ley 1581; la persona natural responde sin limite segun informe 06) y la aclaracion posterior de Cristian ya prioriza patrocinio y pruebas de empresas.

**D3. Quien atiende el SOS y cuando se abre.** Opciones: solo N0 indefinido; N1 con coordinador propio en ventana horaria; N1+N2 con organizacion aliada. Y nombre del boton ("Pedir ayuda", "Avisar", "Boton de panico"). Recomendacion: N0 ahora; N1/N2 solo tras Gate 3 con una organizacion firmada; llamar al boton "Avisar a Puente" y no "panico". Es suya porque nadie mas puede comprometer personas ni convenios, y porque "boton de panico" crea expectativa de rescate.

**D4. Tecnologia de la app.** Opciones: (A) PWA + TWA Android; (B) Expo/React Native; (C) Capacitor. Recomendacion: A; iOS solo como PWA instalada; Expo solo si un piloto lo exige con evidencia medida. Es suya porque implica mantener una segunda UI (un solo mantenedor), y porque **anadir service worker cambia la promesa actual del manifest (3C)**; ademas Apple 5.1.5 puede rechazar una app de emergencia por ubicacion (informe 05).

**D5. Plan de Vercel y separacion de entornos.** Opciones: seguir en Hobby; Pro para datos reales; Pro tambien para la demo; dos proyectos Vercel + dos Neon. Recomendacion: leer los Terminos de Vercel (uso no comercial de Hobby y si las donaciones de Sponsors lo afectan: NO VERIFICADO) antes de decidir; Pro para el despliegue con datos reales; un solo proyecto mientras no haya datos reales. Es suya porque es un costo recurrente y una lectura contractual; el cron diario con precision de +-59 min tampoco sirve para escalar guardia.

**D6. Abogado y entidad legal.** Opciones: abogado colombiano de proteccion de datos antes del piloto; constituir SAS/ESAL; fiscal host (comision NO VERIFICADA); seguir como persona natural. Recomendacion: abogado antes de G2 con las 10 preguntas del informe 06; decidir entidad antes de abrir el SOS real. Es suya porque son costos y riesgo patrimonial personales; las empresas pueden exigir factura y los patrocinios de GitHub generalmente no son deducibles.

**D7. Identidad visual.** Opciones: (A) azul-verdoso `#0B5563` con rojo solo para emergencia; (B) conservar el rojo de marca y anadir un rojo SOS; tipografia Lexend + Source Sans 3, solo Lexend o Geist. Recomendacion: A con una familia o dos segun medicion en 2G. Es suya porque cambia la identidad (iconos, manifest, OG) y tambien si la portada vitrina va por encima de "Pedir ayuda" en modo demo. Pido 2-3 referencias visuales suyas.

**D8. Relajar `Caso.codMpio` para casos fuera de Colombia (3C).** Opciones: relajar; Caso solo Colombia y el selector mundial alimenta SOS y demo. Recomendacion: no relajar en el piloto. Es suya porque es una migracion sobre la tabla central y reduce una garantia (clave foranea no nula).

**D9. Patrocinio: tiers, meta y contacto.** Opciones: mantener 3/10/25 y anadir monto libre, tier Organizacion/Aliado (precio sin definir), meta publica, libro de fondos, canal de contacto de empresas (correo, Discussions, formulario externo). Recomendacion: anadir sin quitar (no reduce); publicar meta solo con el costo real mensual. Es suya porque son precios, cuentas y fiscalidad; yo no tengo el costo real ni cuantos Sponsors hay hoy.

**D10. Analitica propia sin cookies.** Opciones: si/no. Recomendacion: si, solo agregados sin identificadores. Es suya porque es politica de privacidad del proyecto.

**D11. Idiomas y orden del README.** Opciones: es primero o EN primero; en/pt/fr/ar por olas segun revisores. Recomendacion: README en ingles primero para patrocinio internacional y espanol completo al lado; ingles como primera ola de UI. Es suya por audiencia y porque requiere revisores nativos que ella debe encontrar.

**D12. Retencion de la ubicacion.** Propuesta del informe 02/11: <=7 dias o purga a las 24 h del cierre; politica publica sobre backups de Neon. Recomendacion: aprobar sujeto a abogado. Es suya (y de abogado) por ser dato sensible.

**D13. Numeros adicionales de Colombia (112 policia, 125 ambulancia).** Anadir solo despues de que una persona verifique que conectan; el 123 va primero. Es suya porque implica una llamada real o contacto con la CRC/entidad.

**D14. Horas por semana y calendario.** Todos los plazos de este plan se recalibran con este dato. Recomendacion: dar un numero realista; el plan esta escrito para un mantenedor mas agentes.

**D15. Cuentas de verificacion.** SonarCloud y OpenSSF Scorecard (tokens), Best Practices badge. Recomendacion: abrirlas cuando I0 lo pida. Es suya porque son cuentas y secretos suyos.

**D16. Cuentas de tiendas.** Play (y Apple solo tras piloto). Recomendacion: Play cuando exista G1; cierre de prueba con testers. Es suya por pago y datos personales.

**D17. Licencia MIT.** Recomendacion: no cambiarla. Cualquier cambio reduce alcance (3C).

**D18. Comunicacion publica.** Cristian aprueba y publica Show HN, LinkedIn y correos; yo solo redacto.

---

## 9. Lo que NO se puede resolver con codigo

| Que | Por que bloquea | Dueno | Plan B |
|---|---|---|---|
| Coordinadores humanos y turnos | Sin ellos, el SOS N1 es un buzon | Cristian | N0 solamente |
| Convenio con una organizacion por zona (Cruz Roja Colombiana, Defensa Civil, consejos de gestion del riesgo, bomberos) | Es el cuello real; si pasan ~6 semanas sin esa conversacion el piloto no existe | Cristian | Auto-alojamiento por una organizacion que lo opere |
| Entrevista con un operador del 123 o equivalente local | Valida el modelo operativo | Cristian | Entrevistas con organizaciones |
| Abogado de proteccion de datos | Base juridica de terceros, menores, responsabilidad, GDPR | Cristian | Operar solo demo |
| Entidad legal (SAS/ESAL/fiscal host) y fiscalidad | Responsabilidad ilimitada y facturas a empresas | Cristian + contador | Persona natural, sin datos reales |
| DPA/terminos de Vercel, Neon y Anthropic | Operar datos reales sobre planes sin DPA es incumplir | Cristian | Auto-alojamiento propio |
| Numero SMS/WhatsApp de Puente | No existe; sin el, el respaldo SMS es del propio usuario | Cristian | Compartir con contacto de confianza |
| Pruebas en iPhone y Android reales (2 horas) | iOS Safari se comporta de forma erratica; el emulador no lo demuestra | Cristian | Declarar el limite en la UI |
| Prueba de comprension con 5 personas y guia de 1 hora con un externo | Los criterios de aceptacion de UX son humanos | Cristian | Heuristicas expertas, marcadas como no probadas |
| Revisores nativos de idiomas | Copy vital mal traducido distorsiona la urgencia | Cristian | Solo es y en con aviso |
| Verificacion humana de numeros de emergencia | Un numero incorrecto es dano directo | Cristian | Bloque "sin certeza" |
| Costo real de infraestructura y cantidad de Sponsors | Sin eso no hay meta publica | Cristian | No mostrar meta |
| Entrevistas de demanda (>=10: municipios, ONG, aseguradoras) y cartas de intencion | Evita construir Helm, integraciones o API publica sin demanda | Cristian | Backlog congelado |
| Aplicar a Neon OSS (elegible hoy), Vercel OSS (reabre en enero, NO VERIFICADO), DPG (revision ~30 dias), GitHub SOSF | Son formularios de cuenta suya; solo preparo evidencia | Cristian | - |
| Publicar los posts y Show HN | Yo no publico por el | Cristian | - |
| Licencias geo (ODbL/CC BY-SA, compatibilidad) | Requiere criterio juridico | Abogado | Solo GeoNames CC BY y DANE |
| Cobertura real de GeoNames fuera de Colombia | Solo la ETL lo revela | T3.1 | Ola 1 solo CO + paises |
| Atencion mediatica del sismo de agosto 2026 | Se enfria; no se controla | - | Lanzar con lo que este listo en I2-I4 |
| Que un evento real caiga durante el lanzamiento | No lanzar publicamente en emergencia real sin N1 activo | Cristian | Posponer |

---

## 10. Riesgos principales

1. **SOS sin atencion** (mayor): expectativa de rescate. Mitigacion: niveles, interruptor, tests de copy, Gate 3.
2. **Inundacion de falsas alarmas** para enterrar alertas reales: lo menos resoluble por codigo; aceptar-y-ordenar solo lo mitiga.
3. **Mantenedor unico**: cualquier plazo es optimista si D14 es bajo; apariencia de abandono (PR sin merge, CI sin correr).
4. **Cifras o impacto inflados**: destruyen confianza y elegibilidad DPG (Do No Harm). Controlado por invariante 18.
5. **i18n sobre `proxy.ts`** puede perder el nonce de CSP o dejar `/panel` sin proteger. Controlado por T7.1 y el test del invariante 16.
6. **Confundir "apoyar el software" con "donar a damnificados".** Mitigacion: advertencia permanente, revision del abogado, ningun patrocinio en rutas de emergencia.
7. **Base juridica de reportes de terceros** (Ley 1581 art. 6 b) puede no resistir el texto literal; sin abogado no hay piloto.
8. **Vercel Hobby** (uso no comercial, 1 M invocaciones, logs de 1 h): NO VERIFICADO si aplica a donaciones; polling de coordinadores lo supera.
9. **Apple 5.1.5 y limites de iOS** (sin Background Sync): no se promete app iOS nativa.
10. **Cobertura geografica incierta**: no se anuncia "todo el mundo" antes de la matriz.
11. **Los informes tienen fuentes de segunda mano** (varios 403, resumenes de busqueda): se re-verifica en la fuente primaria antes de publicar cualquier afirmacion.
12. **Duplicar v1 y v2** duplica mantenimiento: fecha tope para que v2 sea el defecto; retirar v1 = 3C.

---

## 11. Que no se hace (explicitamente)

Otro buscador de desaparecidos, reconocimiento facial, malla propia (Bridgefy se descarta por auditorias de inseguridad, informe 01), alertas tempranas sismicas, clonar Sahana/Ushahidi (AGPL contagia si se incrusta codigo), app nativa iOS, Helm, ingesta CAP (hasta verificar), SOS publico con atencion prometida, datos reales de victimas ofrecidos a patrocinadores (el patrocinio no da acceso a casos), CAPTCHA en el SOS, uso de IA en el SOS.

---

## 12. Oportunidades de mejora de este plan

1. Es un plan escrito sin ver la app renderizada: T0.1 debe ejecutarse antes de aprobar el rediseno; los hallazgos de UX del informe 10 son inferencias del markup.
2. Los plazos dependen de D14. Sin esa respuesta, la tabla de semanas es orientativa.
3. Los umbrales de rendimiento (JS, Lighthouse), de PoW y de polling son propuestas sin medir; cada uno tiene una tarea que los mide antes de volverlos build roja.
4. No lei a fondo `docs/adr/*` ni `docs/PLAN.md` en esta pasada; T0.4 y T8.0 deben reconciliarlos con este plan.

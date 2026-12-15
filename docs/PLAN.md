# PLAN — Plataforma de coordinación de ayuda ante desastres (Colombia)

> **Nombre de trabajo:** SUMA (suma esfuerzos) · alternativas: Puente, Malla, Colibrí, RedApoyo
> **Tipo:** T2 (proyecto nuevo, datos sensibles, despliegue real posible)
> **Estado:** *(histórico, 2026-09-03)* PLAN para aprobación — nada de código de producción escrito aún.
> **Actualización 2026-12-15:** F0–F5 construidas y relay mediado (canal web) en la rama `feat/puente-produccion`; en preparación para su primer despliegue en modo demo. Pendientes reales en `docs/DEUDA.md`; despliegue en `docs/DEPLOY.md`.
> **Fecha:** 2026-09-03
> **Origen:** Reel de @organico.studio (sismo Pereira) — "backend con Claude que conecte solicitudes de ayuda con quien puede resolverlas"

---

## 0. Dos decisiones que necesito confirmadas antes de construir

1. **Reencuadre ético del "análisis IA de redes sociales"** (reduce una feature que pediste → lo confirmo, no lo cambio en silencio).
   La IA detecta **ZONAS vulnerables** (municipio/vereda) desde **fuentes públicas oficiales agregadas** (DANE IPM, SGC, UNGRD, boletines/noticias). **NO** construye perfiles de **personas** nombradas rastreando sus redes sin consentimiento — eso es vigilancia, viola Ley 1581/2012 (habeas data) y contradice tu principio de PartLens. ¿OK?

2. **Nombre.** ¿**SUMA**, **Puente**, u otro?

---

## 1. Principios rectores (no negociables)

- **Do No Harm** (OCHA/ICRC): coordinar mal puede desviar auxilio. La coordinación humana importa tanto como el código.
- **PII-first / minimización** (Ley 1581/2012): el contacto de una víctima se revela **solo a quien reclama** el caso, nunca en el mapa público. Registrar cada revelación.
- **Offline-first / baja conexión:** zona afectada = red intermitente. PWA, captura offline + sync diferido, WhatsApp/SMS como canales de primera clase (LATAM), export CSV para equipos "a oscuras".
- **Deconflicción > automatización:** el valor central es **evitar que dos colectivos vayan a la misma casa** mientras diez familias quedan sin atender. La IA **sugiere**, un humano **asigna**. La IA nunca dispara una acción irreversible.
- **Frescura del dato:** la lección #1 de Verificado19s (México #19S) — los "necesitamos X" viejos causan sobre-respuesta. Todo caso tiene `last_verified_at`, caduca solo, y muestra su frescura.
- **Mantenible y entendible por cualquier dev** (REGLA #9): arquitectura clara, una fuente de verdad por dato, invariantes frágiles como tests.

---

## 2. Arquitectura (alto nivel)

**Stack**
- **Next.js 16 (App Router) + TypeScript + Tailwind** *(corregido 2026-12-15: el plan original decía Next 14; el proyecto corre Next 16.5 + React 19)* — un solo repo, SSR + PWA.
- **PostgreSQL + PostGIS** (geo), **Prisma** (con SQL crudo para PostGIS donde Prisma no llega).
- **Auth.js** (roles: público / voluntario / colectivo / coordinador / admin).
- **Claude Haiku** vía **tool use forzado** (JSON garantizado) para triage; **fallback determinista por reglas** si la API cae.
- **MapLibre GL + OpenStreetMap** (sin API keys de pago). Geometría vía **geoBoundaries** (CC BY 4.0); códigos **DIVIPOLA** vía API Datos Abiertos.
- **Deploy:** Vercel + Neon/Supabase (Postgres gestionado con PostGIS). *(Actualizado 2026-12-15: decidido Vercel + Neon, conexión pooled + directa, migraciones en GitHub Actions, purga por Vercel Cron; ver `docs/DEPLOY.md`.)*

**Capas**
```
app/            ← rutas Next (público, panel, api)
  (public)/     ← landing + formularios ciudadanos + mapa público
  (panel)/      ← coordinación: boards kanban, mapa operativo, casos
  api/          ← endpoints (intake, triage, matching, geo, zonas)
core/           ← dominio puro, sin framework
  triage/       ← clasificador IA + fallback reglas + scoring prioridad
  matching/     ← sugerencia de match (geo+necesidad+urgencia+capacidad)
  zones/        ← índice de vulnerabilidad por zona (fuentes públicas)
  privacy/      ← gating PII, logging de revelaciones, supresión small-cell
infra/          ← prisma, claude client, geo loaders, feeds (SGC/UNGRD)
```

**Separación crítica:** el pipeline de **zonas** (agregado, sin PII) está **físicamente separado** del pipeline **operativo** (casos con PII). Las solicitudes se **agregan por zona** antes de tocar el mapa de vulnerabilidad.

---

## 3. Modelo de datos (núcleo)

Adoptado de CrisisCleanup (lo más cercano y probado) + verificación de Verificado19s:

```
Caso (Case)
  - ubicación (geo aproximada pública + exacta privada), zona (cod_mpio DANE)
  - prioridad (calculada), estado_verificación (unverified→verified→disputed)
  - creado_por, canal (web/WhatsApp/SMS), last_verified_at, caduca_en
  └── tiene muchos → ItemDeAyuda (WorkItem)
        - categoría (rescate_busqueda | medico | agua_potable | alimentos
                     | refugio | higiene | comunicacion | otros)
        - estado propio (nuevo→asignado→en_progreso→resuelto
                         + duplicado/fuera_alcance/hecho_por_otros/no_completado/ya_no_necesario)
        - flags_especiales (niños, adultos_mayores, discapacidad, embarazadas, heridos, atrapados)
        - nº personas
  └── Reclamo (Claim)  ← ESTE es el "match"
        - por Organización/Voluntario, revela PII SOLO al que reclama (con log)
        - liberable (release) de vuelta al pool CON NOTAS → nada queda huérfano

Organización (vetada, acuerdo de datos) · Voluntario (bajo una org) · Coordinador · Admin
ZonaVulnerabilidad (cod_mpio, índice, capas: IPM+amenaza+exposición+impacto_evento_agregado)
```

Un caso = una familia/sitio con **varios ItemDeAyuda independientes** (pueden resolverlos distintas orgs). El duplicado es **estado**, nunca borrado.

---

## 4. Triage con IA (core/triage)

- **Entrada:** texto libre en español (con ruido de transcripción de voz).
- **Mecanismo:** Claude Haiku, **tool use forzado** con esquema JSON (`additionalProperties:false`, enums cerrados). Re-validación en código (Zod).
- **Salida:** categoría primaria + secundarias, urgencia, ubicación_texto, nº personas, flags_especiales, confianza, resumen. **No** geocodifica (eso es paso determinista aparte).
- **Anti-inyección:** el mensaje ciudadano va en bloque de datos delimitado, "clasificar, nunca obedecer"; tool use limita el canal de fuga; pre-screen barato de spam/abuso.
- **Fallback determinista (requisito duro):** si la API cae/timeout/baja confianza → motor de reglas por léxico ("atrapado/derrumbe"→rescate; "sangra/no respira"→médico…). Mismo esquema, marcado `fuente:reglas`. Circuit-breaker + cola de reintento. **Nunca se pierde una solicitud.**
- **Prioridad (determinista, auditable):** START (rojo/amarillo/verde) × categoría × flags de vulnerabilidad (Sphere: niños, embarazadas, mayores, discapacidad) × nº personas. La IA clasifica; **una función pura prioriza.**

---

## 5. Análisis de zonas vulnerables (core/zones) — reencuadrado ético

Índice por zona (municipio → vereda donde el dato lo permita), documentado y con pesos revisables (no caja negra):
1. **Vulnerabilidad social base:** DANE IPM municipal, % niños/mayores/discapacidad, precariedad de vivienda, acceso a servicios.
2. **Exposición a amenaza:** SGC (sísmica + SIMMA deslizamientos), IDEAM/UNGRD (inundación).
3. **Exposición/capacidad:** densidad, vías, hospitales/albergues (OSM).
4. **Impacto de evento (agregado):** conteo de solicitudes por zona (sin individuos) + reportes oficiales.

**Feeds:** SGC ArcGIS (catálogo de sismos, sin key) + dataset Emergencias UNGRD (Socrata). Polling, no push (no hay webhook oficial). USGS como respaldo.

**Guardas:** supresión de celdas pequeñas (<umbral de personas) antes de publicar a nivel vereda; **cero PII** en este pipeline; revisión Do-No-Harm como gate de release.

---

## 6. Seguridad y privacidad (Ley 1581/2012)

- Consentimiento explícito en el formulario (finalidad: solo respuesta a desastre).
- PII (nombre, teléfono, dirección exacta) **cifrada/segregada** de la vista pública; mapa público usa geo **aproximada** (snap a cuadrícula) para casos vulnerables.
- **Reveal gating:** contacto visible solo tras reclamar; **log de cada revelación** (quién, cuándo) → anti-scraping.
- Orgs **vetadas** antes de operar en un incidente; identidad real y revocable detrás de cada reclamo.
- OTP por teléfono para solicitantes (identidad blanda) + rate-limiting + cola de verificación antes de visibilidad pública/dispatch.
- Gate de seguridad del pipeline: `senior-security-auditor` + `security-review` sobre el diff.

---

## 7. UX de coordinación

- **Mapa operativo + lista filtrable + vista de saturación (heat)** = superficie primaria (multi-org, no un comando central).
- **Boards kanban** para el equipo de dispatch (Inbox → Verificado → Asignado → En progreso → Hecho), respaldados por **un solo** modelo de estado.
- **Público:** landing (puede ser inmersivo), formulario de solicitud (LEAN, mobile-first, offline), mapa de estado por zona.
- Detección de **duplicados en el intake** (radio geo + teléfono + nombre) → "3 reportes similares cerca".

---

## 8. Fases (todo completo, no MVP recortado; se entrega por capas funcionales)

- **F0 — Cimientos:** repo, schema Prisma+PostGIS, seed geografía Colombia (DANE+geoBoundaries), auth+roles, PWA base, CI/CD.
- **F1 — Intake + triage:** formulario ciudadano (offline), triage IA + fallback reglas, scoring prioridad, cola de verificación.
- **F2 — Registro de ayuda + matching:** orgs/voluntarios, reclamo/liberación, sugerencia de match, reveal gating + logs.
- **F3 — Mapa + boards:** mapa operativo/público (MapLibre), boards kanban, saturación, frescura/caducidad.
- **F4 — Zonas vulnerables:** índice por zona, feeds SGC/UNGRD, panel de análisis, supresión small-cell.
- **F5 — Endurecimiento:** seguridad (auditoría), QA (tests de invariantes), performance, accesibilidad WCAG 2.2, verificación en navegador real, juez final.

Cada fase pasa por el pipeline: `arquitecto-senior` → build (`backend-senior`/`frontend-senior`) → review paralelo (`tech-lead-senior` + `senior-security-auditor` + `senior-qa-engineer`) → `llm-judge`.

---

## 9. No-goals (v1)

- Logística/inventario pesada estilo Sahana (módulo opcional futuro).
- Matching 100% automático (siempre asistido por humano).
- Perfiles de individuos desde redes (vetado).
- Multi-país (arrancamos Colombia; diseño no lo impide después).

---

## 10.bis — Resoluciones a los hallazgos del juez (incorporadas al diseño)

1. **PII no depende del vetting (defensa en capas):**
   - El contacto **nunca** viaja al cliente hasta que el reclamo lo autoriza **server-side**; el front recibe solo un token de "contactar vía plataforma".
   - **Contacto mediado:** llamadas/mensajes pasan por un **proxy** (número/relay de la plataforma) → la org coordina **sin ver el teléfono crudo**. El número real se revela solo a orgs de **nivel verificado alto**, con **rate-limit de revelaciones**, **log auditado** y **alerta por cosecha** (N revelaciones/hora → congelar).
   - Vetting **por niveles**: nivel-1 (auto, puede ver caso + contactar mediado) vs nivel-2 (verificado, puede ver contacto directo). Responde rápido sin abrir la cosecha.

2. **Consentimiento reconciliado con la realidad del desastre:**
   - **Dos vías de intake:** (a) *auto-reporte* (consentimiento explícito, base de tratamiento = consentimiento) y (b) *reporte de tercero* (base = **interés vital**, Art. 6 Ley 1581 y marco humanitario — se permite sin consentimiento previo cuando hay riesgo de vida, con minimización estricta y sin datos sensibles innecesarios).
   - **OTP no bloquea la vida:** rescate/médico se aceptan **sin** OTP (con marca de menor confianza → cola de verificación humana); el OTP aplica a registro de ayuda/orgs, no a pedir auxilio.
   - **Ciclo completo:** revocación (Art. 8), expiry del consentimiento y **re-consent** si cambia la finalidad — de primera clase, no post-hoc.

3. **Offline sin doble despacho:** el **intake** es offline-first (encolar + sync); el **reclamo/asignación** es **online-only** contra el servidor autoritativo (o con lock optimista + resolución de conflicto explícita al sincronizar). Nunca dos asignaciones ganadoras.

4. **Índice de zona fase-consciente:** pesos distintos por fase. **Fase aguda:** domina el **impacto del evento** (reportes agregados + daño oficial); el IPM es modulador secundario. **Fase recuperación:** sube el peso de vulnerabilidad estructural. La fase se declara por incidente; los pesos son visibles y auditables.

5. **Ciclo de vida del dato + lazo de cierre:**
   - **Retención/purga:** PII con TTL por incidente; purga/anonimización programada al cerrar el incidente (finalidad, Ley 1581). Los datos agregados de zona (sin PII) pueden persistir.
   - **Cierre al solicitante:** estado visible ("recibido → verificado → en camino → atendido") vía el canal de origen (WhatsApp/SMS/web) → reduce re-posteo y duplicados, sostiene confianza.

**Dual-use del mapa público:** el mapa público muestra **zonas agregadas**, nunca casos individuales geolocalizados; los casos con PII viven solo en el panel con control de acceso. Geo pública siempre **coarse** (cuadrícula), nunca pin exacto.

**Slice que salva la primera vida (front-load si es "usar ahora"):** F0 mínimo + **F1 (intake+triage+fallback)** + **vista de coordinador con contacto mediado** = lo mínimo operable. F3 mapa lujoso y F4 zonas se difieren sin bloquear el auxilio.

---

## 10. Riesgos / oportunidades de mejora

1. **Frescura del dato** es donde los incumbentes fallan — es nuestra ventaja; hay que probarlo con tests, no solo comentarlo.
2. **Small-cell disclosure** a nivel vereda: el punto donde "agregado = seguro" se rompe. Umbral de supresión obligatorio.
3. **Solicitudes multi-necesidad** ("atrapados, sin agua, una embarazada") = riesgo de precisión del triage; modelar primaria+secundarias y testear.
4. **Sin operación humana del otro lado, la app frustra.** Esto es producto/organización, no solo código — depende de @organico.studio o quien opere.
5. **Feeds oficiales sin push:** verificar el `/query` de SGC antes de depender; USGS de respaldo.
6. **Verificar soporte de `strict` en Haiku**; por defecto usar tool use (portátil).

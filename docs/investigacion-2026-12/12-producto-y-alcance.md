# 12 · Producto y alcance: qué significa "proyecto completo desde ya"

> Fecha: 2026-12-15 · Autor: fase de investigación (solo lectura de código + informes 01-07) · Skills aplicadas: `po-senior`, `growth-strategist-senior`, `innovation-pipeline` (esta última solo como filtro build/ride/skip y "por qué ahora"; no se corrió el briefing diario porque no hay hueco de descubrimiento: el producto ya está elegido).
> Insumos: `docs/DEUDA.md`, `docs/OPERACION.md`, `docs/PLAN.md`, `README.md` e informes 01-07 de esta carpeta. **No leí `docs/adr/*` ni `src/content/informacion.ts` en esta pasada** (NO VERIFICADO lo que digan).
> Regla #6.0: todo lo de este documento es AÑADIR o mejorar. Lo que reduciría algo existente va marcado **DECISIÓN PENDIENTE de Cristian (3 confirmaciones)**.
> Las cifras de ICE son mi juicio de producto, no datos medidos. Las cifras externas vienen de los informes 01-07 y heredan sus marcas "NO VERIFICADO".

---

## 0. Veredicto en 10 líneas

1. **Tesis de producto (una frase, Dunford):** *Puente es la capa de coordinación de casos de ayuda con privacidad por diseño (k-anonimato, retención corta, organización-por-zona, ciclo de vida auditable), pensada para conexión pobre, que se conecta a los buscadores de personas existentes en vez de competir con ellos.* (informe 01).
2. **"Completo desde ya" NO puede significar "SOS abierto al público desde ya".** Hoy nadie atiende alertas (OPERACION.md §5, DEUDA.md "Operación humana"). Un SOS sin atención es un buzón con cara de rescate: el riesgo de daño más alto del proyecto (informe 02). Sí puede significar **todo construido, todo probable y todo documentado desde ya**, con el SOS en modo "Nivel 0" (llamar al número local + compartir con contacto de confianza + código de ubicación) y la cola humana apagada con interruptor visible.
3. **El objetivo real de Cristian es doble:** utilidad en catástrofes **y vitrina** que atraiga patrocinadores individuales, empresas y organizaciones. Eso reordena el backlog: lo primero que debe ser excelente es **lo que se ve y se prueba** (demo pública pulida, UI amigable, selects mundiales, SOS en simulación, `/apoyar`, `/para-empresas`, README), no la operación con víctimas reales.
4. **La demo pública es el producto principal de las próximas 8 semanas.** Debe ser segura (cero PII real, rotulada), rápida de entender (30 segundos) y recorrible por un coordinador de ejemplo en un clic.
5. **Web y app comparten un solo código** (PWA offline-first ahora; TWA Android después; iOS solo PWA instalada). App nativa Expo/Capacitor solo si un piloto la exige con evidencia (informe 05).
6. **Geografía mundial por olas** (GeoNames + DANE para Colombia), con salida "No encuentro mi lugar" y sin tocar `Caso.codMpio` (relajarlo es DECISIÓN PENDIENTE).
7. **Patrocinio:** hoy Puente casi no califica a programas formales (v0.1.0, sin releases, sin SECURITY.md/CONTRIBUTING/CODE_OF_CONDUCT, PR #12 sin merge; informe 07). Primero señales de confianza y demo probable, luego tracción, luego programas.
8. **Lo que el código NO resuelve** (sección 12): personas que atiendan, convenios con organizaciones, abogado, DPA, cuentas de tiendas, entidad legal/fiscal. Cada uno tiene dueño, plazo y plan B abajo.
9. **Lanzamiento:** un solo evento bien preparado, solo cuando estén listos demo + README + SECURITY.md + `/apoyar`. Nada de cifras infladas.
10. **Oportunidad mayor que se está dejando pasar:** el sismo de agosto 2026 (informe 01) abrió una ventana de atención que se enfría. Cada semana sin demo pública pulida baja el valor de difusión. Prioridad de iteración 1-2: lo visible.

---

## 1. Qué significa "completo" aquí (tres capas, tres calendarios)

Cristian pidió "un proyecto completo desde ya, no solo demo". Lo traduzco a tres capas con criterios de salida distintos, para no mezclar "construido" con "operando":

| Capa | Qué es | Quién la usa | "Completo" significa | Cuándo (estimado honesto) |
|---|---|---|---|---|
| **A. Producto construido** | Web + PWA + app instalable, SOS, selects mundiales, i18n, UI nueva, API v1 | Todos | Todas las épicas Must de la sección 4 con sus criterios de aceptación medibles verdes en CI y E2E | 8-12 semanas con un solo desarrollador (supuesto: dedicación parcial; **no medido**) |
| **B. Producto probable** | Demo pública segura, sandbox para empresas, despliegue en un clic, auto-alojamiento, docs, `/apoyar`, `/para-empresas` | Visitantes, empresas, patrocinadores, orgs | Un evaluador técnico lo prueba en 1 hora sin hablar con Cristian (criterio medible en 8.3) | 4-6 semanas |
| **C. Producto operando** | Piloto con casos reales en una zona, coordinadores humanos, convenios, DPA, abogado | Víctimas y organizaciones | Los 4 gates de la sección 5 cumplidos para esa zona | **No depende del código**; sin fecha hasta que existan personas y convenios |

**Decisión de producto que propongo (para confirmar):** las capas A y B van desde ya, en paralelo. La capa C se abre por **zona**, solo cuando una organización real firme que atiende. Mientras tanto la demo es "real en funciones, ficticia en datos". Esto cumple "completo desde ya" sin prometer lo que no existe.

**Build / ride / skip (innovation-pipeline):**
- **Build:** capa de coordinación, SOS Nivel 0/1, selector geográfico, panel, API v1, vitrina de patrocinio.
- **Ride (conectar, no construir):** buscadores de personas (Colombia Te Busca, Cruz Roja RFL, Medicina Legal), alertas oficiales CAP, OSM/HOT para capas de daño.
- **Skip:** otro buscador de desaparecidos, reconocimiento facial, malla Bluetooth propia, alertas tempranas sísmicas, clonar Sahana/Ushahidi, prometer rescate (informe 01).
- **Por qué ahora:** el sismo Mw 7,4 del 10-ago-2026 dejó tres buscadores fragmentados con datos sensibles expuestos y una caída de señal móvil del 46,1 % en siete departamentos (informe 01; cifras de resúmenes de búsqueda, parcialmente NO VERIFICADO). La ventana se enfría.

---

## 2. Lectura crítica de lo pedido (REGLA #6: discrepancias accionables)

| Lo pedido | Mi lectura | Qué hago en vez de obedecer a ciegas |
|---|---|---|
| "Botón de pánico para que indiquen dónde están" | Es lo de mayor valor percibido **y** mayor riesgo. Un botón rojo promete rescate. Apple 5.1.5 puede rechazar apps que se presenten como servicio de emergencia por ubicación (informe 05). | Se construye completo (pantallas S1-S5, cola offline, Plus Code, compartir a contacto) pero con la primera pantalla siempre "Llamar al 123" y copy fijo "no reemplaza la línea de emergencias, no garantizamos respuesta". La **cola humana** se enciende solo con coordinador de turno (interruptor `SOS_ATENCION`). Nombre sugerido: "Pedir ayuda" / "Avisar", no "pánico" (**DECISIÓN PENDIENTE**: nombre visible). |
| "Versión web y otra de app" | Dos UIs duplican costo de un equipo de una persona. | Una PWA con service worker + TWA Android. Expo solo si un piloto lo demuestra. No es reducción: el usuario recibe web y app instalable, con **un** código. |
| "Países y municipios de todo el mundo con selects" | Alcance enorme y cobertura real desconocida hasta correr el ETL. | Olas: CO + selector mundial de país → ADM1 mundial → ADM2 de países clave → resto según matriz de cobertura. No se promete "todo el mundo" hasta medirlo. |
| "No lo dejes solo a demo" | Operar con datos reales sin gente que atienda daña. | Demo pública excelente + piloto por zona + auto-alojamiento para quien lo opere con convenio. |
| "Hazlo la mejor" (objetivo patrocinio) | "La mejor" se mide por confianza demostrable, no por cantidad de funciones. | Calidad visible: UI, accesibilidad, rendimiento en 2G, transparencia de fondos, seguridad publicada. |
| Interfaz "no me gusta" | Opinión legítima, sin criterio medible. | Se vuelve criterio: tareas completadas, tiempo, errores, WCAG 2.2 AA, 320 px (historias E3 abajo) y 5 pruebas con usuarios (no pagados, no inventados). |

---

## 3. Personas y trabajos a resolver (JTBD)

| Persona | Trabajo a resolver | Estado hoy |
|---|---|---|
| **P1 Persona afectada** (móvil, red pobre, estrés, a veces sin saber su dirección) | "Necesito que alguien sepa dónde estoy y qué necesito, sin escribir mucho" | `/solicitar` existe; no hay SOS, no hay offline, texto libre para lugar |
| **P2 Tercero que reporta** (familiar, vecino) | "Quiero avisar de alguien sin exponerlo" | Existe `TERCERO` con interés vital; base legal frágil (informe 06) |
| **P3 Coordinador/a de turno** | "Veo qué es urgente, a quién asignar, qué se duplica" | `/panel` existe; sin cola SOS ni SLA visible |
| **P4 Organización (Cruz Roja local, colectivo, bomberos)** | "Reclamo casos de mi zona y capacidad, sin ser inundada" | `/ayudar/registro`, matching; `zonaCobertura` vacío = todo el país (DEUDA) |
| **P5 Patrocinador individual** | "Quiero apoyar algo que sea real y ver a dónde va mi dinero" | README enlaza Sponsors; sin `/apoyar`, sin libro de fondos |
| **P6 Empresa / ONG / municipio / aseguradora evaluadora** | "Quiero probarlo en una hora, ver seguridad, costo de operarlo y riesgo legal" | Solo demo con 43 casos y banner; sin guía de evaluación, sin sandbox, sin deploy en un clic |
| **P7 Contribuidor/a** | "Quiero aportar sin romper nada" | Sin CONTRIBUTING, sin issues etiquetados |

La persona P1 es la usuaria final, pero **P5 y P6 son las que deciden si el proyecto sobrevive** en los próximos 3 meses. El backlog lo refleja.

---

## 4. Backlog por épicas (MoSCoW + ICE)

Convención: ICE = Impacto × Confianza × Facilidad (1-10 c/u), estimado por juicio; recalcular con datos. Prioridad: Core >100 (en realidad con 3 factores el rango es 1-1000; uso corte Core ≥ 300, Nice 150-299, Future < 150, **ajuste mío al método original**, porque ICE de tres factores sobre 10 satura el umbral de 100).

Criterios universales de toda historia con UI (de `po-senior`): usable a 375 px sin scroll horizontal, usable a 768 px, estado de carga visible, estado de error visible, y si hay auth, redirección en ambas direcciones (usuario autenticado fuera de /login; no autenticado fuera de rutas privadas). Se añade a cada historia sin repetirlo.

### Resumen de épicas

| Épica | Nombre | MoSCoW | ICE | Iteración de inicio |
|---|---|---|---|---|
| E0 | Higiene de repo y señales de confianza | Must | 9×9×9 = 729 | I1 |
| E1 | Demo pública segura y pulida (30 segundos) | Must | 10×8×6 = 480 | I1 |
| E2 | Patrocinio y adopción (`/apoyar`, `/para-empresas`, libro de fondos) | Must | 9×8×7 = 504 | I1-I3 |
| E3 | UI/UX nueva: amigable, bonita, intuitiva, accesible | Must | 9×7×5 = 315 | I2-I6 |
| E4 | Selects geográficos mundiales (SelectorLugar) | Must | 8×7×5 = 280 | I2-I6 |
| E5 | SOS / Pedir ayuda (Nivel 0 → Nivel 1) | Must (Nivel 0) / Should (Nivel 1 abierto) | 9×6×4 = 216 | I3-I7 |
| E6 | PWA offline-first + TWA Android | Should | 7×6×5 = 210 | I4-I7 |
| E7 | i18n y números de emergencia versionados | Should | 7×6×5 = 210 | I4-I8 |
| E8 | API v1 + OpenAPI + export HXL/CSV + ingesta CAP | Should | 6×6×5 = 180 | I5-I8 |
| E9 | Modelo operativo, alianzas y convenios (no-código) | Must (para abrir SOS) | 10×5×3 = 150 | I1 (arranca ya, no termina) |
| E10 | Legal, privacidad y consentimiento versionado | Must (para datos reales) | 9×6×4 = 216 | I2 |
| E11 | Auto-alojamiento, Deploy en un clic, sandbox | Must | 8×7×5 = 280 | I3-I5 |
| E12 | Observabilidad, métricas honestas, informe público | Should | 6×7×6 = 252 | I3 |
| E13 | Cierre de deuda técnica heredada | Should | 6×8×5 = 240 | transversal |
| E14 | Difusión y lanzamiento | Must (en su momento) | 8×6×7 = 336 | I6-I8 |
| — | Won't (esta fase) | ver sección 13 | — | — |

Observación crítica: el ICE de E5 (SOS) sale **menor** que E0/E1/E2 porque su facilidad y confianza son bajas (depende de personas). Es lo opuesto a lo que pide el pedido literal. Lo defiendo: construir el SOS lleva semanas; **abrirlo** no depende de mí. Se construye en paralelo, no al principio.

### E0 · Higiene de repo y señales de confianza (Must)

Por qué: Vercel OSS, GitHub Secure Open Source Fund y patrocinadores serios miran estos archivos (informe 07). Cuesta días, no semanas.

- **H0.1** Como patrocinador/empresa, quiero ver `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, `GOVERNANCE.md` y `CHANGELOG.md`, para evaluar si el proyecto es serio.
  - AC: los 5 archivos existen en raíz; `SECURITY.md` da canal de reporte privado y plazo de respuesta que Cristian realmente pueda cumplir (propuesta: acuse en 72 h; **él decide**); CI falla si falta alguno (test de contrato de archivos).
- **H0.2** Como evaluador, quiero un release `v0.2.0` etiquetado con notas, para saber qué versión probé.
  - AC: tag + GitHub Release con CHANGELOG y SBOM adjunto; el README muestra la versión; PR #12 mergeado a `master` con CI verde (merge lo decide Cristian).
- **H0.3** Como evaluador, quiero badges verificables (CI, licencia, versión, cobertura medida, Scorecard), para no tener que creer afirmaciones.
  - AC: cada badge enlaza a su fuente; ninguno es estático falso. Cobertura: se publica el número **combinado** (unit + integración); hoy DEUDA.md dice que esa cifra combinada no está verificada.
- **H0.4** Como contribuidora, quiero 10 issues `good first issue` reales (no inventados), para entrar rápido.
  - AC: ≥10 issues con contexto, archivos y criterio de hecho; etiquetas `good first issue`, `help wanted`.

### E1 · Demo pública segura y pulida (Must)

- **D1.1** Como visitante, quiero entender en 30 segundos qué es Puente y verlo funcionar, para decidir si sigo mirando.
  - AC (medible): en `/` y sin scroll en móvil 375×812 se ve: una frase de propuesta ("Coordina la ayuda sin exponer a quien la pide"), un banner "DEMO: datos de ejemplo, no hay personas reales", un botón "Probar como persona afectada" y otro "Ver el panel como coordinador"; LCP < 2,5 s en móvil de gama media con 4G simulado (medido con Lighthouse CI, umbral fallido = build rojo); prueba con 5 personas ajenas: ≥4 describen correctamente qué hace Puente en una frase (criterio de comprensión; resultados se publican, sean los que sean).
- **D1.2** Como evaluador, quiero un botón "Entrar al panel de ejemplo" sin contraseña, para ver el lado del coordinador sin pedirle credenciales a nadie.
  - AC: solo en `PUENTE_MODO=demo`; sesión de rol coordinador de ejemplo con permisos sobre datos sintéticos; **imposible** en `piloto`/`produccion` (test de contrato: el endpoint devuelve 404 y el build falla si el flag existe fuera de demo). Hoy el coordinador de ejemplo exige `DEMO_COORD_PASSWORD`; esto es AÑADIR, no reemplaza el login existente.
- **D1.3** Como visitante, quiero un recorrido guiado de 90 segundos (afectada → caso → coordinador → org reclama → cierre), para ver el ciclo completo.
  - AC: 5 pasos con estado visible; terminable en teléfono; reinicio automático de la demo (hoy `db:reset:demo` es manual: se agenda por cron, solo demo).
- **D1.4** Como visitante, quiero una simulación del SOS **claramente rotulada**, para ver cómo se vería sin que nadie crea que fue enviada.
  - AC: en demo, el flujo SOS termina con "Esto fue una simulación. En un despliegue real, Nivel X atiende"; ningún dato sale del navegador salvo a la BD demo; copy fijo de 123/emergencias presente.
- **D1.5** Como empresa, quiero ver la demo sin PII real jamás.
  - AC: test que falla si la BD demo contiene un teléfono que no esté en la lista de números ficticios (prefijo reservado); rótulo "EJEMPLO" visible en cada tarjeta de caso.

### E2 · Patrocinio y adopción (Must; detalle en sección 8)

- **S2.1** `/apoyar`: tiers Sponsors existentes 3/10/25 USD **conservados** + monto personalizado + tier Organización/Aliado + meta pública con destino de fondos + libro de fondos. AC: ver 8.4.
- **S2.2** `/para-empresas`: prueba guiada, auto-alojamiento, seguridad, hoja de ruta, contacto. AC: ver 8.5.
- **S2.3** Libro de fondos público (CSV + página) con ingresos de Sponsors y gastos reales de infraestructura.
- **S2.4** `README` ejemplar ES/EN con GIF de 20 s, tabla "qué funciona hoy / qué no" y enlace al estado real de cada gate.

### E3 · UI/UX amigable, bonita e intuitiva (Must)

Skills a invocar en el workflow de construcción: `ux-senior` (flujos), `ui-ux-pro-max` (sistema visual), `web-design-pro-2026` (front door web; incluye matriz responsive 320→1920), `frontend-senior`. Aquí solo defino el **qué** y su medición.

- **U3.1** Sistema de diseño propio (tokens, tipografía, color, estados, componentes) documentado y probado. AC: contraste WCAG 2.2 AA verificado por axe en E2E (ya existe axe: se extiende, no se quita); modo oscuro; `prefers-reduced-motion` respetado.
- **U3.2** Flujo "Pedir ayuda" en ≤ 3 pantallas, sin texto libre obligatorio. AC (medible): completable en **≤ 45 s** con selects y botones grandes (≥ 48 px) en pruebas con 5 personas; ningún campo obligatorio de texto libre excepto el opcional "cuéntanos más"; errores en lenguaje llano.
- **U3.3** Responsive real: 320, 375, 768, 1024, 1440, 1920, vertical y horizontal. AC: test E2E Playwright por viewport sin scroll horizontal (obligación permanente según la regla de `web-design-pro-2026` de Cristian).
- **U3.4** Rendimiento 2G/3G: payload inicial de `/solicitar` ≤ 150 KB transferidos (objetivo propuesto; **medir línea base primero**). AC: presupuesto de peso en CI.
- **U3.5** Panel del coordinador rediseñado con la cola priorizada y el reloj de espera de cada caso. AC: el caso más antiguo sin atender siempre visible arriba; tiempo de lectura de la cola ≤ 10 s en prueba con 3 coordinadores de ejemplo.
- **U3.6** Estados vacíos, de carga y de error con copy humano en todas las pantallas públicas. AC: test por pantalla.
- **U3.7** Reglas de contenido: sin lenguaje de rescate; sin cifras no verificables. AC: lint de copy (ya existe `lint-mensaje` en `core/relay`; se extiende a la UI pública con una lista de frases prohibidas: "ayuda en camino", "rescate garantizado", "24/7").

Nota de cuidado: "No me gusta la interfaz" sin referencia visual es el riesgo de retrabajo mayor. Propongo que Cristian elija 2-3 referencias visuales en la iteración 1 (no hace falta escribir nada, solo señalar), y que el sistema de diseño se valide con él **antes** de rehacer el panel.

### E4 · Selects geográficos mundiales (Must; informe 03)

- **G4.1** Como persona afectada de cualquier país, quiero elegir país → región → municipio con listas, para no escribir.
  - AC: `SelectorLugar` con select nativo ≤ ~50 opciones y combobox accesible con filtro si hay más; teclado completo; búsqueda tolerante a tildes; salida "No encuentro mi lugar" obligatoria; probado a 320 px; pre-selección por ubicación resuelta **localmente** (nunca se envían coordenadas exactas a terceros).
- **G4.2** Ola 1: Colombia (DANE, ya existe) + selector mundial de país. AC: `/api/municipios` sin cambios (test de contrato conservado); JSON estático versionado cacheable; pesos medidos y publicados (CO ~28 KB crudo estimado).
- **G4.3** Ola 2: ADM1 mundial. Ola 3: ADM2 de países clave. AC: matriz de cobertura generada por ETL reproducible (`scripts/geo`), publicada con licencia y atribución por fila; **no se anuncia "todo el mundo"** hasta que la matriz lo muestre.
- **G4.4** `geo_unit` aditivo con `legacy_cod_dane` 1:1 y `geoUnitId` nullable en `Caso`. Relajar `Caso.codMpio` (Char(5) NOT NULL) = **DECISIÓN PENDIENTE de Cristian (3 confirmaciones)**; alternativa sin tocarlo: Caso solo Colombia, SOS acepta selector mundial.
- **G4.5** K-anonimato mundial con roll-up al padre. AC: K validado con `senior-security-auditor` antes de publicar mapa fuera de CO (K=5 no es comparable entre unidades de tamaños muy distintos).

### E5 · SOS / "Pedir ayuda" (Nivel 0 Must; Nivel 1 Should; informe 02)

- **P5.1 (Nivel 0)** Como persona en peligro, quiero lo primero "Llamar al 123 (o al número de mi país)", para no depender de Puente.
  - AC: botón `tel:` siempre primero; número según **país de la ubicación** (no del idioma; informe 04); si la confianza del dato es baja: bloque "sin certeza" con 112 y 911; copy fijo "no reemplaza la línea de emergencias" y "no garantizamos respuesta" (test de contrato: build rojo si falta).
- **P5.2 (Nivel 0)** Como persona en peligro, quiero compartir mi ubicación con un contacto de confianza y dictar un código de ubicación, para que me encuentren aunque Puente no responda.
  - AC: Plus Code calculado en cliente; enlace `sms:`/WhatsApp prellenado (el usuario lo envía; **no** existe número de Puente, informe 02); muestra siempre radio de precisión; si precisión > 500 m no se muestra pin y se degrada a selects.
- **P5.3 (Nivel 1, solo con coordinadores)** Como coordinadora de turno, quiero una cola prioritaria de alertas SOS con reloj, para atender primero lo urgente.
  - AC: visible solo con `SOS_ATENCION=ACTIVA`; sin turno, el flujo público dice "Ahora mismo no hay coordinador de turno en tu zona. Llama al 123" **antes** de pedir datos (no al final); alertas de SOS jamás en `/mapa` (invariante); cada revelación de ubicación exacta queda auditada.
- **P5.4** Como persona sin red, quiero que mi aviso se guarde y salga cuando vuelva la red, para no perderlo.
  - AC: cola en IndexedDB con `idempotencyKey`; **nunca** mostrar "Enviado" hasta recibir el 201; en iOS se explica que solo sale con la app abierta (Safari no tiene Background Sync); E2E en modo avión y 2G.
- **P5.5** Anti-abuso. AC: sin CAPTCHA (bloquearía a una víctima); disparo solo táctil en dos pasos con cancelación de 5 s; puntuación de riesgo en servidor solo para **ordenar** la cola, nunca para descartar; rate-limit IP + `X-Device-Id`.
- **P5.6** Retención. AC: coordenada exacta purgada al cerrar el caso o a los 7 días máximo (propuesta del informe 02; el plazo es decisión legal); excluida de exportaciones.
- **Invariantes que rompen el build** (los 7 del informe 02): 123 primero; copy "no reemplaza"; sin "ayuda en camino"; reenvío idempotente; SOS fuera de `/mapa`; sin pin con accuracy > 500 m; E2E iOS/Android.

### E6 · PWA offline-first + TWA (Should; informe 05)

- **O6.1** Service worker (spike de 1 día: Serwist vs service worker a mano; hay contradicción de versiones en los documentos, fijar en el spike) con precache de shell, `/solicitar`, SOS, `/recursos` y listas geo. AC: modo avión carga estas 4 pantallas; compatible con la CSP con nonce de `src/proxy.ts` (riesgo identificado: perderla o dejar de proteger `/panel`; test que lo verifique).
- **O6.2** Instalable (manifest ya existe sin service worker). AC: Lighthouse PWA instalable; **cambia la promesa del manifest**, lo anoto como DECISIÓN PENDIENTE menor (P2 del informe 02).
- **O6.3** TWA Android (Bubblewrap) solo con ubicación en primer plano, sin `ACCESS_BACKGROUND_LOCATION`. AC: publicada en pista cerrada de Google Play; requisitos de cuenta (closed test con testers por 14 días si la cuenta personal es posterior a nov-2023; informe 05, **cifra a reverificar en la fuente primaria**).
- **O6.4** iOS: solo PWA instalada. App nativa iOS **no** hasta piloto y consulta a App Review sobre 5.1.5 (no gastar los 99 USD antes).

### E7 · i18n y números de emergencia (Should; informe 04)

- **I7.1** `EmergencyNumberRecord` versionado con confianza, fuente primaria, fecha y próxima revisión; semilla libphonenumber (Apache-2.0) fijada a un commit; curación manual con fuente primaria para CO y vecinos. AC: test de contrato falla si confianza "alta" carece de `fuentePrimariaUrl` y `fechaConsulta`.
- **I7.2** Colombia: 123 primero; 132, 144, 119 ya están; 112 (policía) y 125 (ambulancia) según la CRC 5937/2020 se añaden **como secundarios** tras verificar con un humano que conectan (DECISIÓN PENDIENTE menor; el 156 no se muestra: no verificado).
- **I7.3** `next-intl` con `localePrefix: as-needed` y español por defecto (URLs actuales no cambian; los 1.149+146+242 tests asumen rutas sin prefijo). AC: test que falla si `/en/panel` o `/pt/panel` son accesibles sin sesión.
- **I7.4** Idiomas por olas: es → en/pt/fr → ar (RTL con gate propio) → locales con revisor de la comunidad. Los textos de **seguridad vital** (nivel A) solo se activan en un idioma con hablante nativo + segunda revisión + retrotraducción; si no, cae a es/en con aviso.

### E8 · API v1, export e ingesta (Should; informes 01, 05)

- **A8.1** `/api/v1/*` con OpenAPI 3.1 generado desde zod, rutas actuales como alias (se conservan), `Idempotency-Key` obligatoria en escritura, `application/problem+json`. AC: test de contrato en CI.
- **A8.2** Export HXL/CSV de agregados (k≥5) para organizaciones humanitarias. AC: sin PII; validado con un humanitario real si es posible.
- **A8.3** Ingesta CAP de solo lectura (verificar primero si el Agregador de Alertas de la CRC publica CAP; NO VERIFICADO). AC: no emite alertas; solo muestra contexto.
- **A8.4** Enlaces (no integraciones) a Colombia Te Busca, Cruz Roja (RFL), Medicina Legal en `/recursos` con fuente y fecha.

### E9 · Modelo operativo y alianzas (Must para abrir SOS) → sección 6 y 7

### E10 · Legal, privacidad y consentimiento (Must para datos reales; informe 06)

- **L10.1** Política de Privacidad y Términos reales (identidad del Responsable, finalidades, encargados en EE. UU., derechos, retención). AC: publicadas y enlazadas desde cada formulario; **revisadas por abogado colombiano antes de datos reales** (no es asesoría jurídica lo que yo escribo).
- **L10.2** Consentimiento versionado: guardar versión + texto + timestamp; consentimiento separado y opt-in para ubicación precisa. AC: migración aditiva; test que impide guardar caso sin versión de consentimiento.
- **L10.3** Minimización hacia Anthropic: no enviar nombre/teléfono/dirección/coordenadas; `TRIAGE_IA_AUTORIZADA=false` hasta lograrlo; triaje por IA no decide solo, pasa por humano.
- **L10.4** Runbook de brecha (aviso a titulares y SIC). AC: documento + simulacro de mesa.

### E11 · Auto-alojamiento, Deploy en un clic, sandbox (Must; informe 07)

- **H11.1** Botón "Deploy to Vercel" (las variables por **nombre**, nunca por valor) + `docker compose` de producción + imagen en GHCR con SBOM. AC: un tercero lo levanta en modo demo en ≤ 30 min siguiendo solo el README (medido con 2 personas ajenas; resultado publicado).
- **H11.2** Sandbox efímero para empresas: una instancia con datos sintéticos que se reinicia, sin PII, con TTL. AC: crear y destruir en ≤ 5 min; no se puede configurar `piloto`/`produccion` desde ahí.
- **H11.3** Guía "Evalúa Puente en 1 hora". AC: checklist de 10 pasos con tiempos; cada paso verificable.
- **H11.4** Documentar alternativas abiertas a Vercel/Neon/Claude (indicador de independencia de plataforma de Digital Public Goods; informe 07).

### E12 · Observabilidad y métricas honestas (Should)

- **M12.1** Registro estructurado con scrubber de PII (hoy `console.*`; DEUDA.md "Observabilidad"). AC: test que falla si un log contiene un teléfono.
- **M12.2** Página pública `/transparencia`: casos de **demo** vs casos reales (cuando existan), tiempo de primera respuesta, SLA vigente, estado del interruptor SOS_ATENCION, últimas pruebas de campo. Todo rotulado ejemplo/real. AC: ningún número sin fuente.

### E13 · Deuda técnica heredada (Should; no se reduce nada, se cierra)

De `DEUDA.md` (verificado contra el árbol ese día): re-cifrado para poder retirar claves; `tokenVersion` o sesiones en BD (**prerrequisito para dar rol de panel a una app nativa**); aislar el error por caso en la purga; migrar zod 3→4 **antes de 2027-02-15** (aceptación de riesgo vence); `.max(254)` al email de organizaciones; índice `idempotency_key.creado_en`; traza de actor en aprobar/revocar organización (migración; hoy no se sabe quién aprobó); `zonaCobertura` vacío = todo el país (exigir ≥1 zona o rankear por cercanía); subconteo silencioso de municipios sin centroide; flags de vulnerables contados por ítem; aumentar mutación en `reveal.ts` (57 %); `ci.yml` nunca se ha ejecutado en GitHub Actions según DEUDA.md (primera acción de I1: ejecutarlo).

### E14 · Difusión (Must en su momento) → sección 8.7 y 11

---

## 5. Definición de "listo para uso real" (gates honestos)

Cuatro gates. Cada uno es una **lista de hechos que deben ser verdad**, no de tareas. Un gate no se cumple "casi".

### Gate 0 · Demo pública segura (listo para difundir) — meta: fin de la iteración 3

- [ ] PR #12 mergeado; CI ejecutado en GitHub Actions al menos una vez en verde (DEUDA.md dice que nunca se ha ejecutado).
- [ ] Despliegue demo con `PUENTE_MODO=demo` verificado: `/api/salud` 200, `db: ok`, `modo: demo`; teselas del mapa pintan.
- [ ] Banner "DEMO" persistente; cero PII real (test); cron de reinicio de la demo.
- [ ] SECURITY.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, CHANGELOG, release v0.2.0.
- [ ] `/apoyar` y `/para-empresas` publicadas; libro de fondos con la primera fila real o vacío rotulado "aún sin movimientos".
- [ ] 5 pruebas de comprensión con personas ajenas hechas y publicadas.
- [ ] Lighthouse móvil: performance ≥ 90 y accesibilidad ≥ 95 en `/`, `/solicitar`, `/mapa` (umbrales propuestos; medir línea base antes).
- [ ] Plan Vercel: Hobby es de uso no comercial (informe 06). Una demo con botón de donación puede rozar uso comercial: **verificar términos**; Neon OSS y Vercel OSS reducen costo. NO VERIFICADO si Hobby basta para la demo con Sponsors.

### Gate 1 · Sandbox y auto-alojamiento (listo para que empresas prueben)

- [ ] Deploy en un clic y compose probados por 2 personas ajenas.
- [ ] Guía "Evalúa en 1 hora" completada por al menos 1 evaluador técnico externo (ideal: alguien de una empresa interesada; si no se consigue, un colega).
- [ ] Documento de seguridad público: modelo de amenazas, resultados del pentest (DEUDA/PLAN mencionan revisiones; **no verifiqué que haya informe de pentest en el repo**), política de divulgación.
- [ ] SBOM + Scorecard + auditoría de dependencias en verde.
- [ ] README EN/ES con GIF.

### Gate 2 · Piloto en una zona (recibir casos reales de una zona acotada)

Todo esto es "no solo código":
- [ ] **Una organización real** (Cruz Roja local, Defensa Civil, bomberos, colectivo verificado) firmó que atiende esa zona y con qué horario. Sin esto, no hay piloto.
- [ ] ≥ 2 coordinadores humanos nombrados con turnos (ver 6.2); alguien de respaldo.
- [ ] Abogado colombiano revisó: base jurídica de reportes de terceros (art. 6 b Ley 1581 está redactado para titular incapacitado; informe 06), menores, datos de salud, Términos oponibles, rol de las organizaciones como encargadas/responsables.
- [ ] Política de Privacidad y Términos publicadas; consentimiento versionado en producción.
- [ ] Entidad legal definida (SAS o ESAL) o decisión informada de operar como persona natural con responsabilidad patrimonial ilimitada (informe 06). **Decisión de Cristian.**
- [ ] DPA con Anthropic aceptado y minimización hecha, **o** triaje solo por reglas (válido, DEUDA/OPERACION lo permiten).
- [ ] Vercel plan con acuerdo de tratamiento de datos (Pro; Hobby no) y Neon con DPA verificado; BD **nueva** para el piloto (OPERACION §5.4).
- [ ] `CRON_SECRET` y alerta sobre el 500 de la purga; cifrado PII verificado sobre filas reales; backups de Neon: ventana de retención documentada (los backups conservan datos "purgados" durante su ventana: informe 06).
- [ ] Prueba de carga y prueba de campo de 2 horas con iPhone y Android reales y entrevista con un operador de 123/Defensa Civil/Cruz Roja local (informe 02).
- [ ] Simulacro: se envía un SOS de prueba y se mide cuánto tarda una persona real en tomarlo (SLA medido, no supuesto).
- [ ] Runbook de brecha ensayado en mesa.
- [ ] Copy del flujo revisado por la organización aliada y por una persona con trauma-informed training si es posible.

### Gate 3 · SOS con cola humana abierto al público de esa zona

Además de Gate 2:
- [ ] El interruptor `SOS_ATENCION` existe, se ve en pantalla y **se apaga solo** si ningún coordinador confirmó turno (latido de turno cada N minutos; propuesta N=30).
- [ ] SLA publicado y **cumplido** en el simulacro: ejemplo, "un humano revisa la cola cada 15 min en horario X-Y". Se publica lo que se cumple, no lo que se desea.
- [ ] Protocolo "si nadie responde" (6.4) ensayado.
- [ ] Una semana de piloto cerrado (personas de la organización aliada usan el SOS real con casos de prueba) sin incidentes de privacidad.
- [ ] Revisión final de `senior-security-auditor` y `llm-judge` sobre el diff y sobre el copy.
- [ ] Cristian (o la entidad) firma la apertura con la fecha y la zona. Reversible en un minuto.

**Regla de oro:** si cualquier casilla del Gate 3 falla, el SOS vuelve a Nivel 0 (123 + compartir + código). La app sigue siendo útil.

---

## 6. Modelo operativo: quién atiende las alertas

> Nombro lo que NO existe: **hoy no hay ningún coordinador humano, ninguna organización firmada, ningún turno ni número de WhatsApp/SMS de Puente.** Todo lo de esta sección es diseño, no realidad.

### 6.1 Niveles de atención (el usuario siempre ve cuál está activo)

| Nivel | Qué ocurre | Quién | Estado hoy |
|---|---|---|---|
| **N0 (siempre)** | La app muestra el 123/número local, permite compartir ubicación con un contacto de confianza y dictar un código de ubicación. Puente no recibe nada o recibe una solicitud ordinaria (no SOS). | Nadie de Puente | Construible ya |
| **N1 (turno)** | Alerta entra en una cola prioritaria en `/panel`; un coordinador de turno la revisa y contacta o deriva. | Coordinadores humanos voluntarios o de la organización aliada | **No existe** |
| **N2 (por zona)** | La organización aliada de esa zona (con cobertura registrada) recibe la derivación y la reclama. | Organización vetada, por zona | Matching existe en código; **organizaciones reales: ninguna** |

### 6.2 Roles y turnos (propuesta mínima viable)

- **Coordinador/a de turno:** revisa cola, clasifica (real/prueba/duda), contacta por el canal mediado (relay web; WhatsApp está apagado), deriva a N2 o recomienda llamar al 123. No promete rescate.
- **Supervisor/a de zona (de la organización aliada):** autoriza a quién ve ubicación exacta; revisa falsas alarmas.
- **Responsable de privacidad (Cristian al inicio):** atiende ARCO (acceso, rectificación, supresión), revoca accesos, gestiona incidentes.
- **Turnos:** el SLA realista inicial es **ventana horaria acotada** (p. ej., 8 h/día durante un evento activo), no 24/7. "24/7" está prohibido en el copy hasta que haya ≥ 3 personas por franja y se haya cumplido un mes.
- **Mínimo de personas para abrir N1 en una zona:** 3 coordinadores entrenados (titular, respaldo, descanso) y 1 organización aliada. Es una propuesta mía; **no hay dato** que fije el número.

### 6.3 Qué se le dice al usuario (copy base, a validar con la organización aliada)

- Siempre, arriba: "Si estás en peligro, llama primero al **123**. Puente no reemplaza la línea de emergencias."
- N0: "Puente no tiene personal atendiendo ahora en tu zona. Compárteles tu ubicación a quien tú elijas: [compartir]. Tu código de ubicación es **XXXX+YY**."
- N1 con turno: "Recibimos tu aviso a las 14:32. Un coordinador lo revisará; **no podemos garantizar cuándo ni que podamos ayudarte**. Si tu situación empeora, llama al 123."
- Prohibido en todo estado: "ayuda en camino", "te rescataremos", "ya estamos contigo", "24/7" (invariantes testeados).
- Tras 30 min sin que nadie toque la alerta: notificación en pantalla "Nadie ha revisado tu aviso. Llama al 123 o a [número local]. Puedes compartir tu código con un vecino".

### 6.4 Protocolo si nadie responde

1. Alerta sin tocar a los 15 min: marca roja en `/panel` y aviso al supervisor.
2. A los 30 min: el usuario ve el mensaje honesto de 6.3 y se le re-ofrece el 123 y el contacto de confianza (**no** se muestra nunca "enviado y atendido").
3. A los 60 min: se ofrece derivar a la organización aliada por el canal que ella defina (teléfono, radioaficionados, etc.; perfil de organización con canales reales, informe 01).
4. Si no hay turno, el SOS vuelve a N0 automáticamente (interruptor) **y se publica en `/transparencia`** cuántos SOS entraron sin atención. Ocultarlo violaría Do No Harm.
5. Post-mortem de cada alerta no atendida. Se agrega al informe trimestral.

### 6.5 Casos límite

- **Falsa alarma / broma:** puntuación de riesgo solo ordena; un humano decide. Bloqueo de dispositivo tras N falsas confirmadas (el número N lo fija la operación, no yo).
- **Menores:** requiere política explícita revisada por abogado (informe 06) antes de abrir.
- **Ubicación de un tercero:** la del reportante no es la de la víctima (DEUDA.md "Antes de F3"); se marca `NO_VERIFICADO` y no se revela sin verificación humana.
- **Persona fuera de Colombia:** sin organización aliada en su zona, se muestra solo N0 y el número de su país con grado de confianza. No se anuncia cobertura inexistente.
- **Evento masivo:** la cola se desborda; se prioriza por riesgo y se publica el atraso. No se descarta nada automáticamente.

---

## 7. Alianzas: con quién hablar y cómo

> Esta tabla lista **a quién tiene sentido contactar**. No afirmo que alguna entidad vaya a aceptar ni que exista un convenio; no verifiqué contactos ni procedimientos de cada una (NO VERIFICADO). No incluyo teléfonos ni correos inventados: Cristian debe obtenerlos de los sitios oficiales de cada entidad.

| Entidad | Para qué | Por dónde empezar | Qué se les ofrece | Qué se les pide | Riesgo |
|---|---|---|---|---|---|
| **Cruz Roja Colombiana** (seccionales; también RFL, restablecimiento de contacto familiar) | Atender zona, derivar búsquedas, validar copy | Seccional de la ciudad piloto: carta corta + demo | Herramienta gratuita de coordinación, datos agregados, auto-alojamiento | Un punto de contacto, validar el flujo, un turno en simulacro | Burocracia, necesidad de convenio formal; no presentar como aval hasta que lo firmen |
| **Defensa Civil Colombiana** (seccionales) | Cobertura local, voluntarios entrenados | Seccional local; demo presencial | Igual | Igual | Idem |
| **UNGRD / consejos municipales y departamentales de gestión del riesgo (CMGRD/CDGRD)** | Información oficial, contexto de zona, posible integración | Consejo municipal del municipio piloto; no la sede nacional primero | Capa de coordinación complementaria; export HXL/CSV | Orientación sobre protocolos; no dependencias de datos | Coordinación oficial puede ser lenta; Puente **no** debe presentarse como sistema oficial |
| **Cuerpos de bomberos (voluntarios/oficiales)** | Respuesta y derivación | Estación local | Cola con prioridad por zona | Confirmar canal de derivación | Responsabilidad si una alerta se deriva mal |
| **Líneas 123 / centros de despacho** | Entender el flujo real y evitar duplicar | Entrevista con un operador (no pedir integración) | Exposición de lo que Puente hace y no hace | Aprendizaje, no convenio | Pueden ver a Puente como competencia o ruido; honestidad total sobre el límite |
| **Humanitarian OpenStreetMap Team (HOT) / OSM Colombia** | Capas de daño, mapeo | Contacto comunitario | Casos de uso de datos abiertos | Asesoría y alianza (no beca) | Ninguno relevante |
| **510 (Cruz Roja Neerlandesa) y otras comunidades de datos humanitarios** | Alianza técnica y credibilidad | Comunidad abierta | Código abierto | Revisión técnica | No afirmar aval |
| **Organizaciones de radioaficionados** (p. ej. clubes locales; verificar entidad nacional) | Canal alterno sin internet | Club local | Perfil de canal en el directorio de organizaciones | Participar en simulacro | NO VERIFICADO quién coordina a nivel nacional |
| **Universidades (ingeniería, trabajo social, derecho)** | Revisión del flujo, pruebas, clínica jurídica | Facultad de derecho/ingeniería local | Caso de estudio y proyecto | Abogados en formación para borradores (no sustituyen abogado) | Calidad variable |
| **Aseguradoras, corporativos de RSE, municipios** | Patrocinio, pilotos | Ver sección 8 | — | — | — |

**Cómo contactar (método, no promesa):**
1. Una página de una hoja: qué es, qué no es, qué se pide, qué se ofrece, enlace a la demo, enlace a "lo que aún NO existe".
2. Demo en vivo de 10 minutos con el recorrido guiado (D1.3), sin pedir nada en la primera reunión salvo **un feedback y un nombre de contacto**.
3. Segunda reunión: propuesta de **simulacro de 2 horas** (no convenio todavía). El simulacro mide SLA real.
4. Tercera: convenio simple, no exclusivo, revocable, con quién es responsable de qué (lo redacta abogado).
5. Registro público de aliados (`/aliados`) **solo** con consentimiento escrito de cada uno; sin logos sin permiso (regla de no inventar).

**Cuello real (growth-strategist, regla 4):** la restricción no es más código, es **conseguir una organización que atienda**. Si pasan 6 semanas sin una conversación con una organización, el SOS no se abre y eso hay que decirlo en voz alta, no ocultarlo produciendo más pantallas.

---

## 8. Eje de patrocinio y adopción (objetivo real de Cristian)

### 8.1 Posicionamiento y segmentos (STP)

**Posicionamiento (Dunford):** *Para equipos de respuesta, ONG y organizaciones que quieren coordinar ayuda sin exponer a las personas, Puente es una plataforma abierta de coordinación de casos con privacidad por diseño. A diferencia de los buscadores de personas y de herramientas de mapeo de crisis genéricas (Ushahidi, Sahana), no busca desaparecidos ni mapea todo: asigna y cierra casos por zona con k-anonimato y retención corta.* Atributos verificables: código abierto MIT, 1.149 + 146 + 242 pruebas (unit/integración/E2E), cifrado de PII en reposo (implementado según DEUDA.md), CSP con nonce, rate-limit en Postgres. **No** se afirma "mejor que" nadie.

| Segmento | Qué busca | Prioridad | Dolor | Qué ver en 30 s | Cómo se convierte |
|---|---|---|---|---|---|
| **S1 Individuos (desarrolladores, civic tech, personas con empatía)** | Apoyar algo con sentido y bien hecho | 🔴 Núcleo de volumen | Quieren confianza y ver el código | Demo, código, transparencia | Sponsor 3/10/25 USD, estrella, difusión |
| **S2 Empresas tech / aseguradoras / RSE** | Probar y asociar marca a algo con impacto | 🔴 Núcleo de ingresos | Riesgo reputacional, falta de tiempo, necesidad de factura | Sandbox, seguridad, hoja de ruta, "qué NO hacemos" | Tier Organización/Aliado, convenio, patrocinio de infraestructura |
| **S3 ONG / Cruz Roja / municipios / gestión del riesgo** | Herramienta usable en evento real | 🟡 Núcleo de impacto (no paga) | Alcance y confianza operativa | Recorrido de coordinador, privacidad | Piloto, simulacro, alianza |
| **S4 Programas y fondos (Neon OSS, Vercel OSS, DPG, GitHub SOSF)** | Elegibilidad y señales | 🟡 Habilitador | Cumplir requisitos | SECURITY, gobernanza, release, métricas | Solicitudes (ver 8.8) |
| **S5 Prensa/comunidades civic tech** | Historia + algo para probar | 🟢 Difusión | Novedad con sustancia | GIF, post técnico | Cobertura |

### 8.2 Embudo (AARRR aterrizado)

| Etapa | Qué pasa | Métrica real | Vanity a evitar |
|---|---|---|---|
| **Adquisición** | Visitante llega por un post, una búsqueda, un enlace | Visitas únicas a `/` desde fuente conocida (UTM) | Impresiones, estrellas sin contexto |
| **Activación (prueba)** | Completa el recorrido de demo ("Probar como afectada" o "Panel de ejemplo") | **% de visitantes que completan ≥ 1 recorrido** (North Star de adopción) | Páginas vistas |
| **Evaluación** | Empresa/ONG abre `/para-empresas`, clona, despliega o pide sandbox | Nº de sandbox creados / despliegues en un clic / clones con compose | Descargas sin uso |
| **Apoyo** | Se vuelve patrocinador (S1) o abre conversación (S2) | Nº de Sponsors activos, MRR de Sponsors, nº de conversaciones S2 | Estrellas |
| **Retención** | Sigue patrocinando, comenta, contribuye | Retención de patrocinadores a 90 días; PRs externas | Seguidores |
| **Referencia** | Comparte, cita, enlaza | Enlaces entrantes verificables, menciones | Retweets |

**North Star de adopción (propuesta):** *evaluaciones completadas por mes* = recorridos de demo terminados + sandbox/despliegues creados. **North Star de impacto** (cuando exista piloto): *% de casos cerrados por una organización dentro de X horas en zonas con cobertura* (informe 01). Distintas, no se mezclan. Hoy: "no medido aún", no hay analítica instalada. Medir sin PII: eventos agregados con consentimiento (cookies mínimas; `analytics-measurement-senior` define esquema sin datos personales; no Google Analytics por defecto en una herramienta de privacidad: **decisión de Cristian**, mi sugerencia es analítica propia sin cookies tipo conteo de eventos en servidor).

### 8.3 Los primeros 30 segundos de la demo pública (especificación)

Pantalla `/` en móvil 375×812, sin scroll:

1. **Barra superior discreta:** "DEMO · datos de ejemplo" (rojo-ámbar legible, no oculto).
2. **Titular (una línea):** "Coordina la ayuda sin exponer a quien la pide."
3. **Subtítulo (una línea):** "Código abierto. Probable en 1 minuto. Sin datos reales."
4. **Dos botones grandes:** [Soy una persona que necesita ayuda (simulación)] y [Soy una organización (ver panel de ejemplo)].
5. **Línea de confianza:** "No reemplaza al 123. Qué es y qué NO es →".
6. **Pie visible sin scroll:** "★ Código en GitHub · ♥ Apoyar el proyecto".
7. Debajo del pliegue: un GIF de 20 s del ciclo y una tabla "funciona hoy / no existe todavía".

Criterio de éxito medible: 5 de 5 personas de la prueba encuentran el botón de panel de ejemplo en < 10 s; ≥ 4 de 5 explican qué hace Puente sin que se lo digan. Se publica el resultado aunque sea malo.

Qué **no** debe haber en esos 30 s: cifras de impacto, logos de aliados sin permiso, testimonios, "usado por…", palabras "rescate", "salvar vidas", "24/7".

### 8.4 `/apoyar` (transparencia de fondos)

Contenido, en orden:

1. **Por qué importa (3 líneas)** y **qué financia** (infra, auditoría de seguridad, abogado, traducciones revisadas, pruebas de campo, WhatsApp Business cuando exista convenio).
2. **Tiers** de GitHub Sponsors: **se conservan 3 / 10 / 25 USD** (existentes; reducirlos sería quitar). Se **añaden**: monto personalizado, **Organización/Aliado** (precio **DECISIÓN PENDIENTE**: no propongo cifra inventada) y "patrocinio de infraestructura" (donación en especie: créditos de nube, abogado pro bono; con tope y reglas de independencia).
3. **Meta pública:** "Costo mensual de mantener la demo y el CI: X USD". **X real = dato que solo Cristian tiene** (informe 07 lo marca como necesario); hasta entonces la barra no se muestra.
4. **Libro de fondos público:** tabla/CSV con fecha, concepto, monto, fuente (Sponsors, donación puntual) y gasto con comprobante (sin datos personales de patrocinadores no públicos). Periodicidad: informe trimestral. AC: el libro es generado desde un archivo versionado en el repo (auditable por git); CI falla si la suma de la página no coincide con el CSV.
5. **Qué NO hace tu dinero:** no compra acceso a casos ni a datos de personas; no cambia prioridades de atención; no es inversión; no es deducible (**no verificado**; depende de la entidad: ver 12 Fiscal).
6. **Gobernanza del dinero:** quién decide en qué se gasta (Cristian hoy; comité cuando haya entidad), política de conflicto de interés para patrocinadores corporativos.
7. **Aviso sobre fiscalidad:** hoy Cristian opera como persona natural; los patrocinios de GitHub generalmente no son deducibles para el donante y algunas empresas exigen factura (informe 07). Para empresas con requisito de factura/deducibilidad: se explica y se ofrece "fiscal host" (Open Source Collective; comisión NO VERIFICADA) o entidad propia cuando exista.
8. **Formas de apoyar sin dinero:** estrellas, issues, traducciones con revisor, entrevistas, simulacros, presentar a una organización.

Reglas: ningún logo de patrocinador sin consentimiento; ninguna cifra de impacto inventada; nada de cuenta regresiva falsa ni urgencia artificial.

### 8.5 `/para-empresas` (prueba guiada, sandbox, auto-alojamiento)

Estructura:
1. **Qué es y qué no es** (3 líneas) + estado honesto por gate (Gate 0/1/2/3, con casillas ✔/✘ reales).
2. **Evalúalo en 1 hora** (pasos con tiempos: 5 min demo → 10 min panel → 15 min seguridad → 20 min deploy/sandbox → 10 min preguntas). Cada paso con enlace.
3. **Tres formas de probar:** (a) demo pública; (b) **sandbox efímero** con datos sintéticos (TTL); (c) auto-alojamiento (Deploy to Vercel / `docker compose` / GHCR) con la lista de variables por nombre.
4. **Seguridad y privacidad:** modelo de amenazas, cifrado AES-GCM, k-anonimato (K=5), purga automática, qué proveedores (Vercel, Neon, Anthropic **apagado**), qué falta (DPA, abogado), política de divulgación.
5. **Casos de uso por sector como hipótesis:** aseguradoras (coordinación posevento), municipios, ONG, corporativos con voluntariado, universidades. Rotulado "hipótesis a validar; no son clientes".
6. **Cómo apoyar como empresa:** tier Aliado, patrocinio de infraestructura, piloto con convenio, RSE. Lo que se obtiene (mención con permiso, informe trimestral, canal directo) y lo que **no** (acceso a casos de víctimas, influencia en priorización).
7. **Contacto** (correo propio y formulario; **sin** usar el correo ajeno de otros proyectos).
8. **Hoja de ruta pública** con fechas honestas y la sección "Qué NO haremos".

Criterio de éxito de la página: tiempo hasta primera acción (abrir demo o crear sandbox) < 60 s; ≥ 3 de 5 evaluadores técnicos externos completan el deploy sin ayuda.

### 8.6 Activos de difusión

| Activo | Para quién | Estado | AC |
|---|---|---|---|
| README ES/EN con GIF, tabla "hoy/NO existe", enlace a demo y a `/apoyar` | S1, S2, S4 | Hoy: README correcto pero sin GIF ni estado honesto detallado | GIF ≤ 5 MB, 20 s, recorrido completo |
| Video demo 90 s subtitulado ES/EN | S1, S2, S5 | No existe | Subtítulos; sin música con derechos; sin cifras no verificadas |
| Sitio `/` + `/apoyar` + `/para-empresas` + `/transparencia` + `/hoja-de-ruta` | todos | No existe | Gate 0 |
| Post técnico ("cómo hicimos k-anonimato y relay mediado") | S1, S4, S5 | No existe | Con código enlazado y pruebas reproducibles |
| Post de diseño ("por qué no hicimos un botón de rescate") | S5, S3 | No existe | Honesto; es un **diferenciador** de credibilidad |
| Hoja de una página para organizaciones | S3 | No existe | Ver sección 7 |
| Tarjeta/OG imagen y metadatos (OpenGraph) | todos | Por verificar | AC: vista previa correcta en WhatsApp/LinkedIn/X |
| Kit de prensa (logo, capturas, 3 frases) | S5 | No existe | Sin logos ajenos |

Activo de difusión más barato y de mayor retorno: **la demo con recorrido guiado** (se comparte con un enlace y se entiende sola).

### 8.7 Cómo se mide (y con qué honestidad)

| Pregunta | Métrica | Fuente | Hoy |
|---|---|---|---|
| ¿Llega gente? | Visitas únicas por fuente (UTM) | Analítica sin cookies propia | No medido |
| ¿Prueban? | Recorridos de demo completados / visitas | Evento servidor | No medido |
| ¿Evalúan en serio? | Sandbox creados, despliegues en un clic, clones con compose | Eventos del sandbox / GHCR pulls | No medido |
| ¿Apoyan? | Sponsors activos, MRR de Sponsors, donaciones puntuales | GitHub Sponsors + libro de fondos | Se desconoce el número actual (dato de Cristian) |
| ¿Confían? | Estrellas, forks, PRs externas, issues de terceros | GitHub | Sin línea base |
| ¿Funciona la prueba? | % de evaluadores que completan "Evalúa en 1 hora" | Prueba con personas | No medido |
| ¿Se cumple lo prometido? | SLA real de primera revisión en simulacros | `/transparencia` | No existe |

Regla: toda cifra publicada lleva fuente y fecha; "no medido aún" es una respuesta válida. Nada de métricas de impacto humano sin piloto.

### 8.8 Programas y financiación (orden realista; informe 07)

| Programa | Estado según informe 07 | Acción en este plan |
|---|---|---|
| **Neon Open Source Program** | Elegible hoy (créditos; pide logo y Sponsors activo) | Aplicar en I2 |
| **Vercel OSS** | Cerrado, reapertura en enero (fecha NO VERIFICADA); exige Code of Conduct | Preparar en I1-I2 (CODE_OF_CONDUCT) y aplicar cuando abra |
| **Digital Public Goods (DPG)** | Mayor retorno; 9 indicadores, revisión ~30 días; brechas: independencia de plataforma, exportación de datos, privacidad, Do No Harm | Expediente con mapa de evidencias en I4-I6; **verificar la Review Policy** (licencias aceptadas, criterios finos) |
| **GitHub Secure Open Source Fund** | "Tal vez": pide tracción y gobernanza | Aplicar hacia el día 60-90 con Scorecard + pentest + gobernanza |
| **Claude for OSS** | Poco probable sin tracción | Dejar para después |
| NLnet, Sovereign Tech, Prototype Fund, Google.org, Claude/Microsoft for Nonprofits | Cerrado/no elegible (informe 07) | No gastar tiempo |

No cambiar la licencia MIT: sería reducir alcance, **DECISIÓN PENDIENTE de Cristian (3 confirmaciones)**.

---

## 9. Métricas de éxito y métricas de daño

### 9.1 Éxito (outcomes)

| Capa | Métrica | Meta propuesta (a validar; no son hechos) |
|---|---|---|
| Adopción | Evaluaciones completadas/mes | Línea base primero; meta = definirla tras 4 semanas de medición |
| Apoyo | Sponsors activos, retención 90 días | Definir tras línea base; **no copio metas inventadas** |
| Credibilidad | Gates 0 y 1 cumplidos; PRs externas | Gate 0 en 6 semanas; Gate 1 en 10 |
| Producto | Tiempo de completar "Pedir ayuda" (P1) | ≤ 45 s en 5 pruebas |
| Producto | Tareas del coordinador: tiempo para ver y tomar el caso más urgente | ≤ 10 s en 3 pruebas |
| Calidad | Cobertura combinada medida; mutación `reveal.ts` | ≥ umbrales de `vitest.config.ts`; `reveal` de 57 % a ≥ 75 % |
| Operación (si hay piloto) | % de casos cerrados por una org en X h en zona con cobertura | X a definir con la organización aliada |
| Operación | SLA de primera revisión cumplido | ≥ 95 % de alertas revisadas dentro del SLA **publicado** durante simulacros y piloto |

### 9.2 Daño (se miden con la misma seriedad que el éxito; cualquiera en rojo detiene el despliegue)

| Métrica de daño | Umbral de parada | Cómo se detecta |
|---|---|---|
| SOS sin revisión humana dentro del SLA publicado | > 5 % en una semana → SOS vuelve a N0 | `/transparencia` + alertas |
| Incidentes de privacidad (PII visible a quien no debía) | **Cualquiera** → incidente + runbook de brecha | Auditoría de reveals, logs |
| Doxxing / reporte falso de tercero que expuso a alguien | Cualquiera → revisión de controles | Reportes, verificación humana |
| Promesas incumplibles en copy ("ayuda en camino", "24/7") | Cualquiera → build rojo | Lint de copy y tests |
| Pines con precisión > 500 m mostrados como exactos | Cualquiera | Test del invariante |
| Falsas alarmas que desvían recursos | Tasa > umbral que fija la organización aliada | Cierres "falsa alarma" |
| Quejas de usuarios por no recibir respuesta | Cualquiera se revisa; patrón = parar | Canal de feedback visible |
| Cifras/impacto publicados sin fuente | Cualquiera → retirar y corregir | Revisión de contenido (`llm-judge` sobre copy) |
| Datos de demo confundidos con reales | Cualquiera → banner/rotulado reforzado | Pruebas de comprensión |

---

## 10. Estrategia de lanzamiento responsable

Principio: **piloto por zona, escala progresiva, y reversibilidad en un minuto.**

| Fase | Quién la ve | Condición de entrada | Condición de salida / parada |
|---|---|---|---|
| **L0 · Silencioso** | Cristian + 5 personas ajenas | Gate 0 parcial | Pruebas de comprensión hechas |
| **L1 · Público demo** | Cualquiera, **solo demo** | Gate 0 | Difusión controlada (un evento); sin SOS real |
| **L2 · Sandbox y auto-alojamiento** | Empresas/ONG técnicas | Gate 1 | Primeras evaluaciones externas |
| **L3 · Piloto cerrado** | Una organización aliada y sus voluntarios, casos de prueba | Gate 2 parcial: convenio, coordinadores, abogado | Simulacros con SLA medido |
| **L4 · Piloto de zona** | Población de **un municipio o barrio**, N1 activo en horario | Gate 3 | Cualquier métrica de daño en rojo → N0 |
| **L5 · Ampliación** | Zona por zona, solo donde exista organización aliada | Gate 3 repetido por zona | Revisión mensual |

Reglas:
- **Un solo evento de lanzamiento público** (Show HN con la demo probable, post técnico, LinkedIn, comunidades civic tech LATAM) y **solo cuando** estén demo, README EN/ES con GIF, SECURITY.md, `/apoyar` e issues `good first issue` (informe 07). No se piden votos; no se infla.
- **No** lanzar la difusión masiva durante una emergencia real sin tener N1 activo: atraería tráfico de personas afectadas a un sistema que no las atiende.
- **Estacionalidad:** 24 dic-6 ene en Colombia baja la disponibilidad de contrapartes (supuesto razonable; **no verificado**). El lanzamiento no debe caer ahí.
- **Dos clases de despliegue**, nunca mezclados: demo (`demo`) y piloto (`piloto`; BD nueva; OPERACION §5.4).
- **Matriz de reversión:** apagar SOS (interruptor), volver a demo, retirar la difusión, comunicar. Documentada y ensayada.

---

## 11. Orden de entrega: iteraciones de 1-2 semanas con valor visible

Supuesto de capacidad: un desarrollador principal (Cristian) usando el workflow multi-agente; 2 semanas por iteración. **Las fechas son estimaciones, no compromisos**; se recalibran tras I1. Cada iteración cierra con: (a) algo que Cristian puede enseñar, (b) `tech-lead-senior + senior-security-auditor + senior-qa-engineer` en paralelo → `llm-judge`, (c) CI verde.

| It. | Fechas | Tema | Entregables (Must en negrita) | Valor visible para el que mira |
|---|---|---|---|---|
| **I0 (esta semana)** | 15-19 dic | Decisiones y desbloqueo | **Confirmar decisiones de sección 13**; ejecutar CI en Actions; mergear PR #12 (decide Cristian); pedir referencias visuales; abrir E9 (lista de 5 organizaciones a contactar) | Nada público; el proyecto deja de estar "sin merge" |
| **I1** | 22 dic-9 ene (con parada navideña, 1-2 semanas efectivas) | Confianza mínima + inicio de demo | **E0 completo** (SECURITY, CoC, CONTRIBUTING, GOVERNANCE, CHANGELOG, release v0.2.0, 10 issues); **D1.1 y D1.5**; README nuevo (borrador); aplicación a Neon OSS | Repo con aspecto profesional; release; README claro |
| **I2** | 12-23 ene | Sistema visual + `/apoyar` v1 | **U3.1** (tokens, tipografía, componentes) validado con Cristian; **S2.1/S2.3** `/apoyar` con tiers y libro de fondos; **L10.1 borrador**; SelectorLugar ola 1 (CO + país); spike i18n y spike Serwist | Primera pantalla rediseñada; página para apoyar con transparencia |
| **I3** | 26 ene-6 feb | Demo de 30 segundos + `/para-empresas` | **D1.2/D1.3/D1.4** (panel de ejemplo en un clic, recorrido, SOS simulado); **S2.2** `/para-empresas` v1; analítica sin cookies; `/transparencia` v1 | **Gate 0.** Se puede compartir un enlace y entenderlo solo |
| **I4** | 9-20 feb | Flujo "Pedir ayuda" y SelectorLugar | **U3.2/U3.3** flujo ≤ 3 pantallas y matriz responsive; **P5.1/P5.2** SOS Nivel 0; G4.2 ola 1 completa; vercel OSS (si abrió) | Flujo central rápido; SOS honesto Nivel 0 |
| **I5** | 23 feb-6 mar | Auto-alojamiento y sandbox | **H11.1/H11.2/H11.3**; SBOM + Scorecard + imagen GHCR; pruebas de despliegue por 2 personas ajenas | **Gate 1.** Una empresa puede probarlo en 1 hora |
| **I6** | 9-20 mar | Panel y offline | **U3.5** panel rediseñado; **O6.1** service worker + cola P5.4; i18n en/pt (nivel B/C) con revisor | PWA instalable; panel con reloj |
| **I7** | 23 mar-3 abr | SOS Nivel 1 técnico y API | **P5.3/P5.5/P5.6** cola prioritaria con interruptor (desactivado por defecto); A8.1 API v1 + OpenAPI; TWA interna | SOS completo en código, apagado hasta Gate 3 |
| **I8** | 6-17 abr | **Lanzamiento público (L1/L2)** | Post técnico, video 90 s, README EN/ES con GIF, Show HN; solicitud DPG (expediente) y GitHub SOSF | Evento de difusión único; métricas de embudo |
| **I9+** | desde 20 abr | Piloto y operación | Simulacros con organización aliada; abogado; entidad; Gate 2 → Gate 3 en una zona; ADM1/ADM2 mundial por olas; Play closed test; Expo solo si un piloto lo exige | El proyecto empieza a ser operado |

Notas críticas:
- **Paralelo a todas las iteraciones:** E9 (organizaciones) y E10 (abogado) corren desde I0. Son los que determinan cuándo pasa algo real.
- **Las fechas de I8 dependen de que Gate 0 y Gate 1 estén verdes**; si no, el lanzamiento se mueve. No se lanza para "cumplir fecha".
- Si Cristian solo puede dedicar medio tiempo, las iteraciones duran 3-4 semanas; el orden se mantiene.

---

## 12. Lo que NO se puede entregar solo con código (y cómo cerrarlo)

| # | Qué falta | Por qué el código no lo resuelve | Cómo cerrarlo | Dueño | Plazo sugerido | Plan B |
|---|---|---|---|---|---|---|
| 1 | **Personas que respondan** (coordinadores, turnos) | Un SOS sin humanos es un buzón | Reclutar con una organización aliada o voluntarios entrenados; simulacros | Cristian + organización | Antes de Gate 3; sin fecha | SOS en N0 permanente; promover la herramienta de coordinación para quienes ya operan |
| 2 | **Convenios con organizaciones** | Nadie atiende por decreto | Proceso de la sección 7 (demo → simulacro → convenio) | Cristian | Primera conversación en I0-I2 | Piloto con colectivos pequeños o universidades |
| 3 | **Abogado colombiano de protección de datos** | Los textos legales y la base jurídica no los certifica una IA | Contratar revisión puntual con las 10 preguntas del informe 06 | Cristian | Antes de datos reales (Gate 2) | Clínica jurídica universitaria (no sustituye); piloto solo con datos agregados/ficticios |
| 4 | **Entidad legal (SAS/ESAL) o decisión de persona natural** | Responsabilidad patrimonial y fiscalidad | Consulta con contador y abogado | Cristian | Antes del lanzamiento público con datos reales | Fiscal host (comisión NO VERIFICADA) para recibir fondos |
| 5 | **DPA con Anthropic / Neon / Vercel** | Son contratos con terceros | Aceptar términos en consola, plan Pro de Vercel, verificar región y DPA de Neon | Cristian | Gate 2 | Triaje por reglas (válido), no enviar PII |
| 6 | **Cuentas de tiendas** (Google Play, Apple) | Registro con identidad, costos, closed test | Google Play primero; Apple solo tras piloto | Cristian | I7+ | PWA instalada, sin tiendas |
| 7 | **Número de WhatsApp / SMS de Puente** | Cuenta BSP/Meta y DPA internacional (DEUDA F7) | Decisión del dueño; evaluar costo/beneficio | Cristian | Después de piloto | Canal web mediado (ya existe) |
| 8 | **Pruebas de campo con dispositivos y personas reales** | La batería, la red y el estrés no se simulan | 2 horas con iPhone y Android + entrevista con operador 123/Cruz Roja | Cristian + aliada | I4-I7 | Pruebas en laboratorio con limitaciones declaradas |
| 9 | **Revisión de traducciones críticas** | Solo hablantes nativos validan la urgencia | Voluntarios revisores con firma; manifiesto `revisado:true` | Comunidad | Por ola | Caer a es/en con aviso |
| 10 | **Verificación de números de emergencia** | Dato del mundo real | Llamar/consultar fuentes primarias; fecha de consulta | Cristian | Colombia primero | Bloque "sin certeza" con 112/911 |
| 11 | **Meta financiera y costo real de infraestructura** | Solo Cristian lo sabe | Dato en 5 minutos | Cristian | I1 | Sin barra de meta |
| 12 | **Entrevistas de validación (≥10)** con municipios, ONG, aseguradoras | Demanda no se supone | Agenda de conversaciones; cartas de intención | Cristian | I2-I6 | Cambiar el segmento o el producto según lo aprendido |
| 13 | **Revisión de licencias de datos geográficos** | CC BY-SA/ODbL contagian; compatibilidad sin verificar | Abogado + mirada técnica; ETL con atribución | Cristian | Antes de publicar geo mundial | Quedarse con DANE + selector de país |
| 14 | **Cuenta de patrocinios y fiscalidad** | Operación contable | Contador | Cristian | Con el primer ingreso significativo | Libro de fondos público sin deducibilidad |

---

## 13. Fuera de alcance (Won't en esta fase) y decisiones pendientes

### 13.1 Won't, con motivo (no reabrir sin dato nuevo)

| Qué | Motivo |
|---|---|
| Otro buscador de personas desaparecidas | Ya existen y están fragmentados; datos sensibles; no es la tesis (informe 01) |
| Reconocimiento facial | Biometría, riesgo legal Ley 1581, daño potencial |
| Malla Bluetooth propia / integrar Bridgefy | Auditorías la muestran insegura (informe 01) |
| Alertas tempranas sísmicas | Aguas arriba y oficial; no es nuestra capa |
| Clonar Sahana/Ushahidi | AGPL de Ushahidi contagia; reinventar es costoso |
| Prometer rescate / "24/7" / "ayuda en camino" | Daño y responsabilidad civil (informe 06) |
| App nativa propia (Expo/Capacitor) ahora | Costo de dos UIs; riesgo Apple 5.1.5; solo con evidencia de piloto |
| Helm/Kubernetes | Sin demanda (informe 07) |
| Perfiles de personas en redes | Ya descartado en PLAN §0 (vigilancia) |
| Mostrar pines SOS en el mapa público | Doxxing; invariante |
| Operar con datos reales en la demo pública | Do No Harm |

### 13.2 DECISIONES PENDIENTES de Cristian (resumen; las marcadas con ⚠ reducen o tocan lo existente y exigen 3 confirmaciones)

1. Nombre visible del SOS ("Pedir ayuda"/"Avisar"/"Botón de pánico").
2. Publicar el SOS de forma abierta solo con N1 y Gate 3 (mi lectura: **no antes**).
3. ⚠ Relajar `Caso.codMpio` (Char(5) NOT NULL con FK) para casos fuera de Colombia, o limitar Caso a Colombia.
4. ⚠ Cualquier cambio de licencia (no recomendado).
5. Precios del tier Organización/Aliado y política de patrocinio en especie.
6. Entidad legal (SAS/ESAL) vs persona natural; fiscal host.
7. Plan Vercel (Pro) y presupuesto; Neon.
8. Retención de coordenada exacta (propuesta 7 días) y consentimiento: validar con abogado.
9. Añadir 125/112 como secundarios en Colombia tras verificación.
10. Cambiar el manifest PWA al añadir service worker (cambia la promesa de offline).
11. Analítica: propia sin cookies vs terceros.
12. Añadir tokenVersion/sesiones en BD (cambio de schema; prerrequisito para app con rol de panel).
13. Cuáles de las 5 organizaciones se contactan primero y quién habla.
14. Dedicación real semanal para recalibrar el calendario.
15. Qué nivel de "demo en vivo" aceptar costear (Neon/Vercel).

---

## 14. Riesgos del producto (los que más me preocupan)

1. **Expectativa vs capacidad:** que la gente perciba "botón de rescate". Mitigación: copy, invariantes, N0 por defecto, publicación del SLA y de lo que no existe.
2. **Sin organización que atienda no hay piloto:** cuello real, no código.
3. **Bus factor de 1** y percepción de abandono (PR sin merge, sin releases) ahuyentan patrocinadores y programas.
4. **Cifras/impacto inflados** destruyen elegibilidad DPG (Do No Harm) y confianza; todo número verificable o rotulado.
5. **Fiscalidad y responsabilidad civil de persona natural** limitan a empresas.
6. **Complejidad de i18n + CSP con nonce:** riesgo de seguridad si se compone mal con `proxy.ts`.
7. **Cobertura geográfica mundial desconocida** hasta correr el ETL; no prometer.
8. **Ventana mediática enfriándose** tras el sismo de agosto 2026 (informe 01).
9. **Varias cifras de los informes provienen de resúmenes** de búsqueda (IFRC y Cambio dieron 403); verificar en la fuente primaria antes de publicar cualquier afirmación externa.
10. **Hobby de Vercel y botón de donación:** posible uso comercial; NO VERIFICADO.

---

## 15. Oportunidades de mejora (cierre)

1. **Lo más rentable de esta semana no es código:** pedir a Cristian (a) merge del PR #12, (b) el costo mensual real de infraestructura, (c) 2-3 referencias visuales, (d) permiso para contactar a 5 organizaciones. Esos cuatro destraban más que cualquier épica.
2. **Instrumentar antes de opinar:** instalar analítica agregada sin cookies en I3 para que el ICE de este documento se recalcule con datos. Hoy el backlog está priorizado por juicio, no por medición; el ICE aquí es una apuesta.
3. **Una apuesta de diferenciación barata y creíble:** publicar el post "por qué no hicimos un botón de rescate" junto con el SOS Nivel 0 y la tabla "lo que NO existe todavía". En un espacio donde los buscadores post-sismo expusieron cédulas y biometría (informe 01), la honestidad con privacidad por diseño es el mejor argumento para S1 y S2.

> **Valoración honesta (REGLA oportunidades):** hoy Puente es un producto técnicamente sólido y mal presentado como vitrina; en 8 semanas, con las épicas E0-E3, E11 y E2 cumplidas, puede ser una de las demos de civic tech más cuidadas del ecosistema hispano (juicio mío, no medido). Hasta ahí llega lo que el código controla. Que llegue a ser una herramienta que salve tiempo a víctimas depende de personas y convenios que todavía no existen.

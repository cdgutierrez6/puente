# 12b · Coordinación según el tipo de desastre y la situación de la persona

Fecha de consulta de todas las fuentes web: **2026-12-15**. Solo investigación y diseño: no se tocó código ni archivos existentes.
Convención: **VERIFICADO** = leí la fuente primaria o el archivo del repo; **NO VERIFICADO** = lo dice un tercero, un resumen de búsqueda, o no pude abrir la fuente.
Complementa los informes 01, 02, 04, 06, 10, 11, 12 y el plan maestro 20. No repite lo que ya resolvieron (SOS, números, legal, geo, wizard v2).

---

## 0. Veredicto en 12 líneas

1. **Hoy Puente es "sismo-céntrico" sin querer.** El schema ya tiene `TipoIncidente` (SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO), pero **nada en `src/core` ni `src/app` lo lee** (revisé `incidentes/activo.ts`, `zones`, `intake`, `triage`: ninguno selecciona `tipo`). El tipo es un adorno: todos los eventos se comportan igual. El sismo solo aparece en `src/content/informacion.ts` y `/recursos`.
2. **Los datos de Colombia no respaldan centrar el producto en sismos.** Un análisis del UNFPA para 2001-2021 (vía búsqueda, **NO VERIFICADO** en el original) asigna 58 % de los eventos a inundaciones y 34,3 % a movimientos en masa. El sismo Mw 7,4 de 2026 (informe 01) es el evento más grave, no el más frecuente.
3. **Lo que cambia entre tipos de evento no es el wizard completo; son cuatro cosas:** (a) qué fichas "Qué necesitas" se ofrecen, (b) cuánto tiempo vive un caso antes de pedir re-confirmación, (c) cómo se pondera el tiempo en el triaje, (d) cómo se agrega en el mapa sin romper K=5.
4. **La persona atrapada hoy está mal servida:** "atrapados" es una casilla del paso 3 (después de elegir necesidad y personas) y el wizard no pregunta nada de lo que un rescatista necesita (cómo está atrapada, si responde, si hay peligro ahora). Propuesta: **un sub-flujo "Ficha de rescate" de 4 toques**, sin escribir.
5. **Propuesta de compatibilidad (la decisión central):** un **catálogo de fichas** (código estable) donde **cada ficha apunta a exactamente una de las 8 `CategoriaNecesidad` actuales** más un clúster humanitario. Nada se borra, `ATAJOS` y `componerTexto` siguen igual, el triaje por reglas no empeora. 26 fichas, máx. 8 visibles por amenaza.
6. **Hallazgo de privacidad en lo que ya existe:** el mapa publica `criticos` por municipio (`ListaZonas.tsx`) y el `HAVING count(*) >= 5` solo protege el **total**. Un municipio con 5 casos y 1 crítico publica "1 crítico". Sección 8.2.
7. **Hallazgo de arquitectura:** `getIncidenteActivo` devuelve "el más reciente no cerrado". Con un sismo y una temporada de lluvias a la vez (normal en Colombia), los casos nuevos caen en el último incidente abierto, sin importar su amenaza. Sección 6.4.
8. **Consejos de seguridad: todos los que verifiqué son de EE. UU. (Ready.gov, DHS/FEMA).** Para Colombia **no encontré texto primario de la UNGRD** con el consejo del atrapado (solo prensa). Hasta tenerlo, esos consejos salen marcados "fuente internacional" o no salen. Secciones 4.6 y 11.
9. **Búsqueda de desaparecidos: solo enlazar** (Cruz Roja Colombiana y Medicina Legal primero; las herramientas ciudadanas con aviso). Puente no registra personas buscadas.
10. **Animales y personas con discapacidad entran como fichas y banderas funcionales, no como diagnósticos** (dato sensible, informe 06).
11. **Lo lento (sequía, ola de frío/calor) exige invertir una intuición:** en lo súbito el riesgo es no llegar a tiempo; en lo lento el riesgo es **olvidar** al caso. El triaje de lo lento sube con la antigüedad sin atender.
12. **Puente nunca promete rescate ni tiempos.** Cada pantalla de esta propuesta conserva "llama primero al 123" y los invariantes del informe 02.

---

## 1. Lo que ya existe (leído en el repo, VERIFICADO)

| Pieza | Estado real | Consecuencia para este diseño |
|---|---|---|
| `TipoIncidente` | SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO. Guardado, **no consumido** | Se puede ampliar de forma aditiva sin romper lógica (nadie lo lee). Es la palanca más barata |
| `FaseIncidente` | AGUDA, RECUPERACION, CERRADO. `PESOS_POR_FASE` solo define AGUDA y RECUPERACION | Un evento lento no encaja bien en "AGUDA" (el impacto crece semanas) |
| `CategoriaNecesidad` | RESCATE_BUSQUEDA, MEDICO, AGUA_POTABLE, ALIMENTOS, REFUGIO, HIGIENE, COMUNICACION, OTROS | Es el contrato con triaje, matching (`OfertaAyuda.categorias`), mapa y API. **No se toca** |
| `FlagsVulnerabilidad` | ninos, adultosMayores, discapacidad, embarazadas, heridos, atrapados | `atrapados` (+200) y `heridos` (+150) ya elevan; `discapacidad` pesa solo 60 |
| Triaje por reglas | `PESO_URGENCIA` (1000/500/200/50) + `PESO_CATEGORIA` (RESCATE 300 … OTROS 10) + flags + personas (techo 100). Léxico en español: "atrapad", "sepultad", "derrumb", "enterrad"… | Una ficha cuyo padre sea OTROS pesa 10: **subestimaría** "necesitamos evacuar a alguien en silla de ruedas". Hay que resolverlo (sección 9) |
| Wizard v2 (`solicitar-v2`) | Pasos: Lugar, Necesidad (fichas = las 8 categorías), Personas (contador + 6 banderas), Ubicación, Revisión. `AvisoPeligro` ya existe. `componerTexto` genera el texto con el léxico de reglas | Es la base. Falta contexto de amenaza y el sub-flujo del atrapado |
| Mapa | `agregadoMapa`: por municipio, incidente no cerrado, `HAVING count(*) >= 5`; devuelve `total`, `criticos`, `desactualizados` | K protege el total, no los subconjuntos (8.2) |
| Índice de zona | 4 capas (ipm, amenaza, exposicion, impactoEvento), pesos por fase, renormaliza sobre capas con dato | La capa `amenaza` ya sirve para lo lento si hay dato IDEAM; falta una fase/perfil para lo evolutivo |
| Frescura | `caducaEn` + `estaDesactualizado` | Se puede variar el plazo por amenaza sin cambiar el mecanismo |
| `/recursos` e `informacion.ts` | Guía de seguridad solo de sismo | Hay que generalizar (sección 11) |
| Plan maestro | I3 (wizard v2, `componerTexto`), I8 (SOS N1/N2 con cola humana, `SOS_ATENCION`, SOS fuera de `/mapa`) | Todo lo de este informe se monta sobre I3 e I8; no los reemplaza |

---

## 2. Cómo lo hacen los sistemas reales (y qué se roba)

| Sistema | Qué hace (fuente) | Lección para Puente | Estado de la fuente |
|---|---|---|---|
| **Clusters IASC** | 11 clusters globales y 4 áreas de responsabilidad dentro de Protección; activos por país según la crisis. Líderes confirmados: Salud (OMS), Educación (UNICEF y Save the Children), WASH y Nutrición (UNICEF), Seguridad Alimentaria (FAO y WFP), Refugio (IFRC y UNHCR), Protección (UNHCR), CCCM (UNHCR e IOM; IFRC e IOM en desastres) ([UNHCR](https://emergency.unhcr.org/node/565), [resumen de búsqueda IASC](https://emergency.unhcr.org/print/pdf/node/565)) | Usar los **nombres de clúster como etiqueta de exportación** de cada ficha. No hay que inventar una taxonomía propia | Parcial: confirmé la estructura de 11+4 y varios líderes; **no** abrí la lista nominal de los 11 (la página la trae como imagen). Early Recovery, Telecom de Emergencia y Logística: líder **NO VERIFICADO** |
| **Sphere 2018** | 4 sectores vitales: abastecimiento de agua, saneamiento y promoción de higiene (WASH); seguridad alimentaria y nutrición; refugio, asentamiento y artículos no alimentarios; acción en salud ([resumen de búsqueda](https://webarchive.library.unt.edu/web/20201218012600/https://handbook.spherestandards.org/en/sphere)). Cifra de agua citada: 7,5 a 15 litros/persona/día (desglose en la página de Oxford, [enlace](https://sphereprototype.conted.ox.ac.uk/standards/watersupply/accessAndWaterQuantity.html)) | Las categorías de Puente (AGUA, ALIMENTOS, REFUGIO, HIGIENE, MEDICO) ya son los 4 sectores. **No** mostrar litros al usuario: es estándar para operaciones, no un consejo a una familia | `handbook.spherestandards.org` me devolvió 403; la lista de sectores sale de resúmenes. Las cifras de agua mezclan ediciones 2011/2018: **NO VERIFICADO** contra el handbook 2018 |
| **Humanitarian Inclusion Standards (HelpAge/CBM/HI, 2018)** | 9 estándares clave de inclusión + 7 conjuntos sectoriales; Estándar 1 = Identificación, 2 = Acceso seguro y equitativo ([listado de búsqueda](https://www.helpage.org/what-we-do/humanitarian-response/humanitarian-inclusion-standards/)) | "Identificar" a quien necesita ayuda extra es el primer paso: justifica preguntar por necesidad funcional | Contenido de cada acción: **NO VERIFICADO** (no leí el PDF) |
| **Guías IASC sobre inclusión de personas con discapacidad (2019)** | Marco de derechos; barreras actitudinales, ambientales e institucionales; acciones "must do" por sector; primeras guías humanitarias elaboradas **con** personas con discapacidad y sus organizaciones (600+ participantes) ([IASC](https://interagencystandingcommittee.org/node/40185)) | Validar las fichas de movilidad/sensorial con organizaciones de personas con discapacidad **antes** de producción (D-12b-5) | Resumen leído; acciones concretas por sector: **NO VERIFICADO** |
| **Crisis Cleanup** | Órdenes de trabajo (retirar árboles, lonas, sacar lodo, escombros) con **ícono por tipo y color por estado**; la gente no pide directo: lo hacen organizaciones que reclaman; no es para gestión de casos ni de donaciones ([resultados de búsqueda](https://crisiscleanup.zendesk.com/hc/en-us/articles/200798753-Mandatory-Training-Video)) | (a) ficha de **recuperación** "Limpiar barro/escombros/árboles" (fase RECUPERACION), (b) ícono=tipo, color=estado en panel, (c) límite explícito: Puente no es gestión de donaciones | Resumen de búsqueda; no abrí el manual oficial |
| **Sahana Eden** | Módulos de solicitudes, registro de albergues (entradas/salidas), personas desaparecidas, inventario ([resultados de búsqueda](https://archive.flossmanuals.net/sahana-eden/what-is-sahana-eden)) | Referencia del **modelo de albergue**. No copiar el registro de personas alojadas (riesgo de privacidad; Puente solo publica estado del albergue) | Material de ~2006-2010; vigencia **NO VERIFICADO** |
| **Ushahidi (Haití 2010)** | Mapeo por SMS/web; cuello de botella: mensajes en criollo haitiano que los respondedores no leían; se organizaron voluntarios para traducir y **categorizar**; luego protocolos con los respondedores ([USIP](https://usip.org/publications/2010/09/crowdsourcing-crisis-information-disaster-affected-haiti), [evaluación independiente](https://asprtracie.hhs.gov/technical-resources/resource/5358/independent-evaluation-of-the-ushahidi-haiti-project)) | **Categorizar en el origen** (fichas) elimina el cuello de botella de leer texto libre. Es el argumento de producto del "pedir ayuda sin escribir" | Las categorías exactas de Ushahidi y las cifras de la evaluación: **NO VERIFICADO** (la evaluación pide registro) |
| **IFRC GO** | Reportes de campo ligados a DREF/llamamientos; solo miembros de la Federación crean reportes ([GO wiki](https://go-wiki.ifrc.org/en/user_guide/Field_report_form)); un documento de terceros cita 24 tipos de desastre ([búsqueda](https://ifrcgo.org/monty-stac-extension/model/sources/IFRC-DREF/)) | Referencia de **vocabulario de tipo de evento**; interoperar por exportación, no por captura pública | La lista oficial de los 24 tipos: **NO VERIFICADO** (las páginas de GO no cargaron) |
| **OASIS CAP 1.2** | Categorías de evento (Geo "incl. deslizamiento", Met "incl. inundación", Safety, Rescue, Fire, Health, Env, Transport, Infra, CBRNE, Other); urgencia (Immediate/Expected/Future/Past/Unknown); severidad (Extreme…Minor); certeza (Observed/Likely/Possible/Unlikely) ([especificación](https://docs.oasis-open.org/emergency/cap/v1.2/CAP-v1.2-os.html)) | Adoptar **urgencia/severidad/certeza de CAP como vocabulario de las alertas oficiales entrantes** (no para los casos de personas). Útil para distinguir evento súbito (urgencia Immediate) de lento (Future) | VERIFICADO (leí la especificación). El plan maestro marca "ingesta CAP" como fuera de alcance hasta verificar: esto no lo cambia |
| **IPC (seguridad alimentaria)** | Escala de 5 fases (Mínima, Estrés, Crisis, Emergencia, Catástrofe/Hambruna); la clasificación de área la produce el IPC con análisis técnico ([resumen de búsqueda](https://www.ipcinfo.org/ipcinfo-website/ipc-overview-and-classification-system/ipc-acute-food-insecurity-classification/en/)) | **Puente NO calcula fases IPC.** Para sequía enlaza al IPC/FEWS NET/UNGRD. Puente aporta solo conteos agregados de solicitudes | El sitio de IPC me dio 403; fases por resumen de búsqueda |
| **LEGS (ganado en emergencias)** | 6 intervenciones: desabastecimiento controlado (destocking), servicios veterinarios, alimento, agua, refugio/asentamiento del ganado, repoblación; 3.ª edición 2023 ([LEGS](https://spherestandards.org/wp-content/uploads/LEGS-3rd-edition-2023-English.pdf)) | La ficha "Animales" se subdivide en lo que un campesino sí necesita: alimento, agua, atención veterinaria, dónde ponerlos | Los estándares en sí: **NO VERIFICADO** (solo leí la descripción) |
| **ICRC Restoring Family Links** | Ayuda a familias que perdieron contacto por conflicto, desastres o migración; llamadas gratuitas, mensajes Cruz Roja, mensajes predefinidos ("Anxious for news"), Trace the Face ([ICRC](https://www.icrc.org/en/what-we-do/restoring-family-links)). Trace the Face está pensado para migrantes y **no** permite que amigos publiquen fotos ([FAQ](https://tracetheface.familylinks.icrc.org/faq)) | Es el destino de la ficha "Busco a una persona" (con la Cruz Roja Colombiana). **No** enlazar Trace the Face para un desastre en Colombia | VERIFICADO la página del ICRC; el procedimiento específico de la Cruz Roja Colombiana: **NO VERIFICADO** |
| **Verificado 19S / Colombia Te Busca / Encontrados / Asocapitales** | Ver informe 01: herramientas ciudadanas fragmentadas en 24 h | El hueco no es otro buscador | Del informe 01; no los reabrí |

---

## 3. Taxonomía de amenazas para Puente

### 3.1 Principio

Una amenaza se describe con **cuatro atributos**, no con un nombre: (1) **perfil temporal** (súbito / lento / recurrente), (2) **cómo se atrapa la gente**, (3) **qué fichas dominan**, (4) **qué autoridad oficial informa** (la fuente de la capa `amenaza`).

### 3.2 Tabla de amenazas

Los nombres de autoridades colombianas salen de lo que leí en los informes 01/04 y en la búsqueda sobre UNGRD/IDEAM; los números de teléfono **se toman del informe 04** (123/119/132/144 VERIFICADOS contra la resolución de la CRC de 2020, vigencia posterior NO VERIFICADA).

| Amenaza | Perfil | `TipoIncidente` hoy → propuesto | Atrapamiento típico | Fichas dominantes | Fuente oficial de la capa `amenaza` |
|---|---|---|---|---|---|
| Sismo | Súbito | SISMO (existe) | Bajo escombros; colapso parcial | Atrapado, heridos, albergue, agua, comunicarme | SGC (red sismológica; `informacion.ts` ya lo cita) |
| Deslizamiento / movimiento en masa | Súbito (o progresivo: grietas) | DESLIZAMIENTO (existe) | Enterrado por tierra; vivienda colapsada; vía cortada | Atrapado, aislados, albergue, evacuar | IDEAM publica seguimiento y pronóstico de amenaza por deslizamientos en sus boletines ([IDEAM](https://ideam.gov.co/file-download/download/public/17475)) |
| Avenida torrencial | Súbito | **nuevo: AVENIDA_TORRENCIAL** | Arrastre por lodo y agua en ríos de montaña | Atrapado (lodo/agua), heridos, desaparecidos (enlace), albergue | IDEAM: define avenida torrencial como fenómeno de ríos de montaña por lluvias intensas en alta pendiente, con alertas puntuales (ej. 22-ene-2026, Dabeiba) |
| Creciente súbita / inundación | Súbito a lento | INUNDACION (existe) | Rodeados por agua; vehículo; edificio; ático | Atrapado (agua), evacuar, albergue, agua potable, higiene | IDEAM: alertas rojas por crecientes súbitas en boletines |
| Inundación lenta (planicie, temporada de lluvias) | Lento (días-semanas) | INUNDACION + perfil lento | Aislamiento prolongado | Aislados, agua, comida, animales, salud (brotes), albergue | IDEAM |
| Erupción / lahar / ceniza | Súbito con precursores | **nuevo: ERUPCION_VOLCANICA** | Techos colapsados por ceniza; zona de lahar | Evacuar, mascarillas/aire, albergue, animales | SGC (observatorios vulcanológicos: **NO VERIFICADO** en esta consulta) |
| Tsunami | Súbito | **nuevo: TSUNAMI** | Poco tiempo para llegar a zona alta | Evacuar, atrapado (agua), albergue | Autoridad nacional: **NO VERIFICADO** |
| Incendio forestal | Súbito, evoluciona en horas-días | INCENDIO (existe; hoy mezcla estructural y forestal) | Encerrado por el fuego; humo | Evacuar, aire/mascarillas, animales, atrapado (fuego) | IDEAM publica seguimiento de incendios en sus boletines |
| Tormenta / ciclón / vendaval | Súbito con aviso | **nuevo: TORMENTA** (cubre ciclón de San Andrés, vendavales) | Techos, árboles, vía cortada, mar | Refugio (techo), aislados, sin luz, evacuar | IDEAM / pronóstico de ciclones: **NO VERIFICADO** |
| Sequía | Lento (meses) | **nuevo: SEQUIA** | No hay atrapamiento; hay **aislamiento hídrico** | Agua, comida, animales/ganado, medios de vida, salud | IDEAM + evaluaciones departamentales (la OCDE 2019 dice que solo hay evaluaciones departamentales de sequía, [OCDE](https://www.oecd.org/es/publications/2019/07/risk-governance-scan-of-colombia_dcd22986/full-report/component-8.html), **NO VERIFICADO** hoy) |
| Ola de calor | Lento (días) | **nuevo: OLA_CALOR** | Personas encerradas sin ventilación | Persona enferma por calor, agua, adultos mayores | IDEAM |
| Ola de frío / helada | Lento (días) | **nuevo: OLA_FRIO** | Aislamiento en vehículo/zona alta | Abrigo, persona enferma por frío, animales | IDEAM |
| Avalancha de nieve | Súbito | Fuera del alcance de Colombia hoy | Enterrado bajo nieve | Atrapado | **NO VERIFICADO** (no investigué; las cifras de supervivencia que circulan no se usan) |
| Otro / mixto | Variable | OTRO (existe) | — | Universales | — |

**Decisión técnica:** ampliar el enum es **aditivo** (nadie lo lee hoy) y de bajo riesgo, pero exige migración en la cola M (plan maestro, regla de una migración a la vez) y actualizar `src/core/domain/enums.ts`. El **perfil temporal no se guarda**: se deriva en código (`perfilTemporal(tipo)` → SUBITO | LENTO | RECURRENTE) para no desincronizar dos columnas. Un evento sin tipo conocido (OTRO) se trata como SUBITO por seguridad.

### 3.3 Qué cambia entre súbito y lento (el cuadro de decisiones)

| Dimensión | Súbito (sismo, avenida torrencial, erupción, tsunami, deslizamiento) | Lento (sequía, inundación lenta, ola de frío/calor) |
|---|---|---|
| Riesgo dominante | No llegar a tiempo a quien está en peligro de muerte | **Olvidar** a quien espera; la necesidad se acumula |
| Primera pantalla | "¿Estás a salvo ahora?" + 123. Ficha ATRAPADO primera | "¿Qué te falta y desde cuándo?" Fichas de sustento primero (agua, comida, animales) |
| Pregunta de tiempo | "¿Hace cuánto pasó?" (menos de 1 h / hoy / ayer / más) | "¿Desde cuándo te falta?" (hoy / esta semana / más de 2 semanas) |
| Vida del caso (`caducaEn`) | Corta (horas a pocos días) antes de re-confirmar. **Propuesta de partida, sin fuente; calibrar con coordinadores** | Larga (días a semanas). Re-confirmar con "¿sigues necesitando esto?" |
| Triaje y tiempo | La urgencia sube el score fijo; el reloj es informativo | Bono por antigüedad sin atender (8.4) |
| Fases | AGUDA domina (peso de impacto 0,5) | Más peso a amenaza/exposición y vulnerabilidad estructural (ipm) desde el inicio |
| Mapa | Zonas con casos críticos nuevos; mucha rotación | Tendencia semanal; zonas rurales dispersas: roll-up regional (8.2) |
| Panel | Cola con reloj, vista "Atrapados" | Tablero por ficha y por semana; recontacto automático |
| Evacuación | Inmediata y local (lo decide la autoridad) | Preventiva; puede ser traslado de ganado y familias |
| Alerta oficial entrante (CAP) | urgencia Immediate/Expected | urgencia Future; certeza Possible/Likely |

---

## 4. La persona atrapada o enterrada: diseño completo

### 4.1 Cuatro hechos que mandan el diseño

1. **El atrapado casi nunca es quien reporta.** Bajo escombros no hay red ni batería ni a veces conciencia; reporta un familiar, vecino o transeúnte. El wizard ya distingue `AUTO_REPORTE` y `TERCERO` (`porOtraPersona`): para atrapados hay que **poner TERCERO como camino principal**, no secundario.
2. **Lo que el rescatista necesita no es texto libre**: dónde exactamente (edificio, piso, lado), cuántos, si responden, qué hay alrededor (gas, agua, fuego, estructura inestable), desde cuándo. Todo eso cabe en fichas.
3. **El síndrome de aplastamiento hace que el tiempo y el estado médico importen para el rescatista, no para el ciudadano.** El grupo médico de INSARAG (nota de marzo de 2023) sostiene, según un resumen de búsqueda, que todo atrapado en una estructura colapsada debe considerarse con síndrome de aplastamiento hasta demostrar lo contrario ([PDF INSARAG](https://www.insarag.org/wp-content/uploads/2023/03/Attachment-C-MWG-The-Medical-Management-of-the-Entrapped-Patient-with-Crush-Syndrome-final-draft-March-2023.pdf); **NO VERIFICADO**: el PDF no se pudo leer). Implicación de producto: el panel muestra al coordinador "reporte con persona atrapada; avisar al organismo de socorro que probablemente requiera personal médico en la extracción". Puente **no** da instrucciones médicas al ciudadano sobre esto.
4. **No hay reloj de supervivencia confiable.** Una nota de prensa (Publimetro, 14-ago-2026) dice que no existe un tiempo exacto y que depende de aire, líquidos, temperatura y lesiones, sin citar fuente. Por tanto: **Puente no muestra ni usa tiempos de supervivencia** (ni las cifras de avalancha que circulan: NO VERIFICADO).

### 4.2 Modos de atrapamiento (catálogo que usa la ficha de rescate)

| Código | Texto en pantalla | Ejemplo | Amenazas donde se ofrece |
|---|---|---|---|
| `ATR_ESCOMBROS` | Bajo escombros o una estructura caída | Edificio, techo, losa | sismo, tormenta, erupción (ceniza), deslizamiento |
| `ATR_TIERRA` | Bajo tierra, lodo o piedras | Ladera, avenida | deslizamiento, avenida torrencial, erupción (lahar) |
| `ATR_AGUA` | Rodeados por el agua, no se puede salir | Casa, techo, vía | inundación, avenida, tsunami, tormenta |
| `ATR_VEHICULO` | Dentro de un vehículo | Carro en agua, vía derrumbada, helada | inundación, deslizamiento, ola de frío |
| `ATR_FUEGO_HUMO` | Rodeados por fuego o humo | Incendio forestal o de vivienda | incendio |
| `ATR_AISLADO` | Aislados: la vía o el puente quedó cortado | Vereda, comunidad | deslizamiento, inundación, tormenta |
| `ATR_OTRO` | Otro lugar cerrado o sin salida | Sótano, pozo, mina | todas |

Se guarda como **subtipo de la ficha ATRAPADO**; todos tienen padre `RESCATE_BUSQUEDA` y activan la bandera `atrapados` automáticamente. `ATR_AISLADO` baja la urgencia mínima a URGENTE (la gente no está en peligro inmediato de muerte); el resto sube a CRITICO_VIDA.

### 4.3 Flujo para quien reporta (UX, textual, sin escribir)

**Entrada:** botón fijo en inicio y en `/solicitar`: "Alguien está atrapado" (mismo peso visual que "Pedir ayuda"). Solo texto de acción; el ícono existente `rescate`/`advertencia`.

```
PANTALLA A · Llamar primero (siempre)
  [ Llamar al 123 ]  (tel:, grande; números secundarios del informe 04)
  "Puente no es una línea de emergencia y no podemos asegurar respuesta."
  Con SOS_ATENCION != ACTIVA: "Ahora mismo no hay coordinador de turno en tu zona. Llama al 123."
  (reutiliza el copy y el invariante del plan I8 / informe 02; va ANTES de pedir datos)
  [ Ya llamé / No puedo llamar ] -> sigue

PANTALLA B · ¿Quién está atrapado?
  ( ) Yo     ( ) Otra persona        <- si "Yo": consentimiento; si "Otra": base interés vital
  Con "Yo": además botón "Cómo hacerme oír" (5.3)

PANTALLA C · Ficha de rescate (4 toques; nada obligatorio salvo C1)
  C1 ¿Cómo está atrapada?   [fichas: ATR_ESCOMBROS · ATR_TIERRA · ATR_AGUA · ATR_VEHICULO · ATR_FUEGO_HUMO · ATR_AISLADO · ATR_OTRO]  (filtradas por amenaza)
  C2 ¿Cuántas personas?     [ − 1 + ]  (reutiliza el contador)
  C3 ¿Responde o se oye?    [ Responde a golpes/voz ] [ Se oye pero no responde ] [ No se oye / no sé ]   <- señal para el rescatista, NO para decidir prioridad
  C4 ¿Hay peligro ahora?    [ Sube el agua ] [ Fuego cerca ] [ Olor a gas ] [ Se sigue cayendo ] [ Ninguno / no sé ]  (varias)
  (opcional) ¿Hay heridos visibles? (reutiliza ficha "Heridos"); ¿niños, adulto mayor, embarazada, movilidad reducida?

PANTALLA D · Dónde (lo más importante; ver 4.5)
  Selects (país→depto→municipio) como hoy, + "Usar mi ubicación" (accuracy ≤ 500 m o se degrada, regla del informe 02)
  + fichas de referencia: [Edificio] [Casa] [Vereda/finca] [Vía] ; piso: [Sótano][1][2-3][4 o más] ; lado: [Frente][Atrás][No sé]
  Dato libre opcional: "¿Qué hay cerca?" (texto corto; el único campo de texto, opcional)

PANTALLA E · Enviar
  Texto compuesto por `componerTexto` ("Hay personas atrapadas. …"), idempotencyKey, cola offline.
  Mensaje de confirmación: "Recibimos tu aviso. Seguimos sin poder asegurar cuándo llegará ayuda. Si puedes, llama al 123."
  NUNCA "ayuda en camino".
```

**Reglas de este flujo:**
- Sin CAPTCHA (bloquearía a la víctima; plan I8 / informe 02).
- Orden: lo mínimo viable (tipo de atrapamiento + municipio) se envía **primero** y lo demás se **añade** después (envío progresivo con `idempotencyKey` y PATCH), porque si se corta la red lo importante ya salió. Esto es una mejora **de diseño** sobre el contrato actual (un solo POST); requiere API v1 (decisión D-12b-3).
- El reporte de atrapado **no sale en el mapa público** (invariante vigente: SOS/rescate fuera de `/mapa`). Solo se agrega como "personas atrapadas reportadas: sí/no" a nivel de región si K≥5 (8.2).
- Un caso "atrapado" se promueve a la cola prioritaria del panel y **no** se cierra por caducidad automática: caduca solo por decisión humana (cierre con motivo), porque "desactualizado" ≠ "resuelto".

### 4.4 Si quien reporta SÍ es la persona atrapada

| Escenario | Qué hace Puente | Fuente |
|---|---|---|
| Tiene red | Mismo flujo, en 2 pantallas (A y C1+D); luego "Cómo hacerme oír" | — |
| Sin red o red intermitente | El reporte se guarda localmente y sale solo (informe 05/02). Ofrece enlace `sms:` prellenado al contacto de confianza con **Plus Code** (informe 02). No existe número de Puente | Informe 02 |
| Batería baja | Pantalla de bajo consumo: fondo oscuro, sin animación, un solo botón. La recomendación "ahorre batería" **no** se puede dar de forma verificable: NO VERIFICADO | — |

### 4.5 Ubicación para un atrapado

- La ubicación exacta es el dato más sensible y el más vital. Se cifra (informe 11) y se **revela solo con auditoría** a quien promueve el caso; se purga al cerrar o a los 7 días (propuesta del informe 02, plazo sujeto a abogado).
- Para estructuras colapsadas, un municipio no basta: se necesita **dirección o referencia**. Por eso la pantalla D acepta fichas de referencia (tipo de lugar, piso, lado) y **texto libre opcional** (el único). El texto libre se trata como input adversario y PII (ya es así en `solicitudSchema`).
- **Deduplicación por edificio:** varios familiares reportan el mismo derrumbe. El panel agrupa por distancia y tiempo (propuesta de umbral: a calibrar, sin fuente) y muestra "3 reportes de la misma zona" en vez de 3 filas. Esto evita que 8 llamadas parezcan 8 derrumbes y tapen a otros.

### 4.6 Consejos para la persona atrapada (solo con fuente)

Los siguientes consejos los leí en Ready.gov (sitio oficial del Departamento de Seguridad Nacional de EE. UU.) el 2026-12-15. **Son consejos de una autoridad extranjera.** No encontré texto primario de la UNGRD sobre qué hacer atrapado bajo escombros: solo un medio (El Universal) le atribuye a la UNGRD "proteger boca y nariz para no inhalar polvo" ([enlace](https://www.eluniversal.com.co/cartagena/que-debo-hacer-en-medio-de-un-temblor-sismo-o-terremoto-YM8349177), **NO VERIFICADO** en la UNGRD).

| Situación | Consejo (paráfrasis) | Fuente | Estado |
|---|---|---|---|
| Atrapado tras un sismo | Enviar un mensaje de texto o golpear una tubería o pared; cubrirse la boca con la camisa; usar un silbato en vez de gritar | [Ready.gov/earthquakes](https://www.ready.gov/earthquakes) | VERIFICADO (fuente EE. UU.). Fuente colombiana: NO VERIFICADO |
| Atrapado en vehículo por agua | Si el agua sube dentro del coche, subir al techo; permanecer dentro si el vehículo está atrapado en agua en movimiento | [Ready.gov/floods](https://www.ready.gov/floods) | VERIFICADO (EE. UU.). Ojo: puede contradecir guías de otras autoridades (se dice a menudo "abandone el vehículo"); no lo verifiqué. **No publicar sin la regla de la autoridad local** |
| Atrapado en edificio por agua | Ir al nivel más alto; subir al techo solo si es necesario y señalar; no entrar a un ático cerrado | Ready.gov/floods | VERIFICADO (EE. UU.) |
| Atrapado por incendio forestal | Llamar al servicio de emergencias y dar la ubicación; encender luces para ser visto; la respuesta puede demorarse o ser imposible | [Ready.gov/wildfires](https://www.ready.gov/wildfires) | VERIFICADO (EE. UU.) |
| Atrapado en vehículo en una tormenta de nieve o frío | Quedarse dentro del vehículo | [Ready.gov/winter-weather](https://www.ready.gov/winter-weather) | VERIFICADO (EE. UU.) |
| Alguien ve a otros atrapados por un deslizamiento | Revisar si hay heridos o atrapados **sin entrar** al área directa del deslizamiento; dirigir a los rescatistas hacia ellos | [Ready.gov/landslides-debris-flow](https://www.ready.gov/landslides-debris-flow) | VERIFICADO (EE. UU.) |

**Contradicción a registrar (regla "si dos fuentes se contradicen, dilo"):** circulan guías que dicen "grite como último recurso"; Ready.gov dice silbato en lugar de gritar. No tengo fuente primaria de la versión "grite" (**NO VERIFICADO**), así que Puente no la usa. Y el consejo de vehículo en agua (quedarse vs. abandonar) depende de si el agua es de movimiento rápido; esa decisión no la toma Puente.

**Recomendación de producto:** la pantalla "Cómo hacerme oír" se publica con **solo** lo verificado (texto, golpear, silbato, cubrir la boca) rotulado "Consejo de Ready.gov (EE. UU.). Si tu autoridad local dice otra cosa, sigue a tu autoridad". Para Colombia se pide a la UNGRD el texto oficial (D-12b-6). Cada consejo es un objeto con campos obligatorios (ver 10.3), por lo que no se puede publicar uno sin fuente y fecha.

### 4.7 Para el voluntario o vecino (el que quiere "ayudar a sacar")

- Mensaje fijo, antes de cualquier botón: "No muevas escombros ni entres en una zona colapsada o en un deslizamiento. Llama al 123 y dile a los rescatistas dónde está la persona." Respaldado por Ready.gov (deslizamientos: "no entrar en el área directa") y por una nota de prensa que atribuye a la UNGRD pedir agotar la búsqueda de sobrevivientes antes de remover escombros ([Cambio](https://cambiocolombia.com/pais/articulo/2026/8/ungrd-pide-agotar-busqueda-de-sobrevivientes-antes-de-retirar-escombros-tras-el-sismo): 403, solo leí el titular en resultados de búsqueda; **NO VERIFICADO** el contenido).
- INSARAG define niveles de capacidad de USAR (liviano, medio, pesado) en su Manual B ([insarag.org](https://www.insarag.org/guidelines)): ese vocabulario es **para el panel** si una organización USAR lo quiere ("capacidad: liviano/medio/pesado"). El detalle de los niveles: **NO VERIFICADO** (no abrí el manual).

---

## 5. Categorías de necesidad: el catálogo final de fichas

### 5.1 Reglas de diseño

1. **Compatibilidad dura:** cada ficha tiene un solo `padre` ∈ las 8 `CategoriaNecesidad` actuales. El API, el triaje, `OfertaAyuda.categorias`, el mapa y `ATAJOS` siguen funcionando.
2. **Sin escribir:** cada ficha es un toque. Las únicas entradas de texto son opcionales (referencia de ubicación, teléfono).
3. **Máx. 8 fichas visibles** por amenaza (una cuadrícula de 2×4 en 320 px) + "Ver más necesidades". La ficha **ATRAPADO** va primera y fija cuando la amenaza es súbita.
4. **Clúster como etiqueta de exportación,** no como UI. Los coordinadores de ONG filtran por clúster; la persona nunca ve la palabra "clúster".
5. **Pregunta por necesidad funcional, nunca por diagnóstico** (informe 06: salud + ubicación = dato sensible). "Necesita ayuda para caminar", no "tiene parálisis".
6. **Una necesidad que no es de la persona se redirige** (buscar a alguien, reportar un peligro): no genera Caso.

### 5.2 El catálogo (26 fichas)

Íconos: "existente" = nombre ya en `NombreIcono` (leído en `respuestas.ts`); "nuevo" = hay que dibujarlo (T1.x de diseño).
Clúster: nombre del clúster IASC (VERIFICADO el sistema de 11; la asignación a cada ficha es mía).

| # | Código | Etiqueta (es-CO) | Ícono | Padre (`CategoriaNecesidad`) | Clúster | Urgencia mínima | Notas |
|---|---|---|---|---|---|---|---|
| 1 | `ATRAPADO` | Alguien está atrapado | `rescate` (existente) | RESCATE_BUSQUEDA | Búsqueda y rescate (INSARAG; fuera de los 11 clusters) | CRITICO_VIDA (URGENTE si `ATR_AISLADO`) | Abre la ficha de rescate (4.3). Activa bandera `atrapados` |
| 2 | `HERIDOS` | Hay heridos | `herido` (existente) | MEDICO | Salud | URGENTE | Activa bandera `heridos` |
| 3 | `ENFERMO_GRAVE` | Alguien está muy enfermo (calor, frío, humo, fiebre) | `salud` (existente) | MEDICO | Salud | URGENTE | Cubre golpe de calor, hipotermia, intoxicación por humo/ceniza (síntomas en Ready.gov: [heat](https://www.ready.gov/heat), [winter](https://www.ready.gov/winter-weather)) |
| 4 | `MEDICINAS` | Medicinas o equipos médicos (oxígeno, insulina) | `salud` + variante (nuevo) | MEDICO | Salud | MODERADO (URGENTE si depende de un equipo) | "Insulina" ya está en el léxico de reglas |
| 5 | `EMBARAZO_BEBE` | Embarazo, parto o bebé recién nacido | `embarazada` (existente) | MEDICO | Salud / Nutrición | URGENTE | Activa banderas `embarazadas`/`ninos` |
| 6 | `BROTE` | Varias personas con diarrea o fiebre | `salud` (nuevo variante) | MEDICO | Salud | MODERADO | Señal **agregada** de brote (inundación y sequía). Solo aparece en 8.2 si K≥5 |
| 7 | `AGUA` | Agua para tomar | `agua` (existente) | AGUA_POTABLE | WASH | URGENTE | Sphere: 7,5-15 L es estándar operativo; no mostrarlo |
| 8 | `COMIDA` | Comida | `comida` (existente) | ALIMENTOS | Seguridad alimentaria | MODERADO | — |
| 9 | `COMIDA_BEBE` | Leche o comida para bebés y niños pequeños | `comida` (nuevo variante) | ALIMENTOS | Nutrición | URGENTE | Léxico: "leche", "formula" (existente) |
| 10 | `SUSTENTO` | Perdimos la cosecha, los animales o el trabajo | `comida` (nuevo) | ALIMENTOS | Seguridad alimentaria / Recuperación temprana | MODERADO | Dominante en sequía, helada, inundación lenta; fase RECUPERACION |
| 11 | `REFUGIO` | Un lugar donde quedarnos | `refugio` (existente) | REFUGIO | Refugio / CCCM | URGENTE | — |
| 12 | `COBIJAS_ABRIGO` | Cobijas, abrigo o colchonetas | `refugio` (nuevo variante) | REFUGIO | Refugio (artículos no alimentarios) | MODERADO | Dominante en ola de frío |
| 13 | `CASA_DANADA` | Mi casa está dañada y no sé si es segura | `refugio` (nuevo) | REFUGIO | Refugio | MODERADO | Pide inspección estructural. Coherente con la FAQ vigente ("no reingreses hasta que alguien capacitado revise") |
| 14 | `HIGIENE` | Baños, jabón, artículos de higiene | `higiene` (existente) | HIGIENE | WASH | MODERADO | — |
| 15 | `MASCARILLAS` | Mascarillas o aire limpio (humo, ceniza) | `higiene` (nuevo variante) | HIGIENE | Salud / WASH | MODERADO | Ready.gov: mascarilla N95 para ceniza y humo ([volcanes](https://www.ready.gov/volcanoes), [incendios](https://www.ready.gov/wildfires)) |
| 16 | `COMUNICAR` | Comunicarme (sin señal, sin batería, sin luz) | `telefono` (existente) | COMUNICACION | Telecomunicaciones de emergencia | MODERADO | Léxico: "no hay luz", "sin bateria" |
| 17 | `SALIR` | Necesitamos salir de aquí (evacuación o transporte) | `advertencia` (nuevo variante) | **OTROS** (ver 9.2) | Logística | URGENTE | La evacuación la ordena y ejecuta la autoridad ([Ready.gov: evacuar cuando lo diga la autoridad](https://www.ready.gov/wildfires)); la ficha **solo avisa** que alguien necesita ayuda para salir |
| 18 | `AYUDA_MOVILIDAD` | Alguien no puede caminar o necesita ayuda para salir | `mayor`/`personas` (nuevo) | OTROS | Protección (inclusión) | URGENTE | Activa bandera `discapacidad`. Preguntar "¿qué necesita?", no el diagnóstico |
| 19 | `AYUDA_SENSORIAL` | Alguien no ve, no oye o necesita información de otra forma | nuevo | OTROS | Protección (inclusión) | MODERADO | Validar con organizaciones de personas con discapacidad (D-12b-5) |
| 20 | `ANIMALES` | Animales en peligro o sin alimento (mascotas, ganado) | `animal` (nuevo) | OTROS | Seguridad alimentaria (la FAO co-lidera el clúster; LEGS) | MODERADO | Subfichas: alimento, agua, atención veterinaria, dónde ponerlos (LEGS) |
| 21 | `NIÑO_SOLO` | Un niño o niña está solo o separado de su familia | `nino` (existente) | OTROS | Protección (infancia) | URGENTE | **Nunca** captura datos del niño. Deriva a ICBF 141 (línea 24 h, [ICBF](https://www.icbf.gov.co/linea-141)). No crear registro con nombre |
| 22 | `RIESGO_PROTECCION` | Alguien está en riesgo (violencia, abuso) | nuevo | OTROS | Protección | URGENTE | Texto neutro, sin detalles; deriva a las líneas oficiales. Línea 155: solo vi un directorio universitario (**NO VERIFICADO**) |
| 23 | `APOYO_EMOCIONAL` | Necesito hablar con alguien | `mensaje` (existente) | OTROS | Protección (apoyo psicosocial) | MODERADO | Las líneas de salud mental: **NO VERIFICADO** (106 aparece en listas pero no pude confirmarla) |
| 24 | `LIMPIEZA` | Limpiar barro, escombros o retirar árboles | `refugio` (nuevo) | OTROS | Recuperación temprana | INFORMATIVO | **Solo fase RECUPERACION** (modelo Crisis Cleanup) |
| 25 | `BUSCO_PERSONA` | Busco a una persona | `personas` (existente) | — (no crea Caso) | — | — | **Redirige** a buscadores (sección 7) |
| 26 | `OTRA_COSA` | Otra cosa | `mensaje` (existente) | OTROS | — | INFORMATIVO | Siempre última. Es la salida de seguridad si nada encaja |

**Compatibilidad con el contrato actual (resumen):** las 8 categorías actuales mapean 1:1 a fichas #1, #2, #7, #8, #11, #14, #16, #26 con las **mismas etiquetas y frases de hoy** (`FICHA_POR_CATEGORIA`, `ATAJOS`). Las otras 18 son **refinamientos** (subtipos) que se agregan debajo del mismo padre. Las 5 de padre OTROS (#17-#24) son las que necesitan decisión sobre pesos (9.2).

### 5.3 Matriz ficha × amenaza (● visible por defecto · ○ en "Ver más" · — no se ofrece)

Columnas: Sis = sismo · Des = deslizamiento · Ava = avenida torrencial · Inu = inundación · Vol = erupción · Tsu = tsunami · Inc = incendio forestal · Tor = tormenta/ciclón · Seq = sequía · Cal = ola de calor · Fri = ola de frío.

| Ficha | Sis | Des | Ava | Inu | Vol | Tsu | Inc | Tor | Seq | Cal | Fri |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 ATRAPADO | ● | ● | ● | ● | ○ | ● | ● | ● | — | — | ○ |
| 2 HERIDOS | ● | ● | ● | ● | ● | ● | ● | ● | — | ○ | ○ |
| 3 ENFERMO_GRAVE | ○ | ○ | ○ | ○ | ● | ○ | ● | ○ | ○ | ● | ● |
| 4 MEDICINAS | ● | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ● | ● |
| 5 EMBARAZO_BEBE | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ |
| 6 BROTE | — | — | — | ○ | — | — | — | — | ● | ○ | — |
| 7 AGUA | ● | ○ | ● | ● | ○ | ○ | ○ | ○ | ● | ● | ○ |
| 8 COMIDA | ● | ○ | ○ | ● | ○ | ○ | ○ | ○ | ● | ○ | ○ |
| 9 COMIDA_BEBE | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ |
| 10 SUSTENTO | — | ○ | ○ | ○ | ○ | — | ○ | ○ | ● | ○ | ● |
| 11 REFUGIO | ● | ● | ● | ● | ● | ● | ● | ● | — | — | ● |
| 12 COBIJAS_ABRIGO | ○ | ○ | ○ | ○ | ○ | ○ | — | ○ | — | — | ● |
| 13 CASA_DANADA | ● | ○ | ○ | ○ | ○ | ○ | ○ | ● | — | — | — |
| 14 HIGIENE | ○ | ○ | ○ | ● | ○ | ○ | — | ○ | ○ | — | — |
| 15 MASCARILLAS | — | — | — | — | ● | — | ● | — | — | — | — |
| 16 COMUNICAR | ● | ○ | ○ | ○ | ○ | ○ | ○ | ● | — | — | ○ |
| 17 SALIR | ○ | ● | ● | ● | ● | ● | ● | ● | ○ | — | ○ |
| 18 AYUDA_MOVILIDAD | ○ | ● | ○ | ● | ● | ● | ● | ○ | — | ○ | — |
| 19 AYUDA_SENSORIAL | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | — | — | — |
| 20 ANIMALES | ○ | ○ | ○ | ● | ● | — | ● | ○ | ● | ○ | ● |
| 21 NIÑO_SOLO | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | — | — | — |
| 22 RIESGO_PROTECCION | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | — | — |
| 23 APOYO_EMOCIONAL | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | ○ | — | — |
| 24 LIMPIEZA (solo recuperación) | ○ | ○ | ○ | ○ | ○ | — | — | ○ | — | — | — |
| 25 BUSCO_PERSONA | ● | ● | ● | ○ | ○ | ● | ○ | ○ | — | — | — |
| 26 OTRA_COSA | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |

Hay más de 8 "●" en algunas columnas (p. ej. sismo: 1,2,4,7,8,11,13,16,25,26 = 10): el criterio de render es **máx. 8 ●** ordenados por urgencia y, si hay más, los de menor urgencia pasan a "Ver más". **ATRAPADO, HERIDOS y OTRA_COSA nunca se degradan.** Esta matriz es una **hipótesis de diseño**: la ordené por la lógica de cada evento y por las fuentes arriba, no por datos de uso. Se valida con la prueba de 5 personas del plan (T3.6) y con un coordinador de cada clúster.

### 5.4 Subfichas con respuestas cerradas (también sin escribir)

| Ficha | Preguntas cerradas (1 toque cada una) |
|---|---|
| ANIMALES | ¿Qué animales? (mascotas · ganado grande · ganado menor · aves) · ¿Qué falta? (alimento · agua · veterinario · dónde ponerlos) |
| AYUDA_MOVILIDAD | ¿Qué necesita? (que lo carguen · silla de ruedas/muleta · transporte adaptado · equipo eléctrico/oxígeno) |
| SALIR | ¿Quién necesita salir? (todos · una persona · una familia) · ¿Por dónde? (hay vía · vía cortada · solo por agua o aire — **dato para el coordinador, no promesa**) |
| SUSTENTO | ¿Qué se perdió? (cosecha · animales · trabajo/ingreso) · ¿Desde cuándo? |
| REFUGIO | ¿Qué hace falta? (techo · lugar para dormir · lugar que reciba mascotas · lugar sin escaleras) |

---

## 6. Qué cambia en cada pieza del producto

### 6.1 Flujo "Pedir ayuda" (wizard v2)

| Paso hoy | Cambio propuesto | Contrato | Riesgo |
|---|---|---|---|
| (nuevo) 0 | **"¿Qué pasó?"**: una fila de fichas de amenaza **pre-seleccionada** con el tipo del incidente activo; "Otra / no sé" siempre; se omite si solo hay un incidente activo y el usuario ya lo ve en la banda | Lee `Incidente.tipo` (hoy no se selecciona; añadir al `select` de `getIncidenteActivo`) | B |
| 1 Lugar | Igual | — | — |
| 2 Necesidad | Fichas filtradas por amenaza (5.3). Si elige ATRAPADO → sub-flujo 4.3 | `categorias` ya existente + subtipos opcionales (v1 aditivo) | M |
| 3 Personas | Las 6 banderas se conservan. **`atrapados` y `heridos` salen del paso 3 cuando ya se eligieron fichas 1 y 2** (se activan solas; el paso no las vuelve a pedir) | Mismo `FlagsVulnerabilidad` | B |
| (nuevo) ¿Desde cuándo? | 4 chips, según perfil temporal (3.3). No es PII | Campo opcional nuevo en v1 | B |
| 4 Ubicación | Para ATRAPADO: referencias de edificio/piso/lado (4.5) | Campo opcional en v1 | M |
| 5 Revisión | Muestra en lenguaje llano lo elegido; "Escribir en vez de elegir" se conserva | — | — |

**Principio:** el modo escrito (v1, `HREF_FORMULARIO_ESCRITO`) **no cambia** (REGLA #6.0).

### 6.2 Mapa y zonas (K-anonimato)

Ver sección 8: es la sección con hallazgo de privacidad.

### 6.3 Panel de coordinadores

| Vista nueva | Para quién | Contenido | Nota |
|---|---|---|---|
| **Atrapados** (cola prioritaria) | Coordinador de turno | Reloj "reportado hace…", "señal de vida reportada" (C3), peligros (C4), modo (4.2), reportes agrupados por zona, botón "Trasladar al organismo de socorro" con registro de a quién y cuándo. **Nunca** botón "ayuda en camino" | Se monta en la cola `/panel/sos` del plan I8; **no** crea otra |
| **Evacuación y movilidad** | Coordinador logístico | Fichas SALIR, AYUDA_MOVILIDAD, AYUDA_SENSORIAL; filtro por "vía cortada" | Dato para quien ejecuta la evacuación |
| **Animales** | Coordinador agropecuario / ONG animal | Ficha ANIMALES y subfichas, agrupado por vereda/municipio | Los actores colombianos (ICA, gremios, protección animal): **NO VERIFICADO**; no se nombran |
| **Por clúster** | ONG | Filtro por etiqueta de clúster + exportación con columnas tipo HXL (#sector, #affected, #adm2+code). La lista exacta del diccionario HXL **NO VERIFICADO** ([hxlstandard.org](https://hxlstandard.org/standard/dictionary)) | Alinea con el informe 01 (interoperabilidad con Kobo/ODK) |
| **Tendencia (eventos lentos)** | Coordinador / patrocinador | Casos por semana y ficha; "caso sin atender hace N días" | Alimenta el bono por antigüedad |
| **Albergues y acopio** | Coordinador logístico | Estados y atributos de la sección 10 | Decisión D-12b-4 |

**Estados del caso:** se reusan los 9 estados de `EstadoItem` (NUEVO, ASIGNADO, EN_PROGRESO, RESUELTO, DUPLICADO, FUERA_ALCANCE, HECHO_POR_OTROS, NO_COMPLETADO, YA_NO_NECESARIO). Para atrapados se propone un **subestado de texto cerrado** (no enum): `TRASLADADO_A_SOCORRO`, `SOCORRO_CONFIRMA_EN_SITIO`, `NO_LOCALIZADO`. Razón: añadir valores a un enum de estado toca el matching y el reclamo; un subestado es aditivo. Debe estar claro en todos los textos que "trasladado" significa "se avisó", no "se rescata".

### 6.4 Incidentes múltiples (hallazgo de arquitectura)

`getIncidenteActivo` hace `findFirst` por `iniciadoEn desc` entre los no cerrados. Con el sismo del 10-ago-2026 aún abierto y una creciente en otra región, un caso nuevo de inundación se asocia al incidente "más reciente" aunque sea otro evento, y el índice de zona y el mapa los mezclan.

**Propuesta (aditiva):** resolver el incidente por **zona y amenaza** (`incidente + cobertura de municipios`), con `getIncidenteActivo()` actual conservado como fallback. Mantener el invariante "no hay a la vez uno real y uno simulacro" (que sigue siendo cierto y prioritario). **Decisión D-12b-2.** No lo implemento ni lo estimo: es T2 `/sdd` porque toca intake, zonas y mapa.

---

## 7. Búsqueda de personas desaparecidas: solo enlazar

**Regla:** Puente no registra personas buscadas ni hace reconocimiento facial (informe 01 y plan maestro). La ficha `BUSCO_PERSONA` abre una página estática (sin base de datos) con tres bloques en este orden:

1. **Oficial y humanitario:** Cruz Roja Colombiana (restablecimiento del contacto familiar; ICRC dice que el servicio existe para disastres: [ICRC RFL](https://www.icrc.org/en/what-we-do/restoring-family-links), sitio de enlaces [familylinks.icrc.org](https://familylinks.icrc.org)); Medicina Legal / Registro Nacional de Desaparecidos (del informe 01; no reabierto).
2. **Mensaje predefinido:** si el usuario quiere avisar que está bien, el ICRC ofrece mensajes cortos predefinidos ("Anxious for news" y similares) que se pueden publicar en Family Links; **el procedimiento exacto para Colombia: NO VERIFICADO**.
3. **Herramientas ciudadanas, con advertencia:** Colombia Te Busca, Encontrados.co y Asocapitales aparecen en el informe 01 con riesgos de privacidad (fotos y cédulas públicas; biometría facial). Se muestran solo con la leyenda "No son oficiales. Piensa qué datos dejas". Si alguna deja de existir o cambia su operador, el enlace se quita: **estado de cada una: NO VERIFICADO desde el informe 01**.

**Señal de por qué enlazar y no construir:** las cifras de desaparecidos del sismo difieren entre fuentes (UNGRD a dos meses: 103; Medicina Legal el 29-ago: 588; prensa en las primeras dos semanas: 379 y 426; ver informe 01 y Publimetro 14-ago-2026). Un registro propio nacería con el mismo problema.

---

## 8. Mapa, zonas y K-anonimato por tipo de evento

### 8.1 Qué se publica en el mapa público (propuesta)

| Capa | Fuente de dato | Granularidad | Condición |
|---|---|---|---|
| Zonas con solicitudes (hoy) | Casos agregados | Municipio | K≥5 en el total |
| **Puntos de servicio** (albergue, acopio, punto de agua, atención médica) | Organizaciones verificadas, no personas | Punto exacto (es un sitio público) | Con estado y "verificado hace…" (sección 10) |
| **Zonas de amenaza oficial** | IDEAM/SGC/UNGRD (capa `amenaza`) | Municipio o polígono oficial | Solo con atribución |
| Alerta oficial vigente | CAP (si se verifica la ingesta) | Polígono | Fuera de alcance hoy (plan maestro) |
| Casos de atrapados / SOS | — | **Nunca** en el mapa público | Invariante vigente |

### 8.2 Hallazgo: K protege el total, no los subconjuntos

`agregadoMapa` aplica `HAVING count(*) >= 5` al total por municipio, pero devuelve y la lista pública muestra `criticos` (`ListaZonas.tsx:49`) y `desactualizados`. Un municipio con 5 casos y 1 crítico publica "1 crítico": revela que hay exactamente un caso grave, y si alguien sabe de un caso, lo identifica. Si el mapa se amplía a un desglose **por ficha** (lo que este informe propone para los coordinadores y los patrocinadores), cada celda (municipio × ficha) quedaría casi siempre bajo 5.
No verifiqué que `/mapa` sea accesible sin sesión (revisé el componente, no la ruta); si lo es, esto es una fuga real y pequeña.

**Reglas propuestas (cada una es un test de invariante, estilo plan maestro §6):**
1. **K se aplica a la celda más fina que se publica.** Si se publica `criticos`, `criticos` se suprime cuando es < K (se muestra "menos de 5" o se omite). Igual con `desactualizados`.
2. **No hay desglose público por ficha por debajo de K.** El desglose por ficha es **solo del panel autenticado**.
3. **Complemento (differencing):** si se publica "total" y "sin críticos" por separado, la resta revela el subconjunto. Publicar solo lo que supera K después de restar.
4. **Roll-up cuando el evento es disperso.** En sequía, helada o inundación rural los casos se reparten entre veredas y casi ningún municipio llega a 5: el mapa queda vacío cuando la necesidad es mayor. T3.2 ya prevé "roll-up al padre" (departamento); aplicarlo con un mensaje honesto: "Hay solicitudes en esta región, aún pocas para mostrarlas sin exponer a nadie".
5. **Rotación del umbral por tipo:** K=5 es el valor actual; **no propongo cambiarlo** (no tengo fuente para otro). Sí propongo que el umbral siga siendo una constante única (`UMBRAL_K_ANONIMATO`) y que la prueba de arquitectura impida otro literal en el código.
6. **Retraso de publicación en eventos súbitos:** publicar agregados con un desfase corto reduce el riesgo de que un observador cruce "apareció un caso a las 14:03" con "hay un derrumbe en mi cuadra". Magnitud del desfase: **sin fuente, a decidir con el abogado y el responsable de seguridad (informe 11)**.

### 8.3 Índice de zona por perfil temporal

El índice actual usa `PESOS_POR_FASE` con dos sets. Dos opciones:

| Opción | Cambio | Pros | Contras |
|---|---|---|---|
| **A (recomendada)** | Elegir el set de pesos por **perfil temporal derivado del tipo** (SUBITO → set actual; LENTO → set nuevo con amenaza/exposición/ipm más alto y `impactoEvento` más bajo al inicio). Sin tocar `FaseIncidente` | Cambio pequeño y reversible; el tipo ya viene del incidente | Mezcla "fase" y "perfil" en la función |
| B | Añadir fases `ALERTA` y `EVOLUTIVA` a `FaseIncidente` | Modelo más expresivo (alerta previa al impacto) | Rompe el `Record<Exclude<FaseIncidente,"CERRADO">, …>` en `contract.ts` (hay que dar pesos a la nueva fase) y toca migración |

Los **valores** de pesos del set LENTO los debe fijar un experto en gestión del riesgo con datos: **no tengo fuente para un número**. Se publican con el mismo principio del módulo ("pesos visibles y auditables, no caja negra"). La salvaguarda del contrato se mantiene: nunca dejar que la pobreza crónica despriorice una zona arrasada.

---

## 9. Triaje

### 9.1 Lo que se conserva

`PESO_URGENCIA` + `PESO_CATEGORIA` + `bonoFlags` + `bonoPersonas` (techo 100), con el principio "la IA clasifica, esta función prioriza". La IA nunca decide sola (informe 06, Usage Policy de Anthropic: revisión humana para alto riesgo).

### 9.2 Peso de las fichas con padre OTROS (el problema)

`PESO_CATEGORIA[OTROS]` es 10. SALIR, AYUDA_MOVILIDAD, ANIMALES, NIÑO_SOLO, RIESGO_PROTECCION heredarían 10 y quedarían debajo de "necesito higiene" (60). Tres soluciones, de menor a mayor cambio:

| Opción | Cómo | Pros | Contras |
|---|---|---|---|
| **A (recomendada)** | Tabla `URGENCIA_MINIMA_POR_FICHA` (la columna del catálogo): al componer el caso, la urgencia nunca baja del mínimo de su ficha. El peso por categoría no cambia | Cero cambios al enum ni a `PESO_CATEGORIA`; test sencillo | El peso de categoría sigue en 10 para ordenar dentro de un nivel |
| B | Añadir 3-4 valores a `CategoriaNecesidad` (EVACUACION, PROTECCION, ANIMALES) con peso propio | Más natural | Toca enum, `PESO_CATEGORIA` (Record: el compilador obliga a completar), matching y `OfertaAyuda`; migración |
| C | Mapear ficha → padre existente "más cercano" (SALIR→RESCATE, ANIMALES→ALIMENTOS) | Sin cambios de código | **Falsea el dato**: una evacuación no es un rescate; contamina métricas por categoría |

**Recomiendo A.** Se revisa en I9 con datos reales (decisión D-12b-1).

### 9.3 Banderas y peligro inminente (propuestas, pesos a calibrar)

| Propuesta | Efecto | Motivo | Fuente del peso |
|---|---|---|---|
| Bandera `peligroInminente` (sube agua, fuego cerca, gas, estructura inestable; viene de C4) | Piso CRITICO_VIDA | El peligro que avanza cambia la urgencia del caso | **Sin fuente: diseño propio, calibrar con coordinadores** |
| Bandera `dependeEquipoElectrico` (oxígeno, ventilación) | Piso URGENTE; sube si "sin luz" | Un corte de energía convierte una necesidad crónica en aguda | Diseño propio |
| Bandera `aislado` (vía cortada) | Piso URGENTE; dato logístico | Sin acceso no hay ayuda posible | Diseño propio |
| `discapacidad` sube de 60 a un valor mayor cuando coincide con SALIR/AYUDA_MOVILIDAD | Evita que una familia que no puede evacuar quede detrás de un trámite | Principio de inclusión (IASC 2019, **NO VERIFICADO** la acción exacta) | Diseño propio |

### 9.4 Triaje de lo lento: bono por antigüedad

Para perfil LENTO: `bonoAntiguedad = min(TOPE, horasSinAtender × k)` (valores a decidir). Razón: en lo súbito, la gravedad no cambia con el reloj de la cola; en lo lento, la **espera es el daño** (sed, frío, hambre). Se suma al score, **no** sustituye la urgencia: un caso INFORMATIVO viejo no pasa a CRITICO por antigüedad (solo avanza dentro de su nivel y dispara aviso de re-confirmación).
Cada bono nuevo lleva su test: "el score nunca baja respecto al de v1 con el mismo texto" (garantía 3 de `componerTexto`).

### 9.5 Léxico de reglas

Cada frase nueva de `FRASE_POR_CATEGORIA` / de las subfichas debe contener una raíz del léxico de `reglas.ts` o se debe **añadir** al léxico (aditivo). Ejemplo de huecos hoy: "animal", "ganado", "vereda", "aislad", "evacu", "cobija", "lahar", "ceniza" no están en el léxico. Test: para cada ficha, `motorReglas(frase).categoriaPrimaria === padre` y, para ATRAPADO, `urgencia === CRITICO_VIDA`.

---

## 10. Albergues, acopio y evacuación (modelo de estados propuesto)

Del lado de Puente, estos son **puntos de servicio de organizaciones verificadas**, no listas de personas. Es un modelo de datos nuevo: decisión D-12b-4.

### 10.1 Estados de albergue

| Estado | Significado | Quién lo cambia | Se muestra a la persona |
|---|---|---|---|
| `POR_VERIFICAR` | Alguien lo reportó; ninguna organización lo confirmó | Sistema | "Sin confirmar. Llama antes de ir" |
| `ABIERTO` | Recibe personas | Org responsable | Verde, con "verificado hace…" |
| `CASI_LLENO` | Capacidad restante baja | Org | Ámbar |
| `LLENO` | No recibe más | Org | Gris, con alternativa más cercana |
| `CERRADO` | Fuera de servicio | Org | Oculto del mapa tras N horas |
| `DESACTUALIZADO` | `caducaEn` vencido sin re-confirmación (reusa `estaDesactualizado`) | Sistema | Ámbar "sin confirmar hace N h" |

Atributos que **sí** se publican (a validar con una persona que haya estado en un albergue): sitio, horario, estado, servicios (agua, baños, comida, atención médica), accesibilidad (sin escaleras, baño adaptado), si recibe mascotas (Ready.gov dice que muchos albergues y hoteles no las aceptan: [pets](https://www.ready.gov/pets)), espacio para familias con bebés, última verificación.
Atributos que **no** se publican: lista de alojados, nombres, ocupación exacta (usar rangos).

### 10.2 Estados de punto de acopio

`RECIBIENDO` · `SATURADO` (no traer más de X) · `ENTREGANDO` · `CERRADO`. Con una lista abierta "necesitamos / ya no necesitamos" para evitar la acumulación de donaciones sin uso. **El problema de las donaciones no solicitadas es un lugar común de la práctica humanitaria; no tengo fuente primaria citada** (**NO VERIFICADO**). Puente **no** gestiona donaciones (misma frontera que Crisis Cleanup).

### 10.3 Evacuación

Puente **no ordena evacuaciones.** Lo hacen las autoridades (Ready.gov: evacuar de inmediato cuando lo ordenan; en Colombia la autoridad es el sistema de gestión del riesgo, Ley 1523 de 2012, [UNGRD vía búsqueda](https://www.oecd.org/es/publications/2019/07/risk-governance-scan-of-colombia_dcd22986/full-report/component-8.html)). Puente puede: (a) mostrar el aviso de la autoridad con su enlace, (b) recibir la ficha SALIR/AYUDA_MOVILIDAD de quien no puede evacuar solo, (c) enseñar "señales de que el terreno falla" (Ready.gov deslizamientos: puertas y ventanas que se pegan, grietas nuevas, inclinaciones; **VERIFICADO**, fuente EE. UU.).

---

## 11. Contenido de seguridad por amenaza (la guía `/recursos` generalizada)

### 11.1 Modelo de dato (para que "citar fuente" sea obligatorio por tipo)

Cada consejo es un objeto con campos obligatorios; el compilador y un test impiden publicar uno sin ellos:

```
ConsejoSeguridad {
  id, amenaza, momento: "ANTES" | "DURANTE" | "DESPUES" | "ATRAPADO",
  texto,                       // es-CO, imperativo, <= 140 caracteres
  autoridad,                   // "UNGRD" | "Ready.gov (DHS EE. UU.)" | "CRC" ...
  fuenteUrl, consultadoEn,     // obligatorio, ISO
  origen: "COLOMBIA" | "INTERNACIONAL",
  verificadoPor?,              // persona o entidad que revisó (nivel A, informe 12 §I7.4)
  rotulo?                      // "Consejo de EE. UU.; si tu autoridad local dice otra cosa, sigue a tu autoridad"
}
```

Test de contrato: ningún consejo con `origen: "INTERNACIONAL"` se muestra sin `rotulo`; toda pantalla de consejos conserva "Llama al 123 (o al número de tu país)" y el aviso "no garantizamos respuesta".

### 11.2 Consejos verificados hoy (todos de Ready.gov; falta la capa colombiana)

| Amenaza | Consejo clave (paráfrasis) | Fuente | Estado |
|---|---|---|---|
| Sismo | Agacharse, cubrirse y sujetarse; en cama, boca abajo con almohada; si se usa silla de ruedas, trabar las ruedas y cubrirse; después, esperar réplicas y no reentrar si el edificio está dañado | [Ready.gov/earthquakes](https://www.ready.gov/earthquakes) | VERIFICADO (EE. UU.) |
| Deslizamiento | Señales: puertas y ventanas que se pegan, grietas nuevas, suelo abultado, árboles o postes inclinados; en flujo de escombros, retumbar creciente; si estás en su camino, subir cuanto antes; no esperar certeza | [Ready.gov/landslides-debris-flow](https://www.ready.gov/landslides-debris-flow) | VERIFICADO (EE. UU.) |
| Inundación | "Turn around, don't drown": no caminar, nadar ni conducir en agua de inundación; no pasar barreras; seis pulgadas de agua en movimiento pueden derribar a una persona y un pie puede arrastrar un vehículo; no volver hasta que la autoridad lo permita | [Ready.gov/floods](https://www.ready.gov/floods) | VERIFICADO (EE. UU.) |
| Tsunami | Señales naturales: sismo, rugido del mar, retiro súbito del agua. Ir de inmediato a terreno alto y lejos de la costa (la página da 100 pies de altura o una milla tierra adentro: son referencias de EE. UU.; **no usarlas como regla en Colombia**) | [Ready.gov/tsunamis](https://www.ready.gov/tsunamis) | VERIFICADO (EE. UU.). Cifras locales: NO VERIFICADO |
| Incendio forestal | Evacuar cuando la autoridad lo ordene; N95 para humo; cerrar una habitación del aire exterior; si no se puede salir, llamar y encender luces | [Ready.gov/wildfires](https://www.ready.gov/wildfires) | VERIFICADO (EE. UU.) |
| Erupción | Evacuar temprano si lo ordenan; evitar zonas a favor del viento y valles de río aguas abajo; N95 para ceniza; no subir al techo a quitar ceniza sin formación (resbala y sobrecarga) | [Ready.gov/volcanoes](https://www.ready.gov/volcanoes) | VERIFICADO (EE. UU.). Lahares: la página no los menciona; **NO VERIFICADO** |
| Tormenta / huracán | Marejada es la principal causa de muertes por huracán en EE. UU.; evacuar de inmediato si lo ordenan; cables caídos pueden electrificar el agua | [Ready.gov/hurricanes](https://www.ready.gov/hurricanes) | VERIFICADO (EE. UU.) |
| Ola de calor | Signos de golpe de calor: piel roja, caliente y seca, pulso rápido, mareo, confusión; llamar a emergencias; no dejar personas ni mascotas en un auto cerrado; mayores y niños con mayor riesgo | [Ready.gov/heat](https://www.ready.gov/heat) | VERIFICADO (EE. UU.). El umbral "103 °F" de la página es de EE. UU.; no usarlo sin la fuente colombiana |
| Ola de frío | Hipotermia: temblor, confusión, habla arrastrada, somnolencia; congelación: entumecimiento, piel blanca o grisácea; nunca calentar la casa con la estufa o el horno de gas; generadores solo al aire libre (riesgo de monóxido) | [Ready.gov/winter-weather](https://www.ready.gov/winter-weather) | VERIFICADO (EE. UU.) |
| Sequía | La página de Ready.gov habla de **ahorro de agua doméstico** (arreglar fugas, restricciones locales). **No cubre ganado ni agricultura** | [Ready.gov/drought](https://www.ready.gov/drought) | VERIFICADO, pero **insuficiente para Colombia rural** |
| Animales | Evacuar con las mascotas; muchos albergues y hoteles no las aceptan: decidir el lugar antes; ganado grande: evacuar temprano, rutas primaria y secundaria, vehículos y personas con experiencia | [Ready.gov/pets](https://www.ready.gov/pets) | VERIFICADO (EE. UU.) |

**Lo que falta, y es lo más importante para producción:** el texto **colombiano** de cada una (UNGRD, Cruz Roja Colombiana, SGC, IDEAM), con su URL y fecha. Mi búsqueda sobre qué hacer atrapado en Colombia solo devolvió medios. Hasta tenerlo, **un consejo internacional se publica con rótulo y no sustituye al de la autoridad local** (D-12b-6).

### 11.3 Cambio de estructura en `/recursos` e `informacion.ts`

- Hoy hay una sola lista ("Durante y justo después del sismo") y una FAQ de sismo. Pasa a ser **una página por amenaza** con las secciones Antes / Durante / Después / **Si estás atrapado** / **Quién informa** (la autoridad con su enlace), y una portada "¿Qué está pasando?" (las mismas fichas de amenaza del paso 0).
- Los contenidos actuales de sismo **se conservan tal cual** (REGLA #6.0): solo se mueven bajo la amenaza SISMO.
- Idiomas: los textos de seguridad vital son nivel A del informe 12 §I7.4 (solo en un idioma con hablante nativo + segunda revisión).

---

## 12. Compatibilidad: contrato, tests e invariantes

### 12.1 Cambios aditivos propuestos al contrato (API v1, no v0)

```
POST /api/v1/solicitudes   (v0 /api/solicitudes sigue igual)
{
  texto, codMpio, viaIntake, ...        // iguales a hoy
  amenaza?:   "SISMO" | "INUNDACION" | ...        // opcional; si falta se usa el del incidente activo
  fichas?:    ["ATRAPADO:ATR_ESCOMBROS", "AGUA", ...]  // opcional; el texto sigue siendo la fuente para v0
  desdeCuando?: "HOY" | "SEMANA" | "MAS_2_SEMANAS"
  atrapado?:  { modo, responde, peligros[], referencia{tipo,piso,lado} }   // sin PII
  flags?:     { ...6 actuales..., peligroInminente?, dependeEquipoElectrico?, aislado? }
}
```

El servidor **siempre** compone `texto` (con `componerTexto`) si falta, para que el triaje por reglas, la IA y el modo escrito funcionen igual.

### 12.2 Invariantes que deberían romper el build (estilo plan maestro §6)

1. Cada ficha del catálogo tiene un `padre` que existe en `CATEGORIAS_NECESIDAD`, o es `BUSCO_PERSONA` (sin Caso).
2. Las 8 fichas "heredadas" tienen etiqueta y frase **idénticas** a `FICHA_POR_CATEGORIA` / `ATAJOS` (equivalencia con v1).
3. Para cada ficha, `motorReglas(frase)` devuelve el `padre` como categoría primaria; ATRAPADO devuelve CRITICO_VIDA.
4. El score de un caso compuesto con fichas **no es menor** que el del mismo caso con el texto v1 (garantía 3 de `componerTexto`).
5. Ninguna ficha, texto ni consejo contiene "ayuda en camino", "ya vamos", "rescate garantizado" ni un tiempo prometido.
6. Toda pantalla del flujo ATRAPADO muestra "Llama al 123" (o el número del país) antes del primer dato pedido.
7. `ConsejoSeguridad` sin `fuenteUrl` o `consultadoEn` no compila; `origen: INTERNACIONAL` sin `rotulo` falla el test.
8. Ningún dato de un caso ATRAPADO aparece en `agregadoMapa` público (consulta con `WHERE` explícito, no filtrado en la UI).
9. Toda cifra publicada en el mapa pasa por **una sola** función de supresión (K aplicado a la celda más fina publicada).
10. Cada tipo de `TipoIncidente` tiene un perfil temporal y al menos una ficha primaria (test de cobertura: un tipo nuevo sin entrada rompe el build).
11. El dato de discapacidad es **funcional** (qué necesita), nunca un diagnóstico: el esquema no tiene campo libre de "condición médica".
12. Un incidente con `esSimulacro: true` nunca comparte zona/amenaza activa con uno real (invariante vigente, ampliada al nuevo resolvedor por zona).

### 12.3 Orden sugerido de entrega (sobre el plan maestro)

| Cuándo | Qué | Tamaño | Depende de |
|---|---|---|---|
| Dentro de I3 | Catálogo de fichas + matriz + paso 0 "¿Qué pasó?" + `ATAJOS`/`componerTexto` ampliados | T1 | D-12b-1 |
| Dentro de I3 | Arreglar supresión de `criticos` y `desactualizados` en el mapa (8.2) | T0 con prueba | Nada |
| I5 | Guía de seguridad por amenaza con `ConsejoSeguridad` | T1 | D-12b-6 |
| I8 | Sub-flujo ATRAPADO y vista "Atrapados" en la cola SOS | **T2** (`/sdd`) | D3, T8.x, D-12b-3 |
| Tras Gate 2 | Resolvedor de incidente por zona y amenaza | **T2** | D-12b-2 |
| Tras Gate 2 | Albergues y acopio | **T2** (schema) | D-12b-4 |

Los tres items T2 pasan por review en paralelo (tech-lead + seguridad + QA) y `llm-judge`, como manda el plan.

---

## 13. Fuera de alcance (Won't en esta propuesta) y por qué

| Fuera | Motivo |
|---|---|
| Calcular fases IPC o declarar hambruna | La clasifica el IPC con análisis técnico; Puente solo aporta conteos agregados y enlaza |
| Registro de personas buscadas o alojadas | Privacidad y fragmentación (informe 01); riesgo legal (informe 06) |
| Reconocimiento facial | Biometría = dato sensible; descartada en el plan maestro |
| Reportar peligros genéricos (fuga de gas, puente caído) como categoría del mapa | Otro producto; ya hay herramientas ciudadanas; abre vector de desinformación. Enlazar al 123 y a la autoridad |
| Tiempos o probabilidades de supervivencia | No hay fuente confiable; riesgo de daño moral |
| Alertas tempranas propias (sísmicas, hidrológicas) | Plan maestro: fuera de alcance |
| Gestión de donaciones | Frontera explícita (Crisis Cleanup hace lo mismo) |
| Cambiar K=5 | Sin fuente para otro valor |

---

## 14. Decisiones que son de Cristian

Las marcadas con (⚠) reducen o tocan algo existente y, por la REGLA #6.0, exigen **3 confirmaciones en intercambios distintos**. En esta propuesta **ninguna** quita lo existente; las listo igual para ser explícito.

| ID | Decisión | Recomendación | Opciones y consecuencia |
|---|---|---|---|
| **D-12b-1** | Cómo representar las fichas nuevas | **A:** catálogo de 26 fichas, cada una con padre en las 8 categorías actuales + tabla de urgencia mínima. Cero cambios de enum | B: ampliar `CategoriaNecesidad` (migración, `PESO_CATEGORIA` obliga a completar, matching). C: mapear al "padre más cercano" (falsea el dato). A cuesta menos y se puede evolucionar a B con datos |
| **D-12b-2** | Incidentes múltiples (resolver por zona y amenaza) | Sí, **después de Gate 2**; antes, un solo incidente real a la vez y avisarlo en la operación | Hoy un sismo + lluvias se mezclan. Es T2 `/sdd` |
| **D-12b-3** | Flujo del atrapado: ¿entra en el SOS (I8) o se queda como Caso normal con prioridad? | **Ambos con una regla:** si `SOS_ATENCION=ACTIVA`, es alerta de la cola humana; si no, es un Caso de máxima prioridad con el aviso "no hay coordinador de turno; llama al 123" antes de pedir datos | No prometer atención. Requiere D3 y D6 del plan |
| **D-12b-4** | ¿Entran albergues y acopio como modelo propio? | **Should**, tras Gate 2. Mientras tanto, las organizaciones los registran como `OfertaAyuda` | Es schema nuevo (T2) y un compromiso de mantenimiento ("verificado hace…") |
| **D-12b-5** | Validar fichas de discapacidad y movilidad con organizaciones de personas con discapacidad | **Sí, antes de producción**; las guías IASC 2019 se hicieron con ellas | Necesita contactos que solo Cristian (o una alianza) puede abrir |
| **D-12b-6** | Pedir a UNGRD / Cruz Roja Colombiana el texto oficial de cada consejo (atrapado, deslizamiento, creciente, ceniza, ola de calor/frío, sequía rural) | **Sí, es la brecha más grande de seguridad vital** | Hasta tenerlo, los consejos internacionales salen rotulados |
| **D-12b-7** | Ampliar `TipoIncidente` con AVENIDA_TORRENCIAL, ERUPCION_VOLCANICA, TSUNAMI, TORMENTA, SEQUIA, OLA_CALOR, OLA_FRIO | **Sí, junto con D-12b-1** | Aditivo; nadie lee el enum hoy. Cola de migraciones (una a la vez) |
| **D-12b-8** | Corregir ya la supresión de `criticos` en el mapa | **Sí, es una fuga potencial en lo que ya existe** | Cambia lo que muestra la lista pública (menos información). Es "reducir" mínimamente: **pide su visto bueno explícito** (⚠, aunque protege a las personas) |
| **D-12b-9** | Quién valida los pesos del triaje para eventos lentos y para peligro inminente | Un coordinador de gestión del riesgo con casos reales; no un modelo | Sin él, los números son míos y no tienen fuente |
| **D-12b-10** | Colombia primero: ¿las fichas de tsunami y erupción se activan? | Activar solo donde haya autoridad oficial identificada (Pacífico, volcanes con observatorio) | Las autoridades por amenaza están **NO VERIFICADO** para tsunami, erupción y ciclón |

---

## 15. No verificado

- **No pude abrir ni leer:** Sphere Handbook oficial (403), IPC (403), IASC clusters oficial (lista como imagen), la evaluación independiente de Ushahidi (pide registro), PDF INSARAG de síndrome de aplastamiento (binario), GO wiki (vacío), UNGRD sobre escombros (Cambio, 403), cali.gov.co (502).
- **Cifras de Sphere (litros de agua):** mezclan ediciones 2011/2018 en los resultados; no las usé en ningún texto para personas.
- **UNFPA 58 % y 34,3 %:** vía resumen de búsqueda; no abrí el original.
- **Autoridades por amenaza para tsunami, erupción y ciclón en Colombia:** no investigué ni confirmé.
- **Texto oficial colombiano** (UNGRD, Cruz Roja Colombiana, SGC) de cualquier consejo de seguridad: no lo encontré; solo prensa.
- **Procedimiento de Cruz Roja Colombiana para restablecer contacto en desastres, y vigencia de Colombia Te Busca, Encontrados y Asocapitales:** del informe 01, no reabiertos.
- **Líneas 155 y 106:** solo directorios; no son verificadas. La 141 del ICBF sí figura en el sitio del ICBF como línea 24 h (VERIFICADO en la búsqueda; el horario exacto de otras líneas del ICBF difiere).
- **Números 123/119/132/144:** vienen del informe 04 (verificados contra la CRC 2020); no los reconfirmé hoy. Resolución CRC 5937/2020 y vigencia: NO VERIFICADO (informe 04).
- **Todos los valores numéricos de pesos, plazos de caducidad, umbrales de agrupación de reportes y desfase de publicación** son propuestas de diseño sin fuente; hay que calibrarlas con coordinadores y el responsable de seguridad.
- **Que `/mapa` sea público sin sesión:** revisé el componente, no la ruta ni el middleware.
- **Contradicciones registradas:** (1) "silbato en vez de gritar" (Ready.gov) vs. guías que dicen "gritar como último recurso" (sin fuente primaria), (2) cifras de desaparecidos del sismo (UNGRD 103 vs Medicina Legal 588 vs 379/426 de prensa; y 281/3.971 vs 239/3.755 dentro de la misma nota de Publimetro), (3) vehículo en agua: "quedarse dentro" (Ready.gov) frente a otras guías no verificadas que recomiendan salir.

---

## 16. Valoración honesta y oportunidades de mejora

**Qué tan bueno es esto hoy:** es un diseño **competente y accionable** para I3/I5 (fichas, matriz, mapa, contenido), pero **no está listo para producción de seguridad vital**: le falta la capa colombiana de consejos (la parte más delicada) y la calibración de pesos con gente que haya coordinado una respuesta. Hasta eso, los consejos de atrapado y de lo lento son de una autoridad extranjera y los números de triaje son hipótesis.

1. **Prioridad 1 (barata, ya):** corregir la supresión de `criticos`/`desactualizados` y escribir el test de K por celda. Es lo único de este informe que corrige algo ya desplegado.
2. **Prioridad 2:** conseguir el texto oficial de la UNGRD/Cruz Roja Colombiana para el atrapado; sin él, el sub-flujo se lanza con el aviso mínimo y "Llama al 123".
3. **Prioridad 3:** una sesión de 90 minutos con un coordinador real (de la CRC, bomberos o gestión del riesgo municipal) para ordenar la matriz 5.3 y fijar los pesos. Con eso este informe pasa de hipótesis a especificación.
4. **Prioridad 4:** antes de construir el catálogo de 26 fichas, probar con 5 personas que **8 fichas visibles** bastan; es la hipótesis más frágil del diseño.

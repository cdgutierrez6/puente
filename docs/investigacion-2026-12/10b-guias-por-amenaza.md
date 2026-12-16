# 10b - Guías de seguridad por amenaza (antes, durante, después) y persona atrapada

Fecha de consulta de TODAS las fuentes: **2026-12-15**. Alcance: investigación y diseño. No se tocó código ni ningún archivo existente. Skills aplicadas: `technical-writer` (estructura referencia + decisión, trazabilidad por fuente, checklist de cierre) y `copywriter-senior` (sección 8: redacción de seguridad vital, sin promesas).

**Pedido del dueño:** Puente debe servir para cualquier catástrofe natural, no solo sismos, y tener muy en cuenta a la persona atrapada o enterrada.

---

## 0. Resumen ejecutivo (lo que hay que saber en 1 minuto)

1. **Hoy el 100 % de `GUIA_SEGURIDAD` (9 categorías, 36 líneas) es de sismo.** No existe una sola línea sobre inundación, avenida torrencial, deslizamiento, incendio forestal, volcán, tsunami, ciclón, calor o frío. Tampoco existe contenido de "antes" (preparación). El schema ya distingue `INUNDACION`, `DESLIZAMIENTO`, `INCENDIO`, `OTRO`, pero la página no.
2. **Auditoría de `informacion.ts` (sección 2):** de las 36 líneas de la guía, **17 están respaldadas**, **8 son parciales o imprecisas**, **1 puede causar daño si se lee literal** y **10 no tienen fuente primaria que yo pudiera abrir** (ver marcador en 2.1). Además hay 3 errores en números y recursos (sección 2.2). Los hallazgos más serios:
   - El texto único "agáchate, cúbrete, agárrate" es correcto para construcción sismorresistente o pisos altos (IDIGER/Bomberos de Bogotá, nov-2026), pero **el SGC dice que en construcción informal se sale de inmediato** y que **el marco de la puerta no es seguro**. La guía actual no distingue y no menciona ninguna de las dos cosas.
   - "Las réplicas pueden ser tan fuertes como el sismo inicial": **sin sustento** en las fuentes leídas.
   - "Corta la electricidad desde el tablero" sin condición contradice "no toques interruptores si hay gas" (que la misma página dice más arriba).
   - **Número de la Cruz Roja `01 8000 110002`: no coincide con el sitio oficial** (`018005198534`, línea nacional). Se publica hoy.
   - **ICBF `01 8000 91 80 80` es línea administrativa de lunes a viernes 8:00-17:00, NO de emergencia**; hoy aparece junto a emergencias.
   - "El SGC ayuda a entender si es seguro reingresar": **falso**; el reingreso lo decide personal competente (SGC e IDIGER).
   - Falta por completo **tsunami/costa** dentro de la guía de sismo, aunque el SGC y la DIMAR lo exigen como paso 1 en la costa Pacífica.
3. **Contradicciones entre fuentes primarias que NO se pueden resolver desde un escritorio** (sección 9): vehículo atrapado en agua en movimiento ("quédate dentro" vs "abandónalo"), distancia/altura de evacuación de tsunami (30 m / 3 km vs 100 pies / 1 milla), profundidad de agua que arrastra un carro (30 cm vs 50 cm), y quedarse o salir en un sismo. Cada una exige un experto antes de publicar.
4. **Propuesta de datos (sección 6):** una sola fuente de verdad en `src/content/guias/` con unidad atómica `Consejo` (id estable, prioridad VIDA/SEGURIDAD/COMODIDAD, certeza A-D, fuentes con URL y fecha, ámbito global/país, es/en, versión y firmas de revisión). Espeja el patrón que ya existe en `src/content/emergencia/` (registro versionado + resolver + tests).
5. **Procedimiento de revisión (sección 7):** ningún consejo de prioridad VIDA se publica sin dos firmas (experto de contenido + hablante nativo) y una fuente primaria con URL y fecha. Mientras no haya revisor humano, la guía se muestra con el rótulo "pendiente de revisión" y **no** con apariencia de oficial.
6. **Lo que Puente NO hace:** no promete rescate ni tiempos; cada guía abre con "Llama primero al número local de emergencia"; los consejos son los de la autoridad, citados, no inventados.

---

## 1. Método, fuentes y escala de certeza

### 1.1 Qué se leyó de verdad
- **22 documentos de fuente primaria/oficial abiertos y leídos** (tabla 1.2). Las páginas de Ready.gov y CDC son de EE. UU.: son primarias de su país, **no de Colombia**. Se usan para física universal (agua que arrastra, ceniza que pesa, monóxido) y se rotulan.
- **El PDF de IFRC PAPE 2.0 en español** se descargó; el texto se leyó de la versión en inglés del mismo documento (la extracción del español salió con páginas ilegibles). Las secciones de calor y frío de IFRC **no se leyeron**.
- Las fuentes marcadas "S-xx" se vieron **solo en resúmenes de buscador, no abiertas**: cuentan como pista, no como evidencia.

### 1.2 Tabla de fuentes (todas consultadas el 2026-12-15)

| ID | Fuente | URL | Fecha del documento |
|---|---|---|---|
| P-01 | Ready.gov / FEMA - Terremotos | https://www.ready.gov/earthquakes | act. 2026-09-09 |
| P-02 | Ready.gov - Inundaciones | https://www.ready.gov/floods | act. 2026-12-14 |
| P-03 | Ready.gov - Incendios forestales | https://www.ready.gov/wildfires | act. 2026-11-18 |
| P-04 | Ready.gov - Tsunamis | https://www.ready.gov/tsunamis | act. 2026-05-11 |
| P-05 | Ready.gov - Volcanes | https://www.ready.gov/volcanoes | act. 2026-05-11 |
| P-06 | Ready.gov - Huracanes | https://www.ready.gov/hurricanes | act. 2026-10-16 |
| P-07 | Ready.gov - Calor extremo | https://www.ready.gov/heat | act. 2026-07-16 |
| P-08 | Ready.gov - Clima invernal | https://www.ready.gov/winter-weather | act. 2026-11-03 |
| P-09 | Ready.gov - Deslizamientos | https://www.ready.gov/landslides-debris-flow | act. 2026-05-11 |
| P-10 | IFRC - PAPE 2.0 "Mensajes clave" (2.ª ed.) ES / EN | https://www.ifrc.org/sites/default/files/2021-08/PAPE-2.0-Spanish_lowres.pdf  /  https://www.ifrc.org/sites/default/files/PAPE-2.0-English.pdf | 2018 |
| P-11 | IFRC - PAPE corrimientos de tierras y flujos de escombros (ES) | https://www.ifrc.org/sites/default/files/2026-06/PAPE_2.0_ES_CORRIMIENTOS-DE-TIERRAS-Y-FLUJOS-DE-ESCOMBROS_Key_messages.pdf | archivo modificado 2025-10 |
| P-12 | SGC - "Información de preparativos ante un sismo" | https://www2.sgc.gov.co/Noticias/Paginas/Informaci%C3%B3n-de-preparativos-ante-un-Sismo.aspx | 2019-01-31 |
| P-13 | IDIGER + Bomberos de Bogotá (vía bogota.gov.co) - qué hacer en un sismo | https://bogota.gov.co/mi-ciudad/seguridad/2026-11/recomendaciones-y-que-hacer-en-caso-de-un-sismo-o-terremoto-en-bogota | 2026-11-03 |
| P-14 | DIMAR - Protocolo Nacional de Detección y Alerta de Tsunami, v3 | https://www.dimar.mil.co/sites/default/files/noticias/PROTOCOLO%20DETECCIO%C3%ACN%20Y%20ALERTA%20POR%20TSUNAMI_%20FIRMADO_11-02-2022.pdf | 2022 |
| P-15 | SGC - "Colombia es un país en riesgo de tsunamis" | https://www2.sgc.gov.co/Noticias/Paginas/Colombia-es-un-pais-en-riesgo-de-tsunamis.aspx | 2023-11-05 |
| P-16 | SGC - Estados de alerta por actividad volcánica | https://www2.sgc.gov.co/Paginas/estados-de-alerta-volcanes.aspx | sin fecha visible |
| P-17 | CDC - Agua segura en emergencias | https://www.cdc.gov/water-emergency/about/index.html | 2024-09-19 |
| P-18 | CDC - Calor y salud | https://www.cdc.gov/heat-health/about/index.html | 2026-07-20 |
| P-19 | CDC - Deslizamientos (es) | https://www.cdc.gov/es/disasters/landslides.html | rev. 2026-08-25 |
| P-20 | CDC - Monóxido de carbono | https://www.cdc.gov/carbon-monoxide/about/index.html | 2026-10-26 |
| P-21 | ICBF - Línea 141 | https://www.icbf.gov.co/noticias/linea-141 | sin fecha visible |
| P-22 | Cruz Roja Colombiana - canales de comunicación | https://www.cruzrojacolombiana.org/canales-de-comunicacion/ | sin fecha visible |
| P-23 | Informe 04 de esta carpeta (Resolución CRC 5937/2020: 123, 119, 132, 144) | `docs/investigacion-2026-12/04-numeros-emergencia-e-i18n.md` | 2026-12-15 |

**Solo resumen de buscador (NO abiertas):** S-01 UNGRD Circular 085 de sep-2026 (temporada seca e incendios), https://portal.gestiondelriesgo.gov.co/Documents/Circulares/CIRCULAR-85-DEL-18-DE-SEPTIEMBRE-DEL-2026.pdf · S-02 UNGRD Plan Nacional de Respuesta ante Ciclones Tropicales, https://portal.gestiondelriesgo.gov.co/Documents/PNC/PNR-CICLONES-TROPICALES.pdf · S-03 IDEAM procedimiento de alertas hidrológicas, https://ideam.gov.co/file-download/download/public/12166 · S-04 MinSalud recomendaciones ante calor (2024), https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/VS/PP/ENT/recomendaciones-ent-radiacion-solar-olas-calor-incendios.pdf · S-05 NWS "Turn Around Don't Drown", https://www.weather.gov/tsa/hydro_tadd · S-06 Gestión del riesgo de Cali (municipal), https://www.cali.gov.co/publicaciones/51511/cmo-prevenir-inundaciones-y-avalanchas-en-poca-de-lluvias/ · S-07 Vanguardia 2026-08-12 (prensa, secundaria; solo señala la discusión sobre "triángulo de la vida").

**No se pudo abrir:** `gestiondelriesgo.gov.co` (redirige a `portal.gestiondelriesgo.gov.co`, agotó el tiempo), `sgc.gov.co/volcanes` (403), `who.int` (sin resolución de nombre). Por eso **no hay cita de la OMS** en este informe.

### 1.3 Escala de certeza (campo `certeza`)

| Nivel | Significa | ¿Se puede publicar? |
|---|---|---|
| **A** | Fuente primaria oficial leída y vigente, **y** coincide con otra fuente independiente (o es de la autoridad colombiana competente). | Sí, tras revisión humana |
| **B** | Fuente primaria leída pero única, o de otro país (EE. UU.) sin contraparte colombiana, o solo visible en resumen. | Sí, rotulada y con revisión de experto |
| **C** | Las fuentes primarias se contradicen o aplican a otro contexto. | **No** hasta que un experto decida |
| **D** | NO VERIFICADO. | **No** |

### 1.4 Prioridad del consejo (campo `prioridad`)

| Prioridad | Criterio | Efecto en la UI |
|---|---|---|
| **VIDA** | Su omisión o error puede matar o mutilar en minutos u horas. | Va primero, tipografía mayor, siempre visible y precacheado offline |
| **SEGURIDAD** | Reduce daño o riesgo secundario (enfermedad, lesión, réplica) en horas o días. | Segundo bloque |
| **COMODIDAD** | Mejora la vida durante la emergencia sin ser crítico. | Colapsado por defecto |

---

## 2. Auditoría línea por línea de `src/content/informacion.ts`

Leyenda de veredicto: **OK** respaldado · **PARCIAL** correcto pero incompleto o sin matiz · **ERROR** puede dañar o es falso · **SIN FUENTE** no pude confirmarlo con fuente primaria (no significa que sea falso).

### 2.1 `GUIA_SEGURIDAD` (36 líneas, todas de sismo)

| ID | Línea (resumen) | Veredicto | Evidencia y acción |
|---|---|---|---|
| GS-1.1 | "Si sientes el temblor: agáchate, cúbrete cabeza y cuello bajo una mesa firme y agárrate" | **PARCIAL** | IDIGER/Bomberos (P-13) lo recomienda para edificación sismorresistente o piso alto, "mesa robusta" y definida como lugar seguro. El SGC (P-12) en construcción informal dice **salir de inmediato**. Reescribir condicionado (sección 3.1). |
| GS-1.2 | "Aléjate de ventanas, vidrios, muebles altos y fachadas; nunca uses el ascensor" | **OK** | P-12, P-13, P-10. |
| GS-1.3 | "En cama, quédate y protege tu cabeza con una almohada; afuera, espacio abierto lejos de postes y muros" | **OK** | P-12, P-01, P-10. Cambiar "muros" por "edificios, cables y postes". |
| GS-1.4 | "Prepárate para réplicas: pueden ser tan fuertes como el sismo inicial" | **SIN FUENTE** | IFRC (P-10): las réplicas son frecuentes las primeras horas y días y decrecen, pero pueden ocurrir réplicas inusualmente grandes días o semanas después. "Tan fuertes como el inicial" no está en ninguna fuente leída. Sustituir por el texto de IFRC. |
| GS-2.1 | "Llama de inmediato al 119 o al 123 y da la ubicación exacta" | **OK** | CRC (P-23). Poner 123 primero, 119 como alternativa. |
| GS-2.2 | "No muevas escombros pesados... puedes causar un nuevo colapso" | **OK** | P-12: no intentar rescatar bajo escombros; ayudar a quien se ve en la superficie. Añadir esa distinción. |
| GS-2.3 | "Pídele que golpee una tubería o haga ruido en vez de gritar" | **PARCIAL** | P-01 y P-12: golpear tubería o pared, **silbato**, **cubrirse boca y nariz**, **mensaje de texto mejor que llamada**, no gritar. Faltan tres de cuatro. |
| GS-2.4 | "No enciendas fósforos... por fuga de gas; señaliza el punto" | **OK** | P-10, P-12. |
| GS-3.1 | "Controla hemorragias con presión directa y un paño limpio" | **SIN FUENTE** (parcial) | P-12 lo dice solo para la persona atrapada. Falta fuente de primeros auxilios (Cruz Roja / IFRC). |
| GS-3.2 | "No muevas a alguien con posible lesión de columna salvo peligro inmediato" | **SIN FUENTE** | Práctica estándar, pero no la confirmé. NO VERIFICADO. |
| GS-3.3 | "Prioriza heridos graves, niños, mayores, embarazadas, discapacidad" | **SIN FUENTE** | Es triage; un civil no debe hacer triage sin guía. Reescribir cuando haya fuente de primeros auxilios. |
| GS-3.4 | "Ante lesiones serias, llama a Cruz Roja (132) o al 123" | **PARCIAL** | Orden invertido: 123 primero (P-23). |
| GS-4.1 | "Hierve 1 min (3 min a más de 2.000 m, como Manizales o Bogotá)" | **OK** (cifras) | CDC (P-17): 1 min; 3 min sobre 6.500 pies (~1.981 m). Que Manizales y Bogotá superen esa altura es conocimiento general, **no fuente**. CDC añade: agua turbia, filtrar o dejar sedimentar antes. |
| GS-4.2 | "2 gotas de blanqueador sin aroma (5 %) por litro... el doble si turbia... 30 min" | **PARCIAL** | CDC (P-17): 2 gotas por litro solo si el hipoclorito es 5-9 %; **10 gotas por litro si es 1 %**; esperar 30 min; doble si turbia o muy fría. El "5 %" no está garantizado en un blanqueador colombiano (concentración comercial: NO VERIFICADO). Riesgo de subdosificar. Exigir leer la etiqueta o dar la tabla. |
| GS-4.3 | "No consumas alimentos en contacto con escombros, polvo o agua contaminada" | **SIN FUENTE** | Razonable; ninguna fuente abierta lo dice así. P-10 (volcán): verduras con ceniza se comen tras lavarlas. |
| GS-4.4 | "Raciona agua y alimentos... lávate las manos" | **SIN FUENTE** | Genérico. COMODIDAD. |
| GS-5.1 | "No reingreses a edificios dañados hasta que los revise personal capacitado" | **OK** | P-12, P-13, P-10. |
| GS-5.2 | "Ubica albergues oficiales (Alcaldía, Defensa Civil, UNGRD)" | **OK** (operativo) | Depende de la zona; no es afirmación física. |
| GS-5.3 | "Mantén al grupo unido, punto de encuentro conocido" | **OK** | P-01, P-10. |
| GS-5.4 | "Protégete del frío y la lluvia; lleva documentos, medicamentos, abrigo" | **OK** | COMODIDAD. |
| GS-6.1 | "Si hueles gas, cierra la llave, no enciendas nada, abre ventanas y sal" | **PARCIAL** | P-12: no tocar interruptores ni fósforos, abrir ventanas **si es seguro**, **avisar a Bomberos**, ir a zona segura. P-10: si no ubicas la fuente, evacúa. Reordenar: no chispas, ventilar, salir, llamar desde afuera. |
| GS-6.2 | "Si hay riesgo de cortocircuito o cables caídos, corta la electricidad desde el tablero" | **ERROR potencial** | P-10: cortar el interruptor principal si sospechas daño en el cableado, **pero** "no uses ningún interruptor si hay peligro de gas". P-02: solo si es seguro y no estás mojado. Sin condiciones, la línea manda a accionar un breaker dentro de una casa con gas. Condicionar. |
| GS-6.3 | "Grietas grandes, paredes inclinadas, techos vencidos indican peligro de colapso" | **OK** | P-12. |
| GS-6.4 | "Ante daño estructural serio, evacúa y no vuelvas a entrar" | **PARCIAL** | "No vuelvas" -> "no vuelvas hasta que lo revise personal competente" (P-12, P-13). |
| GS-7.1 | "No los dejes solos; un adulto responsable" | **OK** (sin fuente) | Sentido común; COMODIDAD/SEGURIDAD. |
| GS-7.2 | "Escribe nombre y teléfono en el bolsillo de niños pequeños" | **SIN FUENTE** | Práctica común. Es dato personal en papel: aceptable, pero sin fuente abierta. |
| GS-7.3 | "Menores separados: ICBF 141" | **OK** | P-21: línea 141 gratuita 24 h para amenaza a niñez. |
| GS-7.4 | "Medicamentos, ayudas técnicas, linterna" | **OK** | COMODIDAD. |
| GS-8.1-8.4 | Salud mental (4 líneas) | **SIN FUENTE** | No pude abrir la OMS (Primeros Auxilios Psicológicos). NO VERIFICADO. El tono es prudente. |
| GS-9.1 | "Usa mensajes de texto en lugar de llamadas" | **OK** | P-01, P-12. |
| GS-9.2 | "Ahorra batería" | **SIN FUENTE** | COMODIDAD. |
| GS-9.3 | "Sigue solo fuentes oficiales; no reenvíes rumores" | **OK** | P-12 y S-07: circulan cadenas falsas con horarios de réplicas. |
| GS-9.4 | "Contacto fuera de la ciudad" | **OK** | P-01 ("out-of-state contact"). |

**Marcador (contando cada línea, no cada fila):** 36 líneas = 17 OK · 8 PARCIAL · 1 ERROR potencial · 10 SIN FUENTE (incluye las 4 de salud mental).

### 2.2 Números y recursos (`LINEAS_EMERGENCIA`, `RECURSOS`) y FAQ

| ID | Afirmación | Veredicto | Evidencia / acción |
|---|---|---|---|
| LE-1 | 123, 119, 132, 144 | **OK** | CRC (P-23, informe 04). |
| LE-2 | Cruz Roja "Línea nacional gratuita adicional: **01 8000 110002**" | **ERROR (no confirmado)** | El sitio oficial (P-22) publica `018005198534` como línea nacional y `601 794 6566` en Bogotá. **No hallé `01 8000 110002` en ninguna fuente.** Retirar hasta confirmar con la Cruz Roja. |
| LE-3 | ICBF "Línea gratuita nacional adicional: 01 8000 918080" bajo "Reporta menores... tras la emergencia" | **PARCIAL** | El número es correcto (`018000 91 80 80`), pero P-21 la define como atención de peticiones y quejas, lunes a viernes 8:00-17:00, **no urgente**. La **141** sí es 24 h. Etiquetar o retirar. |
| LE-4 | UNGRD `018000113200` "información, no rescate" | **OK** | El rótulo es correcto. Es atención al ciudadano de lunes a viernes 8:00-18:00 según informes de la UNGRD (visto solo en resumen). Añadir horario tras confirmar. |
| RE-1 | "123 gratuita y disponible 24/7 desde fijo o celular" | **SIN FUENTE** aquí | El informe 04 documenta la asignación (CRC), no la gratuidad; operación local (en Bogotá la gestiona la Secretaría Distrital). |
| RE-2 | SGC: "sismo.sgc.gov.co ... magnitud, epicentro y réplicas" | **PARCIAL** | Al abrirlo mostró "Catálogo Sísmico" (formulario de aceleraciones), no un listado de últimos sismos. NO VERIFICADO que sea la URL canónica; confirmar a mano. |
| RE-3 | SGC "ayuda a entender si es seguro reingresar" | **ERROR** | El reingreso lo decide personal competente (P-12, P-13). El SGC informa del evento, no inspecciona edificios. Eliminar la frase. |
| RE-4 | Bomberos "también puedes acceder marcando 123"; Defensa Civil "coordina a través del 123" | **SIN FUENTE** | Plausible (123 es número único), no confirmado. |
| FAQ-1 | Atrapados: llama 119/123, no remuevas columnas, pide ruido, marca el sitio, no fuego | **PARCIAL** | Correcto; agregar: cubrirse boca y nariz, silbato, texto > llamada (P-01, P-12). |
| FAQ-2 | "Aportes en dinero... suelen ser más útiles que la ropa" | **SIN FUENTE** aquí | Es práctica humanitaria extendida; no la verifiqué. |
| FAQ-3 | Volver a casa: no reingreses hasta revisión; grietas, gas | **OK** | P-12, P-13. |

### 2.3 Qué falta (huecos estructurales)
1. **Cero contenido de las otras 8 amenazas** (sección 3).
2. **Cero contenido de "antes"** (kit, plan, ruta, alertas) - Ready.gov, IFRC y las autoridades colombianas lo tratan como la mitad del trabajo.
3. **Sin condicionantes de contexto** (construcción informal, costa, piso alto, montaña, carro).
4. **Sin fecha de revisión ni fuente visible** en ninguna línea: el usuario no puede saber si el texto es de 2019 o de hoy.
5. **Sin selector de amenaza** y sin la tarjeta "Llama primero" como primer elemento de cada guía.
6. **Persona atrapada** solo cubierta para escombros de sismo (sección 4).

---

## 3. Guías por amenaza (texto propuesto + fuente + certeza)

Convenciones: **Tipo** V = VIDA, S = SEGURIDAD, C = COMODIDAD. **País**: SI = el texto o sus datos cambian por país; NO = física universal. "Texto" es borrador es-CO en tú (igual que el sitio hoy). Todo VIDA lleva `llamaPrimero` antepuesto: **"Llama primero al {número de emergencias del lugar}"**, resuelto desde el registro de números, nunca escrito a mano.

### 3.1 Sismo (corregido; reemplaza a `GUIA_SEGURIDAD` como propuesta, sin borrar la vigente)

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | Protégete donde estés y **no corras mientras se mueve**. Si el edificio es sismorresistente o estás en un piso alto: agáchate, protégete cabeza y cuello, agárrate; bajo una mesa **solo si es robusta**, o junto a una pared interior lejos de ventanas. | V | P-13, P-01, P-10 | A- (autoridad colombiana, pero es de Bogotá; el SGC solo dice "protege la cabeza con los brazos") | SI |
| 2 | Durante | Si estás en **construcción informal** (o casa de adobe de planta baja con techo pesado) y puedes salir en segundos: **sal de inmediato**, mirando qué cae a tu paso. | V | P-12, P-10 | **C** (difiere de P-01, "quédate dentro"; define distinto "construcción de riesgo") | SI |
| 3 | Durante | **No uses el ascensor.** **El marco de la puerta no es un lugar seguro** por sí mismo. | V | P-12, P-13, P-10 | A | NO |
| 4 | Durante | En la cama: quédate y protege cabeza y cuello con almohada o brazos. | V | P-12, P-01, P-10 | A | NO |
| 5 | Durante | Afuera: ve a un espacio abierto lejos de edificios, postes, cables y árboles. En carro: reduce, para lejos de postes y cables, **no sobre un puente**; en túnel, nicho de parqueo y quédate dentro. | V | P-12, P-10 | A | SI (vía, túneles) |
| 6 | Durante/Después | **Costa**: si el temblor fue tan fuerte que no podías mantenerte de pie, o fue muy largo, **al terminar sube a zona alta, lejos del mar y de los ríos. No esperes aviso.** | V | P-12, P-14, P-15, P-10 | A | SI |
| 7 | Después | Espera réplicas (repite el paso 1). No regreses a un edificio dañado hasta que lo revise personal competente. Usa escaleras. | V | P-13, P-12, P-10 | A | NO |
| 8 | Después | **Olor a gas:** no enciendas fósforos ni toques interruptores, ventila si es seguro, sal, y avisa a Bomberos desde afuera. No toques cables caídos. | V | P-12, P-10 | A | NO |

Notas de diseño: (a) el consejo 2 es el más delicado de toda la guía: depende de que el usuario clasifique su propia construcción. No publicar sin experto (D-2). (b) Preguntar "¿cómo es tu edificio?" no resuelve nada si la persona está temblando; el texto debe funcionar sin respuesta: "Si no sabes, protégete y sal cuando pare".

### 3.2 Inundación, creciente súbita y avenida torrencial
(En Colombia "avalancha" se usa en el habla corriente para una avenida torrencial o flujo de lodo; el glosario debe aceptarla como sinónimo de búsqueda. NO VERIFICADO en fuente primaria; es observación.)

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | Si te dicen que **evacúes, sal ya**. No esperes a ver subir el agua; una avenida torrencial llega sin tiempo. | V | P-02, P-10 | A | NO |
| 2 | Durante | Si oyes un ruido fuerte río arriba, el cauce cambia de caudal de golpe o el agua pasa de clara a lodosa: **aléjate del cauce hacia terreno alto**, no sigas la corriente. | V | P-11, S-06 | B | SI |
| 3 | Durante | **No camines, nades ni conduzcas por agua en movimiento.** Poca agua basta: 15 cm (6 pulgadas) en corriente pueden tumbar a un adulto. | V | P-02, P-10 | A (el número 15 cm); **C** para vehículos (ver 9) | NO |
| 4 | Durante | Si el agua entra y no pudiste salir: sube al **piso más alto**. Al techo solo si no hay más remedio y pide ayuda. **No te encierres en un ático.** | V | P-02, P-06, P-10 | A | NO |
| 5 | Durante | **No cruces puentes** sobre agua rápida. No pases barreras. | V | P-02 | B | NO |
| 6 | Durante/Después | No toques equipos eléctricos mojados ni nada estando en el agua: puede estar electrificada. Corta la luz solo si es seguro. | V | P-02, P-10 | A | NO |
| 7 | Después | No regreses hasta que la autoridad lo diga. El agua de la inundación puede traer químicos, aguas negras y escombros; no te metas. | S | P-02 | B | NO |
| 8 | Después | Pozos y tanques que se mojaron: hierve el agua 1 min (3 min sobre ~2.000 m). Cuidado con serpientes dentro de casa. | S | P-17, P-02, P-10 | A | NO |

Alertas: el IDEAM emite alertas hidrológicas por color (amarilla/naranja/roja) por creciente súbita e inundación; el procedimiento oficial describe la naranja como "prepararse" (S-03, solo resumen). **No mapear colores a acciones sin leer el procedimiento completo** (NO VERIFICADO).

### 3.3 Deslizamiento / movimiento en masa / flujo de escombros

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | Señales de **flujo rápido**: ruido que crece, árboles que crujen, rocas que chocan, agua que cambia de golpe de clara a lodosa o baja de repente. **Sal ya; no esperes a confirmar.** | V | P-09, P-11, P-19 | A | NO |
| 2 | Durante | Sal **del camino** del deslizamiento hacia terreno alto y fuera de su trayectoria (no cuesta abajo ni por el valle). Avisa a vecinos. | V | P-09, P-19, P-11 | A | NO |
| 3 | Antes/Durante | Con lluvia fuerte en ladera inestable, **muchas muertes ocurren mientras la gente duerme**: si hay señales, duerme en un lugar seguro. | V | P-09 | B | NO |
| 4 | Durante | Señales **lentas** en tu casa: puertas o ventanas que se atascan, grietas nuevas, muros que se separan, postes o árboles inclinados, agua que brota donde antes no. **Avisa a la autoridad y evacúa si llueve.** | V | P-09, P-11 | A | NO |
| 5 | Durante | **No cruces vías con barro o inundadas** ni puentes si viene un flujo. | V | P-09, P-11 | A | NO |
| 6 | Durante | Si no puedes escapar y estás dentro: **hazte un ovillo y protege la cabeza**. | V | P-11 | B (UNGRD lo cita según un buscador, no leído) | NO |
| 7 | Después | **Aléjate**: pueden venir más deslizamientos e inundación. Si hay alguien atrapado, **no entres a la zona del deslizamiento**: indica la ubicación a los rescatistas. | V | P-09, P-19, P-11 | A | NO |
| 8 | Después | No vuelvas hasta que profesionales revisen cimientos y terreno. | S | P-09 | A | NO |

Umbral de lluvia (">7-10 cm/día o 1 cm/h puede provocar aludes"): P-11. **No publicarlo como umbral** (no está calibrado a Colombia; el SGC/IDEAM tienen los suyos). NO VERIFICADO para uso en Colombia.

### 3.4 Incendio forestal
(Hoy es **diciembre**, temporada seca; S-01 dice que es muy probable un aumento de la propensión en zonas andinas sobre 2.400 m. Solo resumen: NO VERIFICADO.)

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | Si la autoridad ordena evacuar o ves fuego acercarse: **sal de inmediato**. El fuego puede ir más rápido que el aviso. | V | P-03, P-10 | A | NO |
| 2 | Antes/Durante | Sal **temprano** con niños, mayores y animales; apunta el vehículo hacia la salida. | V | P-10 | B | NO |
| 3 | Durante | **Humo:** mascarilla **N95** si tienes; encierra a la familia en una habitación sellada; limita el tiempo afuera. | V | P-03 | A (EE. UU.) | NO |
| 4 | Durante | Si quedas atrapado: **llama al número de emergencias, di tu ubicación exacta y enciende las luces** para que te vean. La ayuda puede tardar o no llegar. | V | P-03 | B | SI (número) |
| 5 | Durante | Último recurso, sin agua cerca: busca un claro de rocas, acuéstate boca abajo y cúbrete con tierra; respira cerca del suelo. | V | P-10 | **C** (solo IFRC; sin contraparte; muy contextual) | NO |
| 6 | Antes | **No hagas fogatas ni quemas**, no tires cigarrillos ni fósforos encendidos; reporta humo a las autoridades. | S | S-01 (solo resumen) | B | SI |
| 7 | Después | No regreses hasta que lo autoricen. Cuidado con **ceniza caliente y brasas ocultas** que pueden reencender. | S | P-03 | A | NO |
| 8 | Antes | Despeja material combustible junto a la vivienda. (Ready.gov da 30 pies/9 m; es cifra de EE. UU.: **no publicar la cifra**.) | C | P-03 | B | SI |

### 3.5 Erupción volcánica

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Antes/Durante | Conoce el **estado de alerta** de tu volcán (verde, amarillo, naranja, rojo). Rojo = en erupción: evacuación obligatoria de zonas de amenaza. **Esto es un sistema nuevo desde sept-2023: ya no se habla de "niveles".** | V | P-16, S-08(*) | A | **SI (Colombia/SGC)** |
| 2 | Durante | **Evacúa temprano** y obedece las órdenes aunque el entorno parezca seguro. | V | P-10, P-05 | A | NO |
| 3 | Durante | **Aléjate de los ríos y quebradas que nacen del volcán** y de las zonas a favor del viento. Un lahar (flujo de lodo) no se cruza ni se esquiva: avisa a otros. | V | P-05, P-10 | A | NO |
| 4 | Durante | **Ceniza:** quédate adentro, cierra puertas y ventanas, apaga ventiladores. Si sales: mascarilla N95 (o paño húmedo), gafas (sin lentes de contacto) y manga larga. | V | P-05, P-10 | A | NO |
| 5 | Durante | **Techos:** la ceniza mojada pesa; la mayoría de techos no aguanta más de ~10 cm. Si el techo es plano o de poca pendiente y cae mucha ceniza, no te quedes debajo. No subas a limpiar sin cuidado: resbala. | V | P-10, P-05 | A (cifra de IFRC) | NO |
| 6 | Durante | No conduzcas con ceniza (poca visibilidad, vías resbalosas, daña motores). | S | P-05, P-10 | A | NO |
| 7 | Después | Quédate hasta que la autoridad diga que es seguro. Humedece la ceniza antes de barrerla y usa mascarilla. | S | P-10, P-05 | A | NO |
| 8 | Después | Tapa los tanques y deja asentar la ceniza antes de usar el agua. | C | P-10 | B | NO |

(*) S-08 = noticia del SGC sobre el cambio de esquema (https://www2.sgc.gov.co/Noticias/Paginas/Colombia-cambia-su-esquema-de-medicion-de-la-actividad-volcanica.aspx), vista solo como resultado de búsqueda; el cambio a septiembre de 2023 sale de ese resumen y de la hoja de Manizales. NO VERIFICADO el texto original.

Colombia: **la lista de volcanes y el estado actual de cada uno NO se pudo verificar** (la página de volcanes del SGC devolvió 403). No escribir nombres de volcanes ni estados en la guía: se enlaza a la fuente.

### 3.6 Tsunami

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | **Alerta personal:** si sientes un temblor muy fuerte o largo que no deja estar de pie, ves que el mar se retira o sube de golpe, o oyes un ruido fuerte del mar: **evacúa ya, sin esperar ninguna orden.** | V | P-14, P-15, P-04 | A (DIMAR) | SI |
| 2 | Durante | Ve a una **zona alta** o lo más lejos de la costa que puedas, por las rutas y puntos de encuentro de tu municipio. | V | P-14, P-04 | A | SI |
| 3 | Durante | **Ríos y esteros:** el tsunami entra por ellos varios kilómetros; aléjate también de las desembocaduras. | V | P-10 | B | NO |
| 4 | Durante | Si no alcanzas zona alta: piso 3 o superior de un edificio resistente, techo, árbol, o algo que flote. (Último recurso.) | V | P-10 | **C** (solo IFRC; "edificio resistente" sin definición) | NO |
| 5 | Durante | **No es una sola ola.** No regreses tras la primera; espera el aviso oficial de fin. | V | P-10, P-14 (según resumen) | A | NO |
| 6 | Durante | En barco en el mar: **mar adentro**; en puerto: sal a tierra. | V | P-04, P-10 | A | NO |
| 7 | Antes | Estados oficiales (DIMAR): Informativo, Vigilancia, Advertencia, Alerta. **No son consecutivos.** En Advertencia se cierran playas y se pide ir a zonas altas. | S | P-14 | A | **SI (Colombia)** |
| 8 | Después | Evita el agua con escombros y los cables caídos. No te acerques a la costa a mirar. | S | P-04 | A | NO |

Dónde: según el SGC (P-15) el riesgo histórico es del **Pacífico** (Nariño y Cauca, con Tumaco entre los más afectados); el Caribe no tiene registros de impacto, aunque el SGC no lo descarta. No mostrar la guía de tsunami a todo el país: solo a municipios costeros (campo `ambito.regiones`).

### 3.7 Huracán / ciclón tropical
(Colombia: archipiélago de San Andrés, Providencia y Santa Catalina y costa Caribe. El inicio de temporada el 1 de junio figura en un titular de la DIMAR; **el fin de temporada (30 de noviembre) NO VERIFICADO**. Hoy, 15-dic, probablemente fuera de temporada.)

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Antes/Durante | Si la autoridad ordena evacuar, **evacúa de inmediato**. | V | P-06 | A | SI |
| 2 | Antes | La **marejada ciclónica** (el mar que entra a tierra) fue históricamente la principal causa de muerte por huracán **en EE. UU.** Si vives en zona baja de costa, sigue la orden de evacuación. (Dato propio de EE. UU.: no extrapolar la estadística.) | V | P-06 | B | SI |
| 3 | Durante | Vientos: refugio designado o **cuarto interior**, lejos de ventanas; quédate hasta que el evento pase por completo. | V | P-06, S-02 | B | NO |
| 4 | Durante | Si el agua te encierra, sube al piso más alto, **no al ático cerrado**. | V | P-06 | A | NO |
| 5 | Después | **No camines ni conduzcas por agua**; puede estar electrificada. Cables caídos: no te acerques. | V | P-06, P-02 | A | NO |
| 6 | Después | **Generadores, estufas y carbón solo afuera**, lejos de ventanas y puertas. Dolor de cabeza, mareo, náuseas o confusión = posible monóxido de carbono: sal al aire libre y llama. | V | P-20 | A | NO |
| 7 | Antes | Radio de pilas, cargadores, mochila de emergencia; informarse solo en canales oficiales. | S | S-02 | B | SI |
| 8 | Después | Ponte guantes, botas y mascarilla para limpiar; trabaja con alguien más. | C | P-06 | A | NO |

Niveles "advertencia" y "alarma" (12-24 h) vistos solo en un documento de la Gobernación (resumen): NO VERIFICADO; no publicar.

### 3.8 Ola de calor

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | **Golpe de calor = emergencia.** Piel roja, caliente y seca sin sudor, confusión, desmayo, temperatura de ~40 °C: **llama al número de emergencias** y, mientras llegan, lleva a la persona a la sombra y enfríala con paños mojados en cuello, axilas e ingle. | V | P-07 | A (EE. UU.; MinSalud/ Cali coinciden en 40 °C según resumen) | SI (número) |
| 2 | Durante | **Nunca dejes a una persona ni a una mascota en un carro cerrado.** | V | P-07 | A | NO |
| 3 | Durante | Agotamiento por calor (sudor intenso, palidez, calambres, mareo, náuseas): lugar fresco, quita ropa de más, sorbos de agua; busca atención si empeora o dura más de 1 hora. | V | P-07 | A | NO |
| 4 | Durante | Más riesgo: bebés y niños, mayores de 65, embarazadas, personas con enfermedades crónicas o que viven solas. **Visita a vecinos.** | V | P-07, P-18 | A | NO |
| 5 | Durante | Toma líquidos sin esperar la sed; evita esfuerzo en horas centrales (MinSalud: 10 a. m.-4 p. m., solo resumen). | S | P-07, P-18, S-04 | B | SI |
| 6 | Durante | El ventilador **no** baja la temperatura corporal; úsalo solo con calor moderado. | S | P-07, P-18 | B (EE. UU.; la regla "menos de 90 °F/32 °C" es de CDC) | SI |
| 7 | Durante | No dejes ni cambies tus medicinas sin hablar con tu médico. | S | P-18 | A | NO |
| 8 | Durante | Ropa ligera y clara, sombra, cortinas cerradas. | C | P-07 | A | NO |

**No copiar** "ve a un centro de enfriamiento": no existen como política colombiana verificada.

### 3.9 Ola de frío / helada (baja prioridad en Colombia)
Colombia: las heladas afectan sobre todo los altiplanos fríos (2.500-3.000 m; Cundiboyacense) en temporadas secas, y los avisos del IDEAM van dirigidos a **agricultores y ganaderos**, no a hipotermia de la población (resumen de buscador, no abierto). **No hallé guía oficial colombiana para población sobre hipotermia: NO VERIFICADO.** Se propone fase 2 y usar P-08 solo para física universal.

| # | Fase | Consejo propuesto | Tipo | Fuente | Certeza | País |
|---|---|---|---|---|---|---|
| 1 | Durante | **Hipotermia** (temblor, torpeza, habla arrastrada, confusión, somnolencia): lugar cálido, seca y abriga **pecho, cuello, cabeza e ingle** primero; llama al número de emergencias. | V | P-08 | B (EE. UU.) | SI |
| 2 | Durante | **Monóxido de carbono:** nada de fogón, horno, brasero o generador dentro; si hay dolor de cabeza, mareo o náuseas con una estufa encendida, sal al aire libre. | V | P-08, P-20 | A | NO |
| 3 | Durante | Congelación local (piel blanca, gris o cerosa, sin sensibilidad): agua tibia, **no frotar**, no calor directo. | V | P-08 | B | NO |
| 4 | Durante | Capas de ropa, limita el tiempo afuera, cuida a niños y mayores. | S | P-08 | B | NO |
| 5 | Durante | Atascado en el carro (nieve/páramo): quédate dentro, con abrigo y agua. (Contexto EE. UU.: NO VERIFICADO para Colombia.) | S | P-08 | **C** | SI |

---

## 4. La persona atrapada o enterrada (transversal a todas las amenazas)

Cada amenaza tiene un modo de atrapar. La guía debe tener una **fase propia `atrapado`** (no mezclada en "durante"), con un máximo de 5 líneas, siempre legibles sin conexión.

### 4.1 Si eres tú quien está atrapado

| Situación | Qué hacer (texto propuesto) | Tipo | Fuente | Certeza |
|---|---|---|---|---|
| **Bajo escombros (sismo, derrumbe)** | 1) Mantén la calma y **avisa por mensaje de texto** (las llamadas saturan la red). 2) **Cúbrete la boca y la nariz** con tu camisa. 3) **No grites** (respiras polvo): usa un **silbato** o golpea una tubería o pared con un objeto de metal. 4) Si sangras, presiona la herida. 5) No enciendas fósforos ni encendedor (gas). 6) Evita salidas arriesgadas: moverte puede derrumbar más. | V | P-01, P-12, P-10 | A |
| **Bajo un deslizamiento o flujo de lodo** | Si no pudiste salir, dentro de la casa: ovillo, protege la cabeza. Atrapado bajo lodo: **NO VERIFICADO** (ninguna fuente abierta da instrucciones; CDC lo dice expresamente). No inventar. | V/D | P-11, P-19 | **D** |
| **En un edificio inundado** | Sube al piso más alto; techo solo si es necesario y haz señales; no te encierres en un ático cerrado. | V | P-02, P-06 | A |
| **En un vehículo con agua en movimiento** | **CONTRADICCIÓN:** Ready.gov "quédate dentro, y si el agua sube, sube al techo"; IFRC "si se detiene, abandónalo y sube a terreno alto; si se hunde, abre las ventanas"; NWS "sal y busca terreno alto" (resumen). **No publicar hasta que un experto decida (D-4).** | V | P-02, P-10, S-05 | **C** |
| **Atrapado por fuego** | Llama al número de emergencias, di tu ubicación exacta, **enciende luces**. Mensaje de IFRC (cubrirse con tierra, estanque) es de último recurso y de certeza C. | V | P-03, P-10 | B / C |
| **Por tsunami (agua te arrastra)** | Agárrate de algo que flote (balsa, tronco). | V | P-10 | B |
| **Por ceniza o lahar** | Si estás en la ruta de un lahar: no lo cruces, sal del cauce hacia lo alto. No hay fuente abierta sobre atrapado por lahar. | V/D | P-10 | **D** |
| **Por avalancha de nieve** | Fuera de alcance y **sin fuente primaria abierta** (solo prensa divulgativa). | D | - | **D** |

**Para la pantalla SOS (no para la página de guías):** la persona atrapada casi nunca tiene señal ni cabeza para leer. Diseñar una tarjeta de **5 líneas, ≤ 12 palabras cada una**, precargada offline, que se abra desde el botón "Estoy atrapado". Esa tarjeta es la única pieza de guía que Puente debería imprimir en un PDF de 1 hoja para repartir por adelantado.

### 4.2 Si eres quien busca a alguien atrapado (familiar, vecino, voluntario)
- **No entres a la zona del deslizamiento, de la corriente ni de la estructura inestable**; di dónde está la persona a los rescatistas (P-09, P-19, P-12).
- **No intentes rescatar a quien está bajo escombros** si no eres personal capacitado; ayuda a quien ves en la superficie (P-12). Puente repite esto en el FAQ actual y es correcto.
- **Guardar silencio y escuchar** para ubicar sonidos, o "marcar" el punto: el FAQ actual lo menciona; **no hallé en fuente abierta** la práctica de "silencio total" (se buscó INSARAG; el resultado fue solo índices). NO VERIFICADO: si se incluye, pedir a Bomberos que la valide.
- **Síndrome de aplastamiento** (persona atrapada horas bajo peso): **no investigado**; es una pieza médica que requiere fuente de la Cruz Roja o de medicina de emergencias. Hasta entonces, la guía solo dice "llama al número de emergencias y no la muevas si no hay peligro inmediato" (esta última línea también SIN FUENTE: ver GS-3.2).

---

## 5. Qué cambia según el país (marcar `dependePais`)

| Elemento | Por qué cambia | Regla de datos |
|---|---|---|
| Número de emergencias y de cada servicio | Cada país asigna los suyos; en Colombia, 123 único (CRC) | Siempre desde `REGISTROS_EMERGENCIA`; **prohibido** escribir un número en el texto |
| Entidades (SGC, IDEAM, UNGRD, DIMAR, IDIGER, Cruz Roja) | Nombres, siglas y sitios | Campo `entidades[]` por país, con URL; el texto usa `{entidad.sismologica}` etc. |
| Sistema de alertas | Volcán: 4 estados SGC (Colombia). Tsunami: 4 estados DIMAR. Hidrología: colores IDEAM. Los demás países tienen otros | No mapear entre países; cada país trae su tabla de significados |
| Tipo de construcción y consejo de sismo | Informal/adobe/sismorresistente | Consejo con `condiciones` (`construccion`) |
| Zonas de riesgo (costa Pacífico, volcanes, ladera) | Geografía | `ambito.regiones` (códigos DANE en CO) |
| Unidades | m/pies, °C/°F | Almacenar SI; mostrar según locale |
| Estacionalidad (huracanes, incendios, heladas) | Hemisferio y región | Campo `temporadas` opcional; **la UI no oculta una guía por temporada** (un huracán fuera de temporada existe) |
| Idioma y tono | es-CO vs es-MX; "tú" vs "usted" | `idioma` + `variante` |

**Reglas de fallback:** 1) guía del país del evento si existe y está **publicada**; 2) guía global (IFRC PAPE adaptada) con aviso explícito **"Esta guía no es oficial de tu país. En caso de duda, sigue a la autoridad local"**; 3) nunca mezclar el número de un país con el texto de otro. Esto sigue la regla de informe 04 §3.8: el país de la guía sale de **dónde está la persona ahora**, no de su idioma.

**Fuente mundial recomendada para el fallback:** IFRC PAPE 2.0 (P-10): consenso internacional pensado para ser **localizado** ("contextualización vinculada a la acción"). La Cruz Roja Colombiana es miembro de la IFRC, así que es el aliado natural para la revisión de contenido (D-3). **Licencia de uso del texto de IFRC y de Ready.gov: NO VERIFICADO**; redactar con palabras propias y citar.

---

## 6. Estructura de datos propuesta (una fuente de verdad, versionada, por país, es/en)

**Principio:** el consejo es un **dato con evidencia**, igual que el número de emergencia del informe 04. Ya existe el patrón en `src/content/emergencia/` (`tipos.ts`, `registros.ts`, `resolver.ts`, tests). Se espeja, sin tocarlo.

### 6.1 Archivos (todos nuevos; no se edita nada existente)
```
src/content/guias/
  tipos.ts              // tipos de abajo
  fuentes.ts            // registro de Fuente (id, url, fechaConsulta, snapshot)
  amenazas.ts           // catálogo de Amenaza + mapeo a TipoIncidente
  consejos/
    global/sismo.ts     // consejos del ámbito "global" (IFRC adaptado)
    CO/sismo.ts         // consejos del ámbito "CO"
    CO/tsunami.ts ...   // un archivo por amenaza y ámbito
  revisiones.ts         // firmas de revisión (append-only)
  resolver.ts           // elige consejos por (amenaza, país, idioma, contexto)
  __tests__/            // invariantes (6.4)
  CHANGELOG-GUIAS.md
```
Tipos TypeScript en lugar de JSON de BD: se verifican en compilación, se versionan en git (quién, cuándo, por qué), caben en el precache offline y no se pueden alterar desde un panel sin dejar rastro. Un build puede generar `public/guias.v{N}.json` para el service worker.

### 6.2 Tipos

```ts
export type Amenaza =
  | "SISMO" | "TSUNAMI" | "INUNDACION" | "DESLIZAMIENTO"
  | "INCENDIO_FORESTAL" | "VOLCAN" | "CICLON" | "CALOR" | "FRIO";

export type Fase = "antes" | "durante" | "despues" | "atrapado";
export type Prioridad = "VIDA" | "SEGURIDAD" | "COMODIDAD";
export type Certeza = "A" | "B" | "C" | "D";           // C y D nunca se publican
export type Estado = "borrador" | "en_revision" | "publicada" | "retirada";

export interface FuenteRef { fuenteId: string; fragmento?: string; } // fragmento = paráfrasis ubicable

export interface Fuente {
  id: string;                     // "P-13"
  entidad: string;                // "IDIGER + Bomberos de Bogotá"
  titulo: string;
  url: string;
  tipo: "primaria" | "secundaria";
  paisEmisor: string;             // iso2
  fechaDocumento?: string;        // ISO
  fechaConsulta: string;          // ISO, obligatoria
  snapshotUrl?: string;           // Wayback o copia propia, para cuando la URL muera
  sha256?: string;                // del snapshot
}

export interface Consejo {
  id: string;                     // estable: "sismo.durante.no-correr"  (nunca se reutiliza)
  amenaza: Amenaza;
  fase: Fase;
  prioridad: Prioridad;
  orden: number;                  // dentro de (amenaza, fase); VIDA siempre antes
  ambito: { pais: string | "global"; regiones?: string[] };   // CO + códigos DANE
  condiciones?: { construccion?: "sismorresistente" | "informal"; costa?: boolean; vehiculo?: boolean };
  texto: { es: string; en?: string };        // placeholders: {NUMERO_EMERGENCIA}, {ENTIDAD_SISMOLOGICA}
  textoCorto?: { es: string; en?: string };  // <= 90 caracteres, para la tarjeta SOS
  fuentes: FuenteRef[];
  certeza: Certeza;
  dependePais: boolean;
  version: number;                // sube con cada cambio de texto
  estado: Estado;
  vigenteDesde: string;
  proximaRevision: string;        // VIDA: 6 meses; SEGURIDAD: 12; COMODIDAD: 18
  reemplazaA?: string;            // consejo global que este sustituye en el país
  retiradoMotivo?: string;
}

export interface Revision {       // append-only, nunca se edita
  consejoId: string;
  version: number;                // la versión del texto revisada
  rol: "contenido" | "idioma-es" | "idioma-en" | "fuentes" | "legal";
  revisor: string;                // nombre
  organizacion?: string;
  fecha: string;
  resultado: "aprobado" | "cambios" | "rechazado";
  hashTexto: string;              // sha256 de texto.es+texto.en revisados
  nota?: string;
}
```

**Mapeo con el schema actual** (`TipoIncidente = SISMO | INUNDACION | DESLIZAMIENTO | INCENDIO | OTRO`):

| Amenaza de la guía | `TipoIncidente` hoy | Propuesta |
|---|---|---|
| SISMO | SISMO | igual |
| INUNDACION (incluye avenida torrencial) | INUNDACION | igual |
| DESLIZAMIENTO | DESLIZAMIENTO | igual |
| INCENDIO_FORESTAL | INCENDIO | igual (incendio estructural sería otro caso) |
| TSUNAMI, VOLCAN, CICLON, CALOR, FRIO | OTRO | **añadir valores al enum** en una migración aditiva (T2) o dejar `OTRO` + `subtipo`. Es decisión D-8 |

Atrapamiento no es una amenaza: es una **situación** ortogonal; en el SOS se modela como campo del caso (no como `TipoIncidente`), y la guía lo resuelve con `fase = "atrapado"`.

### 6.3 Resolución y versionado
- **Orden de resolución** (idéntico al resolver de emergencia): `(amenaza, país, idioma, contexto)` -> consejos `publicada` del país -> los `global` no reemplazados -> si faltan en `en`, caen a `es` **con aviso**, nunca a traducción automática sin firmar.
- **Versionado:** `version` por consejo + `CHANGELOG-GUIAS.md` (Keep a Changelog; "Seguridad vital" como categoría propia). Cambiar texto = sube `version` y **invalida las revisiones** (el `hashTexto` ya no coincide). `id` nunca se reutiliza; retirar = `estado: retirada` + `retiradoMotivo`, **no borrar** (REGLA #6.0).
- **Mostrar siempre:** "Revisada por [organización] el [fecha]" y "Fuente: [entidad]". Si no hay firma: **"Pendiente de revisión por un experto"** en lugar de apariencia oficial.
- **Offline:** el service worker precachea el JSON versionado de la **fase `atrapado`** y de los consejos VIDA primero; el resto, después.

### 6.4 Invariantes que deben romper el build (REGLA #9: lo frágil se prueba)
1. Todo consejo `publicada` con `prioridad: VIDA` tiene **al menos una fuente `primaria`**, con `url` y `fechaConsulta`.
2. Todo consejo `VIDA` publicado tiene **2 `Revision` aprobadas vigentes** (`contenido` + `idioma-es`; más `idioma-en` si hay texto en inglés) cuyo `hashTexto` coincide con el texto actual.
3. **Ningún consejo `certeza: C` o `D` está `publicada`.**
4. Por amenaza y fase visible: **5 a 8** consejos; los `VIDA` van antes que `SEGURIDAD` y `COMODIDAD`.
5. **Cero números de emergencia literales** en `texto` (patrón `\b1?\d{2,3}\b` fuera de placeholders); solo `{NUMERO_EMERGENCIA}`, resuelto desde el registro.
6. **Lista de frases prohibidas** (promesas): "ayuda en camino", "llegará", "te rescatarán", "en X minutos", "garantizado", "estás a salvo". Es una prueba de contenido; falla si aparece.
7. Paridad es/en de claves para los `VIDA`; un idioma sin `Revision` `idioma-xx` no se sirve para esas claves (regla de informe 04 §3.6).
8. `proximaRevision` vencida: **advertencia** en CI; **falla** en el build de release para `VIDA`.
9. Todo consejo con `dependePais: true` y `ambito.pais = "global"` lleva el aviso "no es oficial de tu país" en el render.
10. Cada `Fuente.url` responde 2xx en un job semanal (enlace roto = issue automático; **no** rompe el build).
11. Todo `TipoIncidente` tiene una `Amenaza` mapeada (test de exhaustividad).

---

## 7. Procedimiento de revisión humana antes de publicar

Ninguna guía se publica porque "un modelo la redactó bien". El modelo (yo) redacta; **personas** responsables firman.

| Etapa | Quién | Qué hace | Salida | Gate |
|---|---|---|---|---|
| 0 Borrador | Editor del proyecto | Redacta desde fuentes **primarias**, una por consejo; pone `certeza` y `prioridad` | PR con `estado: borrador` | Todo `VIDA` con URL y fecha |
| 1 Verificación de fuentes | 2.ª persona (no el autor) | Abre **cada URL**, comprueba que el texto dice lo que el consejo dice; guarda snapshot + hash | `Revision` rol `fuentes` | Si no coincide: vuelve a 0 |
| 2 Revisión de contenido | **Experto**: bombero, paramédico/Cruz Roja, geólogo/ingeniero estructural, según amenaza | Valida que el consejo es correcto y seguro **en Colombia**; resuelve los `C` | `Revision` rol `contenido` | Sin firma, no se publica un VIDA |
| 3 Idioma | Hablante nativo (es-CO); para `en`, nativo + **retrotraducción** documentada | Claridad, falsos amigos, urgencia | `Revision` rol `idioma-*` | Un idioma sin firma cae a `es` con aviso |
| 4 Comprensión | 5 personas no técnicas | Se les da la tarjeta 20 segundos y se pregunta "¿qué haces primero?" (VIDA y `atrapado`) | Registro de resultados | ≥ 4 de 5 responden bien; si no, se reescribe |
| 5 Legal y no-promesa | Abogado o revisor legal (informe 06) | Confirma que no hay promesa de rescate ni consejo médico fuera de fuente | `Revision` rol `legal` | Solo para fase `atrapado` y guías de primeros auxilios |
| 6 Publicación | Mantenedor | `estado: publicada`, tag `guias-vX.Y.Z`, entrada en CHANGELOG | Release | Todas las invariantes de 6.4 en verde |
| 7 Vigilancia | Job semanal + persona | Caducidad (`proximaRevision`), enlaces rotos, **diff de la fuente**; revisión extraordinaria tras un evento mayor o un cambio de política de la autoridad | Issue automático | VIDA: plazo máximo 30 días para reaccionar |

**Mientras no haya revisor humano (hoy: ninguno nombrado):** el contenido puede vivir en el repo en `borrador`/`en_revision`, **no** se muestra como guía. La página debe seguir enlazando a las autoridades (SGC, DIMAR, UNGRD, Cruz Roja) y a "Llama primero al 123". Esto es honesto; publicar texto sin firma con aspecto oficial no lo es.

**Revisión de la guía actual (sismo):** se aplica el mismo procedimiento; la línea GS-6.2 (ERROR potencial) y los puntos LE-2, LE-3 y RE-3 son **correcciones de contenido de bajo costo** que se pueden hacer antes del primer revisor (ver D-1, porque tocan texto existente).

---

## 8. Redacción para seguridad vital (aplicando `copywriter-senior`)

**Idea única por pantalla:** "qué hago ahora". **CTA único:** llamar al número de emergencias. Ningún texto de seguridad lleva patrocinio, donación ni promesa (plan maestro §1, "Do No Harm").

### 8.1 Reglas de estilo (para que el editor y el revisor las usen igual)
1. **Primero el verbo.** "Sal ya." "Cúbrete la boca." Una acción por línea; ≤ 15 palabras en VIDA.
2. **Orden de urgencia = orden de lectura.** VIDA primero, siempre; el "por qué" va **después** y en una línea.
3. **Sin adjetivos vacíos** ("rápidamente", "inmediatamente" más de una vez por pantalla); "ya" y "ahora" bastan.
4. **Sin miedo gratuito ni calma ordenada:** no "mantén la calma" como primera línea (no es una acción); sí "respira y haz esto".
5. **Nunca prometer:** no "llegará ayuda", no tiempos, no "estás a salvo". Frases aprobadas: "Si puedes, llama ahora al 123." "Esto no reemplaza a quienes responden la emergencia."
6. **Una voz: tú**, como el resto del sitio, con vocabulario neutral colombiano ("temblor/sismo", "ascensor", "mascarilla/tapabocas"). **Glosario fijo** es-CO <-> en para: sismo/earthquake, atrapado/trapped, avenida torrencial/flash flood, deslizamiento/landslide, refugio/shelter, albergue/shelter.
7. **Número siempre variable** (`{NUMERO_EMERGENCIA}`), nunca incrustado; así un cambio de país no deja un 123 colgando.
8. **Formato de tarjeta:** título = situación ("Si estás atrapado bajo escombros"), 3-5 líneas con verbo, y la fuente en una línea gris. Sin emoji ni colores como único portador de significado.

### 8.2 Ejemplos (para validar tono, no para publicar sin firma)

| Situación | ES (borrador) | EN (borrador, sin revisión nativa) |
|---|---|---|
| Atrapado bajo escombros | "Estás atrapado. 1) Escribe por texto: dónde estás. 2) Cúbrete la boca y la nariz. 3) No grites: golpea un tubo o usa un silbato. 4) Si sangras, presiona la herida. 5) No enciendas fuego." | "You're trapped. 1) Text where you are. 2) Cover your mouth and nose. 3) Don't shout: tap a pipe or blow a whistle. 4) If bleeding, press on the wound. 5) Don't light a flame." |
| Tsunami, costa | "Si el temblor te tumbó o duró mucho: sube ya a lo alto y lejos del mar. No esperes aviso. No vuelvas tras la primera ola." | "If the quake knocked you down or lasted long: go up and inland now. Don't wait for a warning. Don't return after the first wave." |
| Pie obligatorio de toda tarjeta | "Llama primero al {NUMERO_EMERGENCIA}. Puente no es un servicio de rescate y no puede prometerte ayuda ni tiempos." | "Call {EMERGENCY_NUMBER} first. Puente is not a rescue service and cannot promise help or response times." |

### 8.3 Simulación del turno siguiente (lo que la tarjeta provoca)
- Quien lee "Llama primero al 123" y **no tiene señal** necesita saber qué hacer: la tarjeta debe decir "Si no hay señal, manda un SMS/mensaje y espera tener cobertura; guarda batería". El SMS al 123 **NO está verificado** (informe 04): no escribirlo. Texto honesto: "Si no puedes llamar, escribe por mensaje de texto a un contacto y ahorra batería." (la CRC no menciona SMS al 123.)
- Quien está atrapado y **solo tiene la pantalla**: la tarjeta de 5 líneas debe abrir sin red, con letra grande y sin animaciones.
- Quien busca a un familiar atrapado y **quiere entrar a ayudar**: el primer renglón de la fase "Si buscas a alguien" es "No entres" (sección 4.2).

---

## 9. Contradicciones entre fuentes primarias (no resolver en silencio)

| # | Tema | Fuente A | Fuente B | Cómo se maneja |
|---|---|---|---|---|
| X-1 | Sismo: ¿quedarse o salir? | Ready.gov: "quédate dentro, no corras, evita marcos" (P-01). IDIGER: protegerse y no evacuar durante el movimiento (P-13). | SGC: **construcción informal, salir de inmediato** (P-12). IFRC: casa de adobe de planta baja con techo pesado, salir rápido (P-10). IFRC también escribe, en la misma nota, "lightweight roofs pose little danger" (leído literal en la versión en inglés; el titular dice "heavy roof"; **inconsistencia interna a reportar a IFRC**). | Texto condicionado en 3.1 (#1 y #2); el #2 es `certeza C` hasta que un ingeniero estructural lo cierre |
| X-2 | "Triángulo de la vida" / marco de puerta | SGC: marco no es seguro (P-12). IDIGER: no se recomienda en general (P-13). | Prensa 2026 dice que la UNGRD no confía en el "triángulo" (S-07, secundaria; **no hay vocero identificado**). | Se publica "no te pares en el marco" (A). La referencia al "triángulo de la vida" NO se publica: sin fuente primaria |
| X-3 | Vehículo atrapado en agua | Ready.gov: "quédate dentro; si el agua sube dentro, al techo" (P-02) | IFRC: "abandónalo, sube a terreno alto; si se hunde, abre ventanas" (P-10); NWS (resumen): "sal" | `certeza C`. **No publicar** (D-4) |
| X-4 | Profundidad que arrastra un carro | Ready.gov: "1 pie (~30 cm) de agua en movimiento barre un vehículo" (P-02) | IFRC: "20 cm hacen perder el control; 50 cm arrastran casi todos" (P-10). NWS (resumen): 12 pulgadas a 2 pies, hasta 18 pulgadas en otras páginas | **No publicar cifra para vehículos.** Solo la de personas: 15 cm (P-02, P-10 coinciden) |
| X-5 | Tsunami: altura y distancia | IFRC: **30 m sobre el mar o 3 km tierra adentro** (P-10) | Ready.gov: **100 pies (~30 m) o 1 milla (~1,6 km)** (P-04) | **No publicar cifras.** Rutas y puntos de encuentro del municipio (P-14) |
| X-6 | Tsunami: cuándo volver | IFRC: "sin aviso oficial, puedes volver tras 2 horas si no hubo impacto"; pero también "las olas pueden seguir por horas" (P-10, texto interno) | DIMAR: serie de olas, no volver tras la primera, esperar aviso oficial (P-14, resumen) | Se publica "espera el aviso oficial de fin". La regla de 2 horas se descarta |
| X-7 | Profundidad de referencia de ceniza | IFRC: techo aguanta ≤ ~10 cm de ceniza húmeda (P-10) | Ready.gov no da cifra (P-05) | Cifra de una sola fuente: certeza A- solo con la nota "aprox."; revisar con SGC |
| X-8 | Número Cruz Roja | `informacion.ts`: `01 8000 110002` | Sitio oficial: `018005198534` (P-22) | Retirar hasta confirmar con la Cruz Roja (LE-2) |

Contexto no verificado: la prensa (S-07) sitúa un sismo M 7,4 el 10-ago-2026 y una discusión pública sobre mitos; **no lo confirmé en fuente primaria** ni lo uso como evidencia. Solo sirve para anticipar que el contenido de sismo se va a leer con lupa.

---

## 10. Decisiones que son de Cristian

(Las que reducen, reemplazan o cambian lo existente requieren 3 confirmaciones en intercambios distintos: REGLA #6.0.)

1. **D-1 Qué hacer con `GUIA_SEGURIDAD` actual.** Propuesta: **no borrar nada**; añadir la guía nueva de sismo (3.1) al lado y **marcar la vieja "pendiente de revisión"**. Las correcciones mínimas (LE-2 número de la Cruz Roja, RE-3 frase falsa del SGC, GS-6.2 condicionar el tablero, etiqueta del ICBF 01 8000) tocan texto existente: ¿las apruebas como corrección puntual de seguridad? **Mi recomendación es sí, y rápido**: LE-2 y RE-3 son afirmaciones que hoy pueden confundir a alguien en una emergencia.
2. **D-2 Consejo de "salir o quedarse" en sismo (3.1 #1/#2).** Es el consejo de más riesgo. Opciones: (a) publicar solo "protégete y sal cuando pare" (conservador, defendible); (b) esperar la firma de un ingeniero estructural y publicar la versión condicionada. Recomiendo (a) ya y (b) cuando haya firma.
3. **D-3 Revisor humano.** Sin él no se publica ningún VIDA. Candidatos naturales: Cruz Roja Colombiana (miembro IFRC), Bomberos, IDIGER (Bogotá) o UNGRD/SGC. ¿A quién se le pide, y con qué carta de intención? Es una conversación tuya, no de código.
4. **D-4 Contradicciones X-3 a X-5 (vehículo en agua, cifras de agua y tsunami):** mi propuesta es **no publicar** esas cifras y esos pasos y remitir a la autoridad local. ¿Aceptas ese vacío visible?
5. **D-5 Alcance de la primera entrega.** Propuesta: **v1 = sismo, inundación/avenida torrencial, deslizamiento, incendio forestal, tsunami (Pacífico) y volcán**; **fase 2 = ciclón, calor, frío** (por baja evidencia colombiana). ¿O prefieres las 9 desde el inicio, sabiendo que 3 salen con menos respaldo?
6. **D-6 Nivel de revisión de idioma.** El informe 04 clasifica "guías/recursos" como nivel C (máquina con etiqueta). Yo propongo **nivel A para todo `VIDA` y para `atrapado`** (nativo + retrotraducción) y C para el resto. Es más caro; ¿lo apruebas o las guías van solo en es al inicio?
7. **D-7 Tú o usted.** El sitio usa tú; el copy de marketing de la skill usa usted. Propongo **tú** en seguridad (coherencia con el SOS y velocidad de lectura). Confirmar.
8. **D-8 Cambio de schema.** ¿Añadir `TSUNAMI`, `VOLCAN`, `CICLON`, `CALOR`, `FRIO` a `TipoIncidente` (migración aditiva, T2 por `/sdd`) o dejar `OTRO` + subtipo? Recomiendo el enum, pero cambia el flujo de pago/alertas solo si algo depende de él: hay que revisarlo antes.
9. **D-9 Primeros auxilios.** Hemorragia, columna y aplastamiento no tienen fuente abierta. ¿Adoptamos las guías de primeros auxilios de la Cruz Roja/IFRC (hay que obtener permiso y texto) o Puente se limita a "llama y no muevas a la persona si no hay peligro"?
10. **D-10 Textos de la autoridad.** ¿Pedimos permiso por escrito a SGC/DIMAR/UNGRD para reproducir sus textos o los parafraseamos y citamos? **La licencia de Ready.gov e IFRC está NO VERIFICADA.**
11. **D-11 Visibilidad de la "pendiente de revisión".** ¿Aceptas que mientras no haya firma la página lo diga abiertamente, aunque reste "profesionalismo" a la vitrina de patrocinio? Mi criterio: sí; una vitrina honesta vende mejor que una guía falsamente oficial.

---

## 11. No verificado

- **Cifras y pasos físicos de la lista X (sección 9):** vehículo atrapado, profundidad que arrastra, altura/distancia de tsunami, regla de 2 horas, límite de ceniza en techo con cifra IFRC.
- **Primera ayuda:** hemorragia (fuera de atrapado), no mover columna, triage, aplastamiento, salud mental (OMS inaccesible: `who.int` no resolvió).
- **Colombia, texto original no leído:** UNGRD Circular 085/2026 (incendios), Plan Nacional de Ciclones, procedimiento IDEAM de alertas, MinSalud sobre calor, municipal de Cali (S-01 a S-06). Se vieron solo como resúmenes de buscador.
- **Volcanes:** lista de volcanes colombianos y estado actual (SGC `/volcanes` dio 403). Fecha exacta del cambio de esquema (sept-2023) y su fuente original: solo vía resultado de buscador.
- **Temporada de huracanes:** fin el 30-nov y "alerta de advertencia/alarma 12-24 h".
- **Altitudes** de Bogotá y Manizales (conocimiento general, no fuente) y **concentración de blanqueador comercial colombiano**.
- **Gratuidad y operación del 123** (solo asignación CRC); **SMS al 123** (informe 04: no verificado); **112/125** (informe 04 D13).
- **Cruz Roja `132`:** el sitio oficial no lo lista (solo `018005198534` y `601 794 6566`); lo confirma la CRC por informe 04, pero **no lo vi en el sitio de la Cruz Roja**.
- **UNGRD `018000113200`**: horario visto solo en informes en resumen.
- **URL `sismo.sgc.gov.co`**: ¿cuál es la URL canónica de "últimos sismos"?
- **Protocolo CAP/OASIS, GDACS, UNDRR, Sphere, USGS, INSARAG:** pedidos en la tarea; **no investigados** a fondo (INSARAG: solo índices; CAP: no consultado). No se menciona CAP en el diseño de datos más que como campo opcional futuro.
- **IFRC PAPE: secciones de calor extremo y frío** no leídas; las versiones ES de varias páginas salieron ilegibles (se usó EN).
- **Avalancha de nieve:** sin fuente primaria abierta; fuera de alcance para Colombia.
- **Licencias de reutilización** de Ready.gov, CDC e IFRC.
- **"Avalancha" = avenida torrencial** en el habla colombiana: observación propia.
- **Prensa:** sismo M 7,4 del 10-ago-2026 (S-07 y resultados de buscador): no confirmado.

---

## 12. Oportunidades de mejora y valoración honesta

1. **Lo más valioso y barato:** corregir hoy LE-2 (número de la Cruz Roja), RE-3 (SGC y reingreso), GS-6.2 (tablero con gas) y la etiqueta del ICBF. Son 4 ediciones de texto, riesgo cero de borrar alcance, y una de ellas es un número de teléfono posiblemente erróneo.
2. **El cuello de botella no es técnico: es humano.** Sin un experto firmante (D-3) todo este diseño produce borradores. Conseguirlo (Cruz Roja Colombiana es el candidato lógico) vale más que cualquier línea de código.
3. **Evitar el espejismo del volumen:** 9 amenazas x 8 consejos = 72 consejos que mantener y revisar cada 6 meses. Con un solo revisor, eso no escala; por eso propongo v1 con 6 amenazas y fase `atrapado` primero.
4. **Valoración:** esta investigación es **competente para un diseño y un borrador de contenido**, pero **el contenido NO está listo para publicarse**: una parte importante de los consejos VIDA descansa en fuentes de EE. UU. o de IFRC (2018) por falta de guía colombiana abierta para población (la columna Fuente de la sección 3 lo muestra consejo a consejo), y hay 8 contradicciones abiertas (sección 9). Llevarlo a "confiable" es trabajo continuo con personas, no una tarea que se cierra.

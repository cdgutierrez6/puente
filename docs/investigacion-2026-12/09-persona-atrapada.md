# 09 — Persona atrapada o enterrada (escombros, deslizamiento, lodo, nieve, vehículo, inundación, encierro)

Fecha de consulta de TODAS las fuentes: **2026-12-15**. Fase: solo investigación y diseño (no se editó código ni archivos existentes).
Skills aplicadas: `ux-senior` (flujo y copy bajo estrés, sin código) y `senior-security-auditor` (STRIDE, privacidad, abuso, daño por consejo).
Lee antes (no repetido aquí): `02-sos.md` (flujo SOS, geolocalización, SMS, Wake Lock), `04-numeros-emergencia-e-i18n.md` (números), `05-web-app-offline.md`, `06-legal-privacidad.md`, `10-diseno-ux-ui.md` (S1 de 2 toques), `20-plan-maestro.md` (niveles SOS, T5.2, D4).

Convención de etiquetas (igual que 02): **VERIFICADO** = leí la fuente (texto del PDF/página); **VÍA EXTRACTO** = lo vi solo en un resumen de buscador, no leí el original; **PROPUESTA** = decisión mía, no es un hecho; **NO VERIFICADO** = no hallé fuente primaria.

---

## 0. Veredicto corto (lo que cambia decisiones)

1. **La guía oficial colombiana existe y es citable.** La UNGRD publicó en noviembre de 2024 la *Guía de preparativos ante sismo* (ISBN 978-958-5509-35-1) y sus págs. 40-41 traen los pasos para tres casos: "encerrado pero no atrapado", "atrapado entre los escombros" y "en tu vehículo, atrapado entre escombros" (F1). Es la base del copy. **No inventamos nada: Puente cita y enlaza.**
2. **Casi todo el consejo oficial al atrapado existe SOLO para sismo/colapso.** Para deslizamiento, flujo de lodo, avenida torrencial y nieve **no encontré guía oficial para la persona ya atrapada** (solo para antes, durante o después, "no entres en el área"). Para vehículo en agua e inundación en edificio solo hay Ready.gov (EE. UU.). El producto debe **decir eso en pantalla** ("no encontramos una guía oficial específica para este caso") en vez de rellenar con consejos de prensa.
3. **Una PWA NO es la herramienta principal del atrapado; es un apoyo.** Los consejos oficiales son físicos (silbato, golpear 3 veces cada pocos minutos, cubrirse boca y nariz). Lo que sí puede hacer Puente con honestidad: (a) recordar y marcar el ritmo del golpeteo oficial, (b) armar un mensaje de texto con ubicación, (c) mostrar los datos para dictar a un operador, (d) bajar el consumo. Lo que **no** puede: seguir la ubicación en segundo plano, sonar con la pantalla bloqueada en iOS, garantizar GPS bajo escombros, cargar si el teléfono no tenía la página ya guardada.
4. **Tres contradicciones entre fuentes oficiales que no se pueden resolver desde un escritorio** (sección 9): texto vs. teléfono si hay fuga de gas (IFRC vs. Ready.gov/UNGRD), beber/comer del atrapado (nota clínica INSARAG vs. creencia popular) y torniquete (IFRC primeros auxilios vs. nota INSARAG sobre aplastamiento). Quedan para médico, con el texto en **bloqueado** hasta entonces.
5. **El modo "Alguien está atrapado cerca de mí" es más riesgoso que "Estoy atrapado/a".** El que ayuda es quien puede morir o provocar un segundo colapso. UNGRD, IFRC y Ready.gov coinciden: **no sacar a nadie de los escombros por tu cuenta, avisar, guiar a los equipos**. La pantalla debe **desanimar el rescate improvisado** antes que explicar cómo ayudar.
6. **Puente nivel 0 no tiene a nadie que reciba el aviso** (`20-plan-maestro.md`, "el nivel que se anuncia es el que existe"). Por eso ambos modos son **herramientas locales**: llamar al 123, mensaje a un contacto, tarjeta de datos. Nada se "envía a Puente" hasta que exista `SOS_ATENCION` (N1).

---

## 1. Fuentes (tabla de referencia; el resto del informe cita F-códigos)

Todas consultadas el **2026-12-15**.

| ID | Fuente | Tipo | Estado de lectura | URL |
|---|---|---|---|---|
| F1 | UNGRD, *Guía de preparativos ante sismo*, 1.ª ed., Bogotá, nov-2024, págs. 40-43 | Primaria (Colombia) | **VERIFICADO**: texto extraído del PDF (copia del repositorio institucional; el portal `portal.gestiondelriesgo.gov.co` no respondió desde mi red) | http://repositorio.gestiondelriesgo.gov.co/bitstream/handle/20.500.11762/41025/Guia-sismos-digital-f%20(5).pdf?sequence=4&isAllowed=y (mismo documento: https://portal.gestiondelriesgo.gov.co/Documents/Guias/Guia-sismos-digital-f%20(5)%20(2).pdf) |
| F2 | Cruz Roja Americana, *Earthquake Preparedness Checklist* (sección "If you are trapped") | Primaria (EE. UU.) | **VERIFICADO** (PDF leído) | https://www.redcross.org/content/dam/redcross/get-help/pdfs/earthquake/EN_Earthquake-Preparedness-Checklist.pdf |
| F3 | Ready.gov (FEMA), Earthquakes, "After an Earthquake" | Primaria (EE. UU.) | **VERIFICADO** (viñetas leídas) | https://www.ready.gov/earthquakes |
| F4 | CDC, *Stay safe after an earthquake* | Primaria (EE. UU.) | **VERIFICADO** | https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html |
| F5 | CT Prepares (Estado de Connecticut), Earthquakes, "Trapped under debris" | Oficial estatal (EE. UU.) | **VERIFICADO** | https://portal.ct.gov/ctprepares/types-of-emergencies/earthquakes |
| F6 | IFRC/Save the Children, *Public awareness and public education for DRR: key messages* (cap. 13 sismos y cap. 14 deslizamientos) | Primaria (internacional) | **VERIFICADO** (PDF leído) | https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf · https://www.ifrc.org/sites/default/files/2021-06/14-LANDSLIDE-HR.pdf |
| F7 | Ready.gov, Landslides and Debris Flow, "After a Landslide" | Primaria (EE. UU.) | **VERIFICADO** | https://www.ready.gov/landslides-debris-flow |
| F8 | Ready.gov, Floods (edificio y vehículo) | Primaria (EE. UU.) | **VERIFICADO** | https://www.ready.gov/floods |
| F9 | INSARAG Medical Working Group, *Medical management of the entrapped patient with crush syndrome*, v1.3, mar-2023 | Primaria (para equipos USAR, **no para público**) | **VERIFICADO** (PDF leído) | https://www.insarag.org/wp-content/uploads/2023/03/Attachment-C-MWG-The-Medical-Management-of-the-Entrapped-Patient-with-Crush-Syndrome-final-draft-March-2023.pdf |
| F10 | INSARAG Guidelines Vol. II Manual B (señales de equipo, fig. 24-26) y Vol. III Anexo B26 (marcado "V / L / D") | Primaria (para equipos USAR) | **VERIFICADO** (PDF; Manual B leído vía copia alojada en un sitio de capacitación, versión/fecha no confirmadas) | https://learnkenya.pcpm.org.pl/wp-content/uploads/2020/07/INSARAG-Guidelines-Vol-II-Man-B.pdf · https://bomberosbogota.gov.co/sites/default/files/documentos/INSARAG%20Guidelines%20Vol%20III%20-%20Annex%20B26%20-%20USAR%20Team%20Marking%20System%20and%20Signalling.pdf |
| F11 | IFRC et al., *International first aid, resuscitation and education guidelines 2020* (trauma, lesión espinal, hemorragia) | Primaria (internacional) | **VERIFICADO** parcial (grep de secciones relevantes) | https://www.ifrc.org/sites/default/files/2022-02/EN_GFARC_GUIDELINES_2020.pdf |
| F12 | Alcaldía de Santiago de Cali, "Organismos de socorro y autoridades hacen un llamado a mantener el silencio y despejar las zonas de rescate", 12-ago-2026 (USAR COL y Bomberos Cali) | Primaria municipal (Colombia) | **VERIFICADO** (página leída) | https://www.cali.gov.co/publicaciones/193632/organismos-de-socorro-y-autoridades-hacen-un-llamado-a-mantener-el-silencio-y-despejar-las-zonas-de-rescate/ |
| F13 | avalanche.org (US Forest Service avalanche centers), *Companion rescue* y *Avalanche survival techniques* | Primaria (EE. UU.) | **VERIFICADO** | https://avalanche.org/avalanche-encyclopedia/human/companion-rescue/ · https://avalanche.org/avalanche-encyclopedia/human/companion-rescue/avalanche-survival-techniques/ |
| F14 | MDN, Screen Wake Lock API | Documentación técnica | **VERIFICADO** | https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API |
| F15 | MDN, Vibration API y `Navigator.vibrate()` | Documentación técnica | **VERIFICADO** parcial (tabla de compatibilidad vacía en lo que recibí) | https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate |
| F16 | MDN, Web Audio best practices (autoplay) | Documentación técnica | **VERIFICADO** | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices |
| F17 | MDN, `GeolocationCoordinates.accuracy` y *Using the Geolocation API* | Documentación técnica | **VERIFICADO** | https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/accuracy · https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API/Using_the_Geolocation_API |
| F18 | MDN, Battery Status API | Documentación técnica | **VERIFICADO** parcial | https://developer.mozilla.org/en-US/docs/Web/API/Battery_Status_API |
| F19 | IETF RFC 5724, esquema URI `sms:` | Estándar | **VERIFICADO** | https://datatracker.ietf.org/doc/html/rfc5724 |
| F20 | Open Location Code (Plus Codes), especificación y repo (Apache-2.0) | Estándar abierto | **VERIFICADO** | https://github.com/google/open-location-code/blob/main/Documentation/Specification/specification.md · https://github.com/google/open-location-code |
| F21 | GPS.gov, *GPS accuracy* | Primaria (EE. UU.) | **VÍA EXTRACTO** (el sitio dice no actualizarse desde feb-2025) | https://www.gps.gov/systems/gps/performance/accuracy/ |
| F22 | U.S. Department of Energy, *Keeping mobile devices charged* | Primaria (EE. UU.) | **VERIFICADO** | https://www.energy.gov/node/4294623 |
| F23 | W3C WCAG 2.2, criterio 2.3.1 (tres destellos) | Estándar | **VERIFICADO** | https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html |
| F24 | WebKit Bugzilla 254545 (Wake Lock en web apps de pantalla de inicio), 270779 (torch); Apple Developer Forums 762582 y WebKit 198277/276016 (audio en PWA) | Reportes de desarrolladores | **VÍA EXTRACTO**; evidencia de foros, no documentación oficial | https://bugs.webkit.org/show_bug.cgi?id=254545 · https://bugs.webkit.org/show_bug.cgi?id=270779 · https://bugs.webkit.org/show_bug.cgi?id=198277 · https://developer.apple.com/forums/thread/762582 |
| F25 | Chrome for Developers, *ImageCapture* (linterna/torch como capacidad de la pista de video) | Documentación técnica | **VÍA EXTRACTO** | https://developer.chrome.com/blog/imagecapture |

Fuentes **descartadas como base de copy** (solo contexto): notas de prensa colombianas que "citan a la UNGRD o al SGC" (Euronews, Telemundo, El Tiempo, Cambio, RCN), el estudio de Cambridge "If I get trapped under debris…" (resumen de congreso 2007: la página **no tiene resumen** y no pude leer sus recomendaciones), y artículos de marcas de autos sobre vehículos sumergidos. Un resumen del SGC sobre "no intente rescatarlos" llegó **VÍA EXTRACTO** (no leí el original); la misma idea sí está en F1.

> Nota de contexto, **NO VERIFICADO por mí en SGC/UNGRD**: F12 y varias notas de prensa de agosto de 2026 hablan de un sismo fuerte en Colombia (10-ago-2026) con búsqueda en escombros en Cali. Lo uso solo por su contenido operativo (qué piden los equipos a la ciudadanía), no para afirmar cifras ni hechos del evento.

---

## 2. Escenarios de atrapamiento y qué cubre la fuente oficial

| # | Escenario | Términos Colombia (UNGRD) | ¿Hay guía oficial para el ATRAPADO? | ¿Y para quien está CERCA? |
|---|---|---|---|---|
| E1 | Entre escombros (edificio colapsado) | colapso estructural, "atrapado entre los escombros" | **Sí, completa** (F1 pág. 40-41; F2; F3; F4; F5) | **Sí** (F1: no sacarlo, reportar; F6/F7 análogo) |
| E2 | Encerrado pero no atrapado (cuarto, ascensor, sótano tras colapso parcial) | "encerrado, pero no atrapado" | **Sí** (F1 pág. 40). Ascensor: **NO VERIFICADO** (no hallé fuente primaria específica) | Parcial |
| E3 | En vehículo, bajo escombros | "estabas en tu vehículo y quedaste atrapado" | **Sí** (F1 pág. 41) | No específico |
| E4 | Inundación: en edificio | inundación, creciente | **Parcial** (F8, EE. UU.): subir al nivel más alto, no meterse en ático cerrado, techo solo si es necesario y allí hacer señales | No específico |
| E5 | Inundación o crecida: en vehículo | avenida torrencial, creciente súbita | **Parcial y con conflicto** (F8 dice quedarse dentro si el agua es rápida y subir al techo si sube dentro; la prensa dice "salir ya") | No específico |
| E6 | Deslizamiento / flujo de lodo / avenida torrencial: **enterrado** | movimiento en masa, avenida torrencial | **NO hallé guía oficial** (F6 solo: si no puedes evacuar, hazte bolita y protege la cabeza; F7 solo: muévete cuesta arriba) | **Sí** (F6, F7: aléjate del área, no entres, revisa personas atrapadas **sin entrar** y **dirige a los rescatistas**; vigila inundación posterior) |
| E7 | Avalancha de nieve | nevados (Ruiz, Huila, Tolima, Cocuy) | **Parcial** (F13: crear espacio de aire ante la boca **antes** de que la nieve se detenga; mantener la calma; rescate entre compañeros es lo decisivo). **Nada oficial sobre pedir ayuda enterrado** | F13 (compañeros) |
| E8 | Encierro por réplica o estructura inestable (no por escombros) | — | F1 (qué hacer, cuidado con vidrios, no abrir armarios) | — |

**Implicación de producto:** los escenarios E6 y E7 y parte de E5 no tienen texto oficial verificable para el atrapado. Se muestran **solo los consejos universales respaldados (F1/F2) con un aviso explícito** o, mejor, solo "llama / avisa / ubicación" (sección 8, pantalla A1).

---

## 3. (a) Qué dicen las fuentes oficiales que debe hacer la PERSONA ATRAPADA

Cada fila: consejo → quién lo dice → matices o contradicciones → decisión de uso. "Respaldo" cuenta solo fuentes primarias u oficiales de la tabla 1.

| # | Consejo | Quién lo respalda | Matices o conflicto | Uso en Puente |
|---|---|---|---|---|
| 1 | **Mantener la calma, respirar lento y profundo** (reduce estrés; "aumenta posibilidades de supervivencia", así lo dice la guía) | F1 págs. 40 (puntos 1 y 6) | Solo F1 | USAR (copy A-1). No repetir "aumenta supervivencia": es afirmación de F1, no la hacemos nuestra |
| 2 | **Cubrirse boca y nariz** con tela, ropa o mascarilla antipolvo | F1, F2 ("boca, nariz y ojos"), F4, F5, F3 (con la camisa) | Consistente | USAR |
| 3 | **No encender fuego, fósforos ni interruptores; no conectar aparatos** (posible fuga de gas, chispa, explosión) | F1 (punto 6, caso encerrado), F5 ("no enciendas un fósforo"), F4 (gas y chispas), F6 (cap. 13) | F2 dice **linternas, no velas** | USAR |
| 4 | **Señalar con un silbato** | F1, F2, F3, F4, F5 (además: el kit debe incluir silbato en F1, F2, F3) | Consistente | USAR; es **la** señal primaria |
| 5 | **Golpear metal o una pieza sólida / tubería / pared** | F1 (elementos metálicos; en vehículo, bocina o golpear metal), F3 ("bang on a pipe or wall"), F4, F5 | F2 da el **patrón concreto**: golpear fuerte **tres veces cada pocos minutos**; "el personal de rescate escucha esos sonidos" | USAR el patrón de F2 como el texto base. "Cada pocos minutos" **no tiene cifra** en la fuente: Puente no inventa un número en el copy (en el temporizador sí hay un parámetro, ver 5.4) |
| 6 | **Evitar gritar** (el polvo daña; gritar solo como último recurso) | F1 ("evita gritar"), F5 ("Shout only as a last resort"), F3 (silbato en vez de gritar) | Consistente. Un resumen de buscador atribuye a una hoja de Ready Army "gritar aumenta la inhalación de polvo"; **no la leí** | USAR. Ojo con `src/content/informacion.ts` (ver sección 10) |
| 7 | **Linterna o láser** para que los equipos vean | F1 (págs. 40-41) | Solo F1; F2 pide linterna en vez de velas | USAR como opción (no depender de la web: la linterna del teléfono es mejor que cualquier truco web) |
| 8 | **Texto antes que llamada** (las redes colapsan; el texto puede pasar mejor y gasta menos batería) | F1 (punto 8, y pág. 42: "preferiblemente mensajes de texto"), F3, F4 | F1 pág. 42 añade: **llama a las líneas de emergencia solo si es necesario, porque pueden colapsar**. Para el atrapado, sí es necesario. **Conflicto C1 con F6** (ver sección 9) | USAR con el matiz: "llama al 123 si hay riesgo para la vida; si no entra la llamada, prueba un mensaje" |
| 9 | **Presión directa sobre una hemorragia** con tela o ropa | F1 (punto 3) | F11 (primeros auxilios 2020): tourniquet manufacturado preferible solo para hemorragia **grave y potencialmente mortal** de extremidad; F9 (aplastamiento): **no** uso rutinario; solo hemorragia incontrolable. **Conflicto C4** | USAR **solo presión directa**. Torniquete: **no se enseña** en Puente (decisión médica) |
| 10 | **No abrir armarios ni estantes** (objetos pueden caer); **cuidado con vidrios, objetos y partes que puedan colapsar**; **no improvisar vías de evacuación peligrosas** | F1 (puntos 2, 3, 4, caso encerrado) | Solo F1 | USAR para E2 (encerrado) |
| 11 | **No moverse ni levantar polvo** | F5 ("Do not move about or kick up dust") | F1 no lo dice con esas palabras; F1 dice no improvisar salidas. Un resumen de buscador atribuye a CSUSM "muévete lo menos posible"; **no pude abrir esa página** | USAR con cautela: "muévete despacio; no levantes polvo". El "no te muevas" absoluto **no está en F1** y puede empeorar (ver riesgo R-9): REVISIÓN MÉDICA |
| 12 | **Prestar atención a ruidos de equipos de respuesta** y buscar que te oigan | F1 (punto 4) | Combina con 5 y 6: "haz silencio entre golpes para escuchar" es **derivado** de F2 ("escuchan esos sonidos") y F12 (los equipos necesitan silencio) | USAR como PROPUESTA derivada y marcarla así internamente |
| 13 | **Cerrar agua, gas y luz** "si puedes" | F1 (punto 5, caso encerrado) | Para una persona **atrapada** no aplica y puede ser peligroso | **NO mostrar al atrapado**; sí a quien está encerrado pero libre (E2) |
| 14 | **Usar el kit de emergencia "de manera racional"** | F1 (punto 7) | Solo F1 | USAR en E2 |
| 15 | **Ahorrar batería** | F22 (DOE): bajar brillo, **modo avión**, cerrar apps | F22 no habla de atrapados; **modo avión corta el SMS y las llamadas entrantes** (conflicto C10) | USAR solo "baja el brillo y cierra apps"; **NO recomendar modo avión** al atrapado. Los porcentajes de ahorro: NO VERIFICADO |
| 16 | **Hidratarse, comer, mantenerse despierto, abrigarse** | **No encontré fuente primaria para el atrapado** | — | **NO incluir** (NO VERIFICADO). No decir "bebe tus fluidos" ni nada similar |
| 17 | **"SOS en Morse" o patrones sonoros inventados** | **No encontré fuente oficial**; F2 solo da "3 golpes cada pocos minutos" | F10: para los equipos USAR, **tres señales cortas de bocina = evacuar** y **una larga de 3 s = parar en silencio**. Es código entre equipos con corneta, no con golpes del atrapado, pero un patrón de 3 pulsos del teléfono cerca de un equipo podría confundirse | NO usar Morse. Usar el patrón de F2. Preguntar a USAR COL / Bomberos si 3 pulsos electrónicos generan confusión (sección 12, P7) |

### 3.1 Por escenario (cuando hay fuente)

- **Encerrado, no atrapado (E2)** → F1 pág. 40, puntos 1-11: busca medios para indicar que estás ahí (silbato, linterna, láser); cuidado con vidrios y partes que colapsen; no abras armarios; no improvises salidas peligrosas; cierra agua, gas y luz si puedes; no enciendas fuego ni conectes aparatos; identifica **áreas seguras para réplicas** mientras recibes asistencia; comunica por mensaje de texto; ubica a quienes estaban contigo; toma el kit; ayuda a otros a mantener la calma.
- **Vehículo bajo escombros (E3)** → F1 pág. 41: cúbrete boca y nariz; calma y respira despacio; haz que te oigan con **la bocina**, el silbato o golpeando metal; linterna o láser; "en todo caso evita gritar".
- **Inundación en edificio (E4)** → F8: ve al nivel más alto; **no te metas en un ático cerrado** (puedes quedar atrapado por el agua que sube); al techo solo si es necesario y allí haz señales para pedir ayuda.
- **Vehículo en agua (E5)** → F8 (única fuente primaria leída): si el agua se mueve rápido, **quédate dentro**; si el agua sube dentro del vehículo, **sube al techo**; "no camines, nades ni manejes por agua de inundación"; 15 cm de agua en movimiento pueden tumbarte y 30 cm pueden arrastrar un vehículo (F8 en pulgadas: 6 in y 1 ft). **Conflicto C6:** artículos de prensa/autos y un resumen que atribuye a NWS dicen "desabrocha, baja la ventana y sal ya, no esperes a que se llene". **No leí ninguna fuente primaria que diga eso** (la página de NWS que intenté dio 404). No se publica consejo de vehículo en agua hasta revisión de experto (P4).
- **Deslizamiento (E6)** → F6 cap. 14: si no puedes evacuar, hazte bolita y protege la cabeza; F7: si estás en la trayectoria, sube cuesta arriba lo más rápido posible. Después: aléjate, pueden venir más deslizamientos e inundaciones. **Nada** sobre cómo pedir ayuda enterrado en lodo.
- **Avalancha (E7)** → F13: despeja nieve frente a la boca con una mano mientras la otra busca la superficie, **antes** de que la nieve se detenga; mantén la calma; la fuente cita que la mayoría de enterrados tiene **menos de 15 minutos** antes de asfixiarse y que por eso decide el rescate entre compañeros. **No se muestran cifras de supervivencia en la UI** (regla propia, sección 11). F13 no aconseja gritar enterrado ni da cifras de porcentajes.
- **Tsunami tras sismo costero** → F1 pág. 41: "si estás en la costa y el sismo fue fuerte, busca sitios altos". Esto es de **otro informe** (no es persona atrapada).

---

## 4. (b) Qué dicen las fuentes para quien está CERCA y puede ayudar

| # | Indicación | Fuente | Matices | Uso en Puente |
|---|---|---|---|---|
| 1 | **No intentes sacar a otras personas de los escombros: puedes poner en peligro tu seguridad y la suya** | F1 pág. 41 | Coincide con F6/F7 (comprobar "sin entrar" en el área del deslizamiento) | USAR, primera línea del modo B |
| 2 | **Si ves a alguien atrapado, repórtalo a los organismos de respuesta** | F1 pág. 41 | — | USAR |
| 3 | **Dirige a los rescatistas a su ubicación** | F6 cap. 14, F7 | Es sobre deslizamientos; aplicable en lo general por analogía | USAR (reformulado: "espera en la calle y guía al personal") |
| 4 | **No entres a edificios dañados; si oyes ruidos o movimientos, sal** | F3, F4 | — | USAR |
| 5 | **Silencio en la zona de trabajo** para que los equipos oigan, usen cámaras, sensores y perros; **respetar perímetros**; no entrar a la zona | F12 (Alcaldía de Cali con USAR COL y Bomberos Cali) | Es un llamado **a la ciudadanía durante la operación**, no una instrucción de "antes de que lleguen". INSARAG Manual B solo documenta la señal de **equipos** "parar en silencio" (F10), no una regla civil | USAR para "cuando lleguen los equipos". "Hacer silencio para escuchar si la persona golpea" antes de que lleguen = **PROPUESTA** derivada |
| 6 | **Hemorragia: presión directa con tela** | F1 (punto 3) | — | USAR |
| 7 | **No mover a una persona herida con sospecha de lesión espinal**; limitar el movimiento; llamar a emergencias; si está consciente, pedirle que se quede quieta | F11 (secc. "Spinal injury") | F11 no habla de escombros específicamente. La excepción "salvo peligro inmediato de fuego, gas o derrumbe" es lugar común de primeros auxilios pero **no la leí** en F11: PROPUESTA, REVISIÓN MÉDICA | USAR con revisión |
| 8 | **Aplastamiento: tratar a TODO atrapado como posible síndrome de aplastamiento** | F9 (nota para equipos USAR) | F9 es para personal sanitario de equipos. Dice que la **liberación brusca sin atención médica puede causar deterioro rápido o muerte**, **y** que la liberación no debe retrasarse innecesariamente porque la gravedad es proporcional a la duración. **Conflicto C5.** Dice también "no hay evidencia fuerte para un régimen de fluidos único" | **NO convertir en instrucción de ciudadano.** Sí: preguntar "¿tiene peso encima del cuerpo? ¿desde hace cuánto?" y **decírselo a los rescatistas** |
| 9 | **Dar de beber o comer** | F9: la **ingesta oral temprana si es posible** forma parte del manejo clínico por el equipo; **no hay fuente primaria para ciudadanos** que diga "no dar nada" ni "dar agua" | **Conflicto C3** con la creencia popular. Un "nunca des de beber" **no tiene respaldo** y un "dale agua" tampoco | Copy bloqueado: "Antes de darle algo de comer o beber, pregunta a los rescatistas o al 123" (PROPUESTA, REVISIÓN MÉDICA) |
| 10 | **Marcar el lugar** | F10 (marcado "V" y "L-n/D-n" con pintura naranja) es **del personal USAR**, con significado codificado (vivo / fallecido) | Si un civil pinta "V" o "L" puede **confundir a los equipos** y es mensaje de fallecimiento o vida | **No enseñar símbolos INSARAG a civiles.** Dejar un objeto visible (tela) y a una persona que guíe (PROPUESTA) |
| 11 | **Gas** | F4, F6 (cap. 13: no luz, no fósforos; "no use ... teléfono si hay peligro de fuga de gas; evacue") | **Conflicto C1** | USAR con "llama desde lejos del olor" (PROPUESTA, REVISIÓN) |

**Lo que NO encontré en fuente primaria y por tanto no se afirma:** un protocolo civil de "10 minutos de silencio" (aparece en prensa; en F10 solo existe la señal de equipo "parar en silencio"), cuánto tiempo sobrevive una persona (la prensa habla de "ventana de 72 horas"; F13 habla de 15 minutos en avalanchas; **ninguna cifra va a la UI**), y qué hacer con niños o personas embarazadas atrapadas.

---

## 5. (c) Qué puede y qué NO puede hacer una web/PWA en el teléfono de una persona atrapada

Estado de la evidencia: F14-F25 más lo ya establecido en 02 y 05. Donde la compatibilidad depende de versión de iOS, es evidencia de foros (F24), no de Apple.

### 5.1 Tabla de capacidades

| Capacidad | Qué dice la fuente | Veredicto para Puente |
|---|---|---|
| **Pantalla que no se apaga (Wake Lock)** | F14: requiere HTTPS; el sistema o el navegador pueden **rechazar o liberar** el bloqueo (batería baja, ahorro de energía, pestaña oculta); hay que re-solicitarlo en `visibilitychange`; Baseline desde marzo-2025 ("newly available", puede fallar en navegadores/dispositivos viejos). iOS en PWA: hubo un fallo (WebKit 254545); según fuentes secundarias se corrigió en iOS 18.4 (**VÍA EXTRACTO, confirmar en dispositivo**) | **Es un trueque con la batería** (pantalla encendida = lo que más gasta). **Desactivado por defecto en modo atrapado.** Se activa solo en la pantalla "dictar datos" (2-3 min) y en modo "marcapasos de golpes" **si el usuario lo elige** |
| **Sonido (silbato electrónico o pulso)** | F16: el audio solo arranca tras un **gesto del usuario**; la página no dice qué pasa con pantalla bloqueada. F24: en iOS, **web apps de pantalla de inicio suspenden audio en segundo plano o con pantalla bloqueada** y Web Audio puede quedar "interrupted" (foros, varias versiones; **sin fix confirmado**) | Solo funciona con **pantalla encendida y app en primer plano**. **Nada en F1-F5 dice que un pitido de teléfono sirva**; el silbato físico sí. Qué tan lejos o a través de escombros se oye el altavoz: **NO VERIFICADO**. Puente lo ofrece como **apoyo opcional**, nunca como sustituto del silbato o golpe |
| **Vibración** | F15: API de disponibilidad limitada; **exige activación del usuario**; no hace nada si no hay hardware; "En Silencio/No molestar" puede impedirla. Safari/iOS: la página de MDN no mostró la tabla; **NO VERIFICADO**, asumir que **iOS no la soporta** | No sirve para rescate. Opcional solo como recordatorio háptico en Android. No depender |
| **Linterna del teléfono** | F25: la linterna ("torch") es capacidad de la pista de video; **solo Chromium en Android**; F24 (WebKit 270779) reporta que Safari iOS no la expone bien. Pide **permiso de cámara** | **Evitar.** La linterna nativa (control del sistema) es mejor y no pide permisos. Si se ofrece en Android: detección de capacidad en tiempo de ejecución, nunca prometerla. Alternativa: "faro de pantalla" fija (ver 5.3) |
| **Destellos de pantalla (estrobo)** | F23: no más de **tres destellos por segundo** (WCAG 2.3.1, nivel A) | Si hay "faro de pantalla": **luz fija o pulso lento (< 1 Hz)**; nunca estrobo rápido |
| **Ubicación (Geolocation)** | F17: `accuracy` es el radio con **68 % de confianza**; sin `enableHighAccuracy` responde rápido con baja precisión (Wi-Fi/IP); con GPS puede tardar **un minuto o más**. F21: la precisión de un smartphone al aire libre es ~4,9 m y **empeora cerca de edificios, puentes y árboles** (multipath, bloqueo). **Bajo escombros o dentro de un edificio colapsado no hay cifra oficial: NO VERIFICADO** | Mostrar siempre el radio y la **hora de la lectura**; si `accuracy` > umbral, **no dibujar pin** (ya definido en 02 §3: ≤50 m / 50-500 m / >500 m). Pedir además **referencia textual** (barrio, calle, edificio, piso, qué hay cerca). No prometer GPS preciso |
| **Segundo plano** | 02 §3: la web no puede seguir la ubicación con pantalla bloqueada. F14 lo confirma de forma indirecta (el Wake Lock se libera al ocultar) | Un "rastreo" para rescatistas es **imposible** en una PWA. Decirlo en la UI: "Puente no puede seguirte con la pantalla apagada" |
| **Sin red** | 05 y 02 §6: un service worker permite abrir páginas guardadas; el manifest actual declara "Sin service worker: no se promete uso sin conexión"; añadirlo está en D4 del plan maestro. Safari iOS no tiene Background Sync | **Condición necesaria:** si la persona **no tenía `/sos` ya guardada**, sin datos **no puede cargar nada de Puente**. Por eso el producto necesita (1) "Prepara tu teléfono" antes del desastre y (2) una **tarjeta de supervivencia como imagen o captura de pantalla** que funciona sin PWA |
| **SMS con coordenadas** | F19: `sms:` con `body=` es una **pista**; la actividad "NO DEBERÍA enviar sin confirmación del usuario"; **la entrega no está garantizada en tiempo**; texto UTF-8 que el cliente convierte al juego de caracteres SMS y **debe avisar si descarta o convierte caracteres** (de ahí el límite de 160 caracteres sin tildes de 02 §5). Compatibilidad real de `?body=` en iOS/Android: probar en dispositivos (02 §5) | Viable y es **el** canal local. El usuario siempre pulsa "enviar". Necesita señal celular (no Wi-Fi). Número destino: **contacto de confianza** (no existe número de Puente). SMS al 123: **NO VERIFICADO que exista** (04 §2.3) |
| **Dictar un Plus Code** | F20: alfabeto de 20 símbolos (`2 3 4 5 6 7 8 9 C F G H J M P Q R V W X`), **sin vocales ni 0/1/I** para evitar errores y palabras; 10 dígitos ≈ **13,9 m**; 11 dígitos ≈ **2,8 × 3,5 m**; se calcula **sin conexión** (Apache-2.0); un código corto necesita una **ubicación de referencia** para reconstruirse | Mostrar el código **en bloques de 4 + `+` + 2-3**, con **deletreo en español** debajo. **NO VERIFICADO si los operadores del 123 saben usar Plus Codes** (04 y 02 dicen que el 123 de Bogotá declara no poder acceder a la ubicación del celular). Por eso el dictado necesita **tres capas**: dirección o referencia, barrio y municipio, y recién el Plus Code |
| **Estado de la batería** | F18: la Battery Status API **no es Baseline** (en la práctica solo Chromium) y es un riesgo de fingerprinting | **No depender.** Preguntar al usuario "¿batería baja?" (un solo botón) y adaptar |
| **Brillo de pantalla** | No existe API web estándar para fijar el brillo del sistema (**NO VERIFICADO**, conocimiento general) | Pedir al usuario que lo baje; el diseño oscuro minimiza el gasto en pantallas OLED (**el ahorro real: NO VERIFICADO; se mide en T-ATR-8**) |
| **Contactos del teléfono** | Contact Picker: **NO VERIFICADO** su soporte hoy | No depender. El contacto de confianza se guarda **antes**, por teclado, en "Prepara tu teléfono" (solo local) |
| **Bluetooth, malla Wi-Fi, SOS satelital propios** | Fuera del alcance web; el SOS satelital de Apple y el ELS de Android son del sistema (02 §1). Colombia no aparece entre los países del SOS satelital de Apple (02) | Copy: "Si tu teléfono tiene SOS de emergencia o por satélite, úsalo" (solo cuando el sistema lo soporte; no afirmarlo para Colombia) |

### 5.2 Modo "pantalla de bajo consumo" (spec, PROPUESTA)

- Fondo `#000`, texto blanco o ámbar con contraste ≥ 7:1, tipografía del sistema (sin cargar fuentes), ≥ 20 px, **sin animaciones**, **sin imágenes**, sin video, sin gradientes, `prefers-reduced-motion` respetado.
- **No** carga recursos de terceros, **no** muestra banner de cookies sobre la pantalla (la rutas `/sos/**` no deben bloquearse por un modal de consentimiento: invariante).
- Solo 3 acciones visibles: llamar, enviar mensaje, "hacer ruido ahora". El resto se pliega.
- La batería gasta en: pantalla, GPS de alta precisión, radio celular buscando señal (F22 nota que buscar señal débil gasta; es una afirmación de F22 resumida por buscador: **VÍA EXTRACTO**), audio, red. El diseño evita todo polling.
- Aviso al usuario: "Si no necesitas leer, baja el brillo al mínimo."

### 5.3 "Faro de pantalla" (opcional)

Un color sólido de alto brillo (blanco o ámbar) como señal visual. **Gasta batería** y su eficacia a través de escombros es **NO VERIFICADO**. Solo se ofrece como opción secundaria con texto "gasta batería; úsalo cuando oigas voces o máquinas cerca" (es decir, enlazado con el punto 12 de la tabla 3). Siempre luz fija o pulso lento por F23.

### 5.4 "Marcapasos de golpes" (idea central del modo atrapado, PROPUESTA)

El consejo oficial (F2) es físico: **3 golpes fuertes cada pocos minutos**. Lo más útil que puede hacer la app **sin reemplazar** el consejo es **marcar el ritmo y los silencios**:
- Cada *T* minutos (parámetro; **valor por defecto a decidir con USAR COL/Bomberos; la fuente solo dice "cada pocos minutos"**), muestra "Golpea 3 veces ahora" con un pitido corto y, en Android, una vibración.
- Entre golpes: pantalla en negro con texto "Silencio. Escucha."
- Así el atrapado ahorra voz y fuerza, no pierde la cuenta y deja **ventanas de silencio** para oír a los equipos (derivado de F12 y del punto 12).
- Si el usuario no concede el audio o iOS suspende, el recordatorio visual sigue y el consejo físico no depende de la app.

---

## 6. (d) Cómo se refleja en Puente (diseño; sin tocar código)

Principios (heredados de 02 y 20): **123 primero** en toda pantalla; **nada promete rescate, plazos ni "ayuda en camino"**; nivel 0 = **herramienta local** (no hay recepción en Puente); consentimiento y privacidad como en 02 §11.5; todo con un toque grande, sin escribir.

### 6.1 Dónde vive: dentro del SOS nivel 0

El S1 actual (`10-diseno-ux-ui.md` §5.1/9.2) tiene dos botones. **Se añade un tercero sin quitar nada**, manteniendo que el **primer elemento enfocable es "Llamar al 123"** (T5.2):

```
S1 /sos  "¿Estás en peligro ahora?"
  [ LLAMAR AL 123 ]                         <- primer foco (invariante)
  [ Avisar a Puente dónde estoy ]           <- solo con SOS_ATENCION (N1); en N0: "Compartir mi ubicación con alguien de confianza"
  [ Estoy atrapado/a o encerrado/a ]   NUEVO  -> /sos/atrapado
  [ Hay alguien atrapado cerca ]        NUEVO  -> /sos/cerca
```
Toque 1 = SOS flotante; toque 2 = elegir modo; **el consejo ya está en pantalla sin un tercer toque** (A1/B1).

### 6.2 Flujo "Estoy atrapado/a" (texto de pantallas)

```
A1  /sos/atrapado   (fondo oscuro, 1 columna, 320 px OK)
    Encabezado:  "Mantén la calma. Respira despacio."
    [ LLAMAR AL 123 ]  ← grande, rojo emergencia
        microtexto: "Si no entra la llamada, prueba un mensaje de texto."
    [ ENVIAR MI UBICACIÓN POR MENSAJE ]  -> A2
    [ AYUDAR A QUE ME ENCUENTREN ]       -> A3 (marcapasos de golpes)
    Bloque "Haz esto ahora" (5 líneas, ver copy C-A):
       cubre boca y nariz · no enciendas fuego ni interruptores ·
       evita gritar · golpea tres veces cada pocos minutos o usa un silbato ·
       si sangras, presiona la herida
    Selector "¿Dónde estás?" (chips):
       Entre escombros | Encerrado/a, sin atrapar | En un vehículo | Por el agua (inundación) | Lodo, tierra o nieve
       -> cambia el bloque a la tarjeta del escenario (tabla 3.1) o al aviso "sin guía oficial verificada"
    Pie fijo: "Puente no es el servicio de emergencias y no puede garantizar que alguien llegue."
    Toggle: "Ahorrar batería"  -> A3b (pantalla negra)

A2  /sos/atrapado/ubicacion
    Paso 1: permiso de ubicación EN CONTEXTO (al tocar el botón, no al cargar).
    Estado: "Buscando tu ubicación… (puede tardar; bajo techo o escombros puede no encontrarse)"
    Resultado:
       ≤ 50 m   -> "Ubicación precisa  ±N m"  + Plus Code + hora de la lectura
       50-500 m -> "Ubicación aproximada ±N m" + pide referencia
       > 500 m o sin dato -> "No pudimos ubicarte bien". Formulario por CHIPS: país -> departamento -> municipio -> "¿qué hay cerca?" (sin teclear si no quieres)
    Campos extra (todos opcionales, botones):  personas contigo (1,2,3,4,5+) · ¿alguien herido? (sí/no/no sé) · peligros (gas/agua subiendo/humo/estructura inestable)
    [ ABRIR MENSAJE ]  (sms: o compartir)   texto prellenado (ver 6.5)
    Aviso fijo: "Se abrirá tu app de mensajes. Pulsa enviar. Puente no envía nada por ti."
    Fallo: si no hay SMS (tablet/sin SIM) -> "Copiar texto" + "Compartir"
    Si el mensaje queda "Sin enviar": estado visible "Sin enviar" (nunca "Enviado" sin confirmación del sistema; Puente en N0 no puede saberlo, así que NO muestra "Enviado" jamás)

A3  /sos/atrapado/senal   (marcapasos de golpes; pantalla negra)
    "Golpea 3 veces fuerte, o usa tu silbato.  Luego silencio y escucha."
    [ Empezar ]  (gesto de usuario: necesario para audio)  [ Detener ] gigante
    Cada T minutos: pitido corto + texto "AHORA: 3 golpes" + (Android) vibración
    Entre: "Silencio. Escucha."  contador regresivo grande y simple
    Toggle opcional: "Mantener pantalla encendida" (Wake Lock) con advertencia "gasta batería"
    Aviso fijo: "No dejes de usar el silbato o los golpes: el teléfono puede apagarse o fallar."

A4  /sos/atrapado/dictar   (cuando un operador o rescatista te habla)
    Wake Lock ON solo aquí (liberar a los 3 min o al salir).
    Texto muy grande, línea por línea:
       "Estoy en: <referencia que escribiste o escogiste>"
       "Mi código: 8FVC 2V+MQ   (letra por letra: ocho, efe, ve, ce ...)"   [deletreo en español]
       "Precisión de mi ubicación: ± N m   Lectura hace M minutos"
       "Somos N personas.  Hay heridos: sí/no/no sé.   Peligros: ..."
       "Mi teléfono: <si lo diste>"
    Botón [ Llamar al 123 ] siempre visible.
```

### 6.3 Flujo "Hay alguien atrapado cerca de mí"

```
B0  /sos/cerca   "Primero, tu seguridad"
    Pregunta de un toque:  ¿Hay ahora olor a gas, agua subiendo, cables caídos, paredes o techos que se mueven, o réplicas?
       Sí  -> "Aléjate del lugar. Llama al 123 desde un sitio seguro." [LLAMAR AL 123]   (no sigue)
       No  -> B1
    Texto fijo: "No entres a edificios dañados."

B1  "Llama y avisa ahora"   [ LLAMAR AL 123 ]  ·  [ Bomberos 119 ]
    Debajo, "Datos que te pueden pedir" (lista que el usuario llena con chips; ver 6.4)

B2  "Mientras llega el personal"
    No intentes sacar a la persona ni muevas escombros: puedes ponerte en peligro tú y a ella.   [F1]
    Pide silencio a quienes estén cerca y escucha si hay golpes o voces.   [PROPUESTA, F12, F2]
    Si responde: háblale bajito y dile que estás avisando; no le hagas preguntas largas.   [PROPUESTA]
    Si sangra: presión directa con tela.   [F1]
    No la muevas, salvo peligro inmediato.   [F11 + PROPUESTA; revisión médica]
    Antes de darle comida o bebida, pregunta a los rescatistas o al 123.   [PROPUESTA; revisión médica]
    Deja una señal visible (tela) en la calle y manda a alguien a guiar al personal hasta el sitio.   [F7/F6 + PROPUESTA]
    No uses fuego ni interruptores si hueles gas.   [F4, F6]

B3  "Avisa a alguien de confianza"   -> mismo mecanismo que A2 (sms:/compartir) con otro texto

B4  "Cuando lleguen los equipos"
    Quédate fuera del perímetro, haz silencio y entrega los datos.   [F12]
    Si dijiste que tiene peso encima o lleva tiempo atrapada, díselo a los rescatistas.   [F9, revisión médica]
```

### 6.4 Datos mínimos (qué se pide, por qué, qué pasa con ellos)

Principio: **mínimo útil, todo opcional salvo ubicación aproximada**, **cero escritura obligatoria**, y **en N0 todo permanece en el teléfono** (no hay servidor receptor).

| Campo | Por qué | Cómo se pide | Obligatorio | Privacidad |
|---|---|---|---|---|
| Ubicación (Plus Code + radio + hora) | Es lo que más necesita un equipo | Un botón. Plan B: selects de municipio | Sí (o referencia) | Cliente. Solo va en el SMS o la hoja de compartir que el usuario envía |
| Referencia textual (barrio, calle, edificio, piso, qué hay cerca) | El GPS puede fallar bajo techo (F21) | Chips + una línea opcional | No | Idem |
| Número de personas atrapadas | Prioriza recursos | Chips 1/2/3/4/5+/no sé | No | Idem |
| ¿Responde o hace ruido? | Orienta la búsqueda | Chips: responde / golpea / no responde / no sé | No (solo modo B) | Idem |
| Tipo de atrapamiento | Cambia el equipo | Chips (escombros, vehículo, agua, lodo/nieve, encerrado) | No | Idem |
| Peligros (gas, agua subiendo, fuego o humo, estructura inestable, cables) | Seguridad del equipo | Chips multiselección | No | Idem |
| ¿Sangra? / ¿peso encima del cuerpo? / ¿desde hace cuánto? | F9: la duración de la compresión y el peso importan para el equipo médico | Chips; "no sé" siempre disponible | No | Dato de salud: tratar como sensible (06; abogado). Revisión médica sobre si un ciudadano debe responderlo |
| Niño, adulto mayor, embarazada o con discapacidad | Prioridad | Chips | No | Dato sensible y de menores (06; abogado) |
| Teléfono de contacto | Que puedan hablar contigo | Opcional | No | Se incluye solo si el usuario lo agrega |

### 6.5 Mensaje de texto (PROPUESTA, ≤160 caracteres, solo GSM-7, sin tildes)

```
ATRAPADO/A. 8FVC2V+MQ (+-25m) Cali, Valle. 2 pers, 1 herido. Gas? no se. Tel 3XXXXXXXXX
ALGUIEN ATRAPADO. 8FVC2V+MQ (+-30m) Cali. Llame al 123. Soy 3XXXXXXXXX
```
- La **hora de la lectura** va en el mensaje si hay espacio (`10:42`) para que un lector sepa cuán vieja es la ubicación.
- Si el usuario no concedió ubicación: el mensaje lleva la **referencia textual** y dice "SIN GPS".
- Pruebas: un test de **GSM-7** y **≤160** sobre todas las plantillas (invariante); round-trip del Plus Code contra los vectores oficiales de F20.
- Los dos destinos **son contactos de confianza**. Un número de Puente **no existe**.

### 6.6 Compartir con un contacto de confianza y con el número local

- **Preparar antes:** en "Prepara tu teléfono" (pantalla nueva en `/recursos`): 1) guardar 1-2 contactos de confianza **en el dispositivo** (no en servidor), 2) pedir el permiso de ubicación ahora, 3) instalar la PWA / guardar la página, 4) **guardar una captura de la tarjeta de supervivencia**, 5) tener un silbato (F1, F2, F3 lo piden en el kit), 6) probar el silbato del teléfono si existe.
- **Durante:** el contacto recibe el SMS (6.5) o un mensaje por la hoja de compartir del sistema (WhatsApp si el usuario lo usa).
- **Con el número local:** `tel:` al **123** (Colombia; fuente: CRC en 04) y 119 Bomberos; fuera de Colombia, el número sale del módulo de 04; si no hay certeza se muestra el bloque "no confirmado" de 04 (112/911 "suele funcionar").
- Nunca se dice "ya avisamos a rescate".

### 6.7 Última posición conocida (idea con riesgo, PROPUESTA)

Si el usuario lo activa en "Prepara tu teléfono", la PWA guarda **localmente** la última posición fiable con **hora y precisión**. Útil si luego hay sismo y el GPS falla bajo techo. **Riesgos:** ubicación vieja presentada como actual (el usuario se mudó de piso o de edificio), privacidad si el teléfono se comparte. **Mitigación:** siempre mostrar "hace N min", caducidad corta (ej. 24 h, **valor a decidir**), borrar con un toque, nunca enviarla sin gesto del usuario. **REVISIÓN: abogado** (dato de ubicación como sensible por prudencia, 02/06).

### 6.8 Modelo de contenido (para que el consejo no sea texto suelto)

Cada consejo es un registro **versionado** (no un string en un componente):

```
Consejo {
  id, escenario[E1..E8], rol: "atrapado" | "cerca",
  texto_es_CO, texto_en (cuando exista),
  fuente_ids[], fuente_url[], fecha_consulta, fecha_revision,
  estado: "publicado" | "bloqueado_revision_medica" | "bloqueado_revision_juridica" | "propuesta",
  revisor, nota_conflicto
}
```
Un consejo con `estado != publicado` **no se renderiza** (el test falla si se renderiza). Aquí está la verdadera protección: lo no verificado no sale.

### 6.9 Extensión al esquema (PROPUESTA, no se edita)

- `TipoIncidente` tiene SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO. **No** hace falta ampliar para el modo atrapado: el atrapamiento es una **condición de la persona**, no un tipo de evento. Ampliar tipos de catástrofe (volcán, tsunami, avenida torrencial, tormenta, ola de calor) es materia de otros informes.
- Cuando exista N1 (`SOS_ATENCION`), el payload del SOS puede llevar: `condicion` (ESCOMBROS | ENCERRADO | VEHICULO | AGUA | LODO_NIEVE), `personas` (rango), `peligros[]`, `ubicacion { plusCode, radioM, leidaEn }`. `CategoriaNecesidad.RESCATE_BUSQUEDA` ya existe y se reutiliza. Los datos de salud van en campos separados cifrados (06/11). **Sin cambios en N0.**

---

## 7. (e) Riesgos de daño (STRIDE de seguridad + daño por consejo)

Severidad: **A** puede costar una vida o un segundo colapso; **M** puede empeorar la situación o exponer datos; **B** molestia o confianza.

| # | Riesgo | Escenario concreto | Sev. | Mitigación (invariante o decisión) |
|---|---|---|---|---|
| R-1 | **Expectativa de rescate** | El usuario toca "enviar mi ubicación" y cree que ya vienen; deja de golpear o gritar o de llamar | A | Copy fijo: "Puente no avisa a nadie por ti en este momento; tú envías el mensaje". Prohibidas las cadenas "en camino", "recibido", "enviado", "te van a rescatar", "aguanta", "estarás bien" (test). En N0 **no hay "enviado"** |
| R-2 | **Consejo que empeora** | "No te muevas" absoluto; "enciende la luz del teléfono cerca de gas"; "grita"; "bebe agua"; torniquete | A | Solo consejos con fuente en tabla 3. Los de revisión médica **bloqueados**. Cero consejos de prensa. Nunca decir "no te muevas" sin matiz |
| R-3 | **Ciudadano que intenta rescatar** | Lee "Hay alguien atrapado" y se mete a mover escombros | A | Primera línea de B2: "No intentes sacarla" (F1). Antes, B0: seguridad propia. Sin "cómo remover". El texto de `informacion.ts` línea 98 ("habla… marca el sitio") se revisa (sección 10) |
| R-4 | **Liberación brusca de aplastamiento** | Un voluntario retira una viga a una persona con peso encima por horas | A | No instruir a ciudadanos a liberar. Preguntar "¿peso encima? ¿desde hace?" y **decirlo a los rescatistas** (F9). Conflicto C5: **decisión médica**. |
| R-5 | **Gas + teléfono** | Atrapado con olor a gas, escribe un SMS o usa pantalla | A | Dos fuentes dicen cosas contrarias (C1). Hasta resolver: si el usuario marca "olor a gas", la pantalla recomienda "evita llamas e interruptores" y **no impide** el SMS (la persona atrapada decide), y para quien está cerca: "llama desde lejos del olor". **Revisión experta** |
| R-6 | **Falsa alarma** | Una broma o un toque accidental activa "atrapado" y el contacto recibe un SMS alarmante, o un 123 colapsado | M | No hay envío automático: **el usuario siempre pulsa enviar** (F19). El botón "llamar" es un `tel:` que el sistema confirma. Disparo **solo táctil**, nunca por sacudida o botón físico (02 §2, lección de Panic Button). Sin CAPTCHA en `/sos` |
| R-7 | **Batería** | Wake Lock + audio + GPS alto + faro de pantalla → el teléfono muere antes | A | Wake Lock apagado por defecto; GPS: una lectura de alta precisión con `timeout` y luego se detiene (02 §3); sin `watchPosition` continuo; sin red periódica; sin video; pantalla negra; **medir** (T-ATR-8). No modo avión |
| R-8 | **Ubicación falsa precisa** | GPS bajo techo da ±300 m y se muestra un pin exacto | A | Regla de 02 §3: sin pin si > 500 m; círculo con radio; hora de lectura; referencia textual obligatoria cuando precisión baja |
| R-9 | **"No te muevas" vs. moverse para sobrevivir** | Hay un riesgo de fuego o inundación y la app dice quedarse quieto | A | El texto de A1 dice "muévete despacio y sin levantar polvo", NO "no te muevas". Revisión médica del punto 11 de la tabla 3 |
| R-10 | **Privacidad de ubicación y salud** | El SMS con ubicación y estado de salud se queda en el teléfono; el contacto lo reenvía; un menor sale identificado | M | Todo local en N0; plantilla mínima; sin nombres; sin datos de salud en el SMS por defecto (solo "herido sí/no"); borrar en un toque. Menores y salud: **abogado** (Ley 1581, 06) |
| R-11 | **iOS sin sonido ni Wake Lock fiable** | Pantalla bloqueada: el "pitido" calla | M | No prometer sonido con pantalla apagada. Mostrar estado "audio activo/inactivo". El silbato físico es primario |
| R-12 | **Sin red el usuario ni abre Puente** | Persona sin PWA instalada y sin datos | A | "Prepara tu teléfono" + tarjeta imagen/captura. Una **página estática de una pantalla** `/sos/tarjeta` sin JS pesado, precacheada (D4). Decirlo con honestidad en `/sos` |
| R-13 | **Confusión con señales de equipos USAR** | 3 pulsos electrónicos cerca de un equipo | B | Usar solo el patrón de F2 (golpes), preguntar a USAR COL (P7); F10 define señales de corneta de equipos |
| R-14 | **Símbolos INSARAG usados por civiles** | Un civil pinta "L-2" o "V" y los equipos se confunden o se descuida el sitio | M | No enseñarlos. Marcar con tela y persona guía |
| R-15 | **Accesibilidad** | Persona sorda no oye a los equipos; persona ciega en pantalla negra; niño solo | M | Todo con texto y botones grandes, TalkBack/VoiceOver, avisos visuales además de sonoros. Modo "pantalla negra" sigue siendo accesible a lectores de pantalla. Niños: copy simple (6.º grado) |
| R-16 | **Abuso (suplantación, trolling) con N1 abierto** | Alguien envía falsos "atrapado" para saturar | M | Ya cubierto en 02 §8: aceptar siempre, puntuar riesgo, humano verifica. Este informe no lo duplica |
| R-17 | **Alucinación de la memoria de producto** | Alguien añade consejo de un blog | M | El modelo de contenido (6.8) + test: consejo sin `fuente_url` oficial no compila |
| R-18 | **Cifras de supervivencia** | "Tienes 72 horas" genera pánico o abandono | A | **Prohibido mostrar cifras de tiempo de supervivencia** (test de cadenas) |

STRIDE rápido sobre la superficie nueva (todo cliente en N0): **S** (alguien se hace pasar por un contacto) no aplica sin servidor; **T** (alterar el Plus Code mostrado) → test contra vectores OLC; **R** (repudio) no aplica; **I** (ubicación en logs o analytics) → ninguna ruta `/sos/**` envía eventos con ubicación; **D** (saturar 123 con llamadas innecesarias) → el copy solo pide llamar si hay riesgo para la vida; **E** (no hay privilegios). Con N1 abierto, STRIDE completo en 02/11.

---

## 8. Copy es-CO propuesto, con fuente de cada consejo

Estados: **LISTO** (fuente primaria directa); **PROPUESTA** (derivado o decisión de diseño); **BLOQUEADO-MED** (no publicar sin revisión médica); **BLOQUEADO-JUR** (no publicar sin abogado); **BLOQUEADO-EXP** (revisión de experto en rescate acuático).
Registro: "tú", frases cortas, sin jerga, sin emojis, sin tiempos ni promesas.

### 8.1 Modo "Estoy atrapado/a" (A1)

| ID | Texto | Fuente | Estado |
|---|---|---|---|
| C-A1 | Mantén la calma. Respira despacio y profundo. | F1 (pts 1, 6) | LISTO |
| C-A2 | Cúbrete la boca y la nariz con tela o ropa para no respirar polvo. | F1, F2, F4, F5 | LISTO |
| C-A3 | No enciendas fósforos, encendedores ni interruptores: puede haber gas. | F1, F4, F5, F6 | LISTO |
| C-A4 | Evita gritar: el polvo te hace daño. Usa un silbato o golpea metal o una pieza sólida. | F1, F2, F3, F5 | LISTO |
| C-A5 | Golpea fuerte tres veces cada pocos minutos. Quienes buscan escuchan esos sonidos. | F2 | LISTO |
| C-A6 | Entre golpe y golpe, haz silencio y escucha por si oyes voces o máquinas. | F1 (pt 4) + F2 + F12 | PROPUESTA |
| C-A7 | Si tienes linterna, úsala (mejor que una vela). | F1, F2 | LISTO |
| C-A8 | Si sangras, presiona la herida con un pedazo de tela o ropa. | F1 (pt 3) | LISTO |
| C-A9 | Muévete despacio y sin levantar polvo. Si estás encerrado, no abras armarios y no inventes salidas peligrosas. | F5, F1 (pts 3, 4) | BLOQUEADO-MED (el "no te muevas" absoluto está excluido) |
| C-A10 | Si tienes señal, un mensaje de texto suele pasar mejor que una llamada. Si hay riesgo para tu vida, llama también al 123. | F1 (pt 8, pág. 42), F3, F4 | LISTO |
| C-A11 | Si estás en un carro bajo escombros: usa la bocina, el silbato o golpea metal; evita gritar. | F1 pág. 41 | LISTO |
| C-A12 | Si el agua sube en un edificio, sube al piso más alto. No te metas en un ático cerrado. Al techo solo si es necesario y allí haz señales. | F8 | LISTO (fuente de EE. UU.; decir "Fuente: Ready.gov (FEMA)") |
| C-A13 | Si tu carro está en agua que se mueve rápido, quédate dentro; si el agua sube dentro, sube al techo. | F8 | BLOQUEADO-EXP (conflicto C6) |
| C-A14 | En lodo, tierra o nieve no encontramos una guía oficial específica para pedir ayuda. Llama al 123 y envía tu ubicación. | — (decisión de honestidad) | PROPUESTA |
| C-A15 | Puente no es el servicio de emergencias y no puede garantizar que alguien llegue. | `20-plan-maestro.md` | LISTO |
| C-A16 | Se abrirá tu app de mensajes. Pulsa enviar. Puente no envía nada por ti. | F19 | LISTO |
| C-A17 | Baja el brillo y cierra las apps que no uses para cuidar la batería. No actives el modo avión: no podrás enviar ni recibir mensajes. | F22 + decisión de diseño | PROPUESTA |

### 8.2 Modo "Hay alguien atrapado cerca" (B0-B4)

| ID | Texto | Fuente | Estado |
|---|---|---|---|
| C-B0 | Primero, tu seguridad. Si hay olor a gas, cables caídos, agua subiendo o la estructura se mueve, aléjate. | F4, F3, F6, F1 | LISTO |
| C-B1 | No intentes sacar a la persona de los escombros: puedes ponerte en peligro tú y a ella. | F1 pág. 41 | LISTO |
| C-B2 | Avisa de inmediato al 123 o a Bomberos (119). Da la dirección y lo que veas. | F1 (reportar), 04 (números) | LISTO |
| C-B3 | Espera en la calle y guía al personal hasta el sitio. | F6, F7 | LISTO (reformulado) |
| C-B4 | Pide silencio a quienes estén cerca. Escucha si la persona golpea o habla. | F12, F2 | PROPUESTA |
| C-B5 | Si responde, háblale bajito y dile que ya estás avisando. | — | PROPUESTA |
| C-B6 | Si sangra, presiona la herida con tela. | F1 | LISTO |
| C-B7 | No la muevas, salvo que haya un peligro inmediato (fuego, gas, derrumbe). | F11 (+ excepción propuesta) | BLOQUEADO-MED |
| C-B8 | Antes de darle comida o bebida, pregunta a los rescatistas o al 123. | — | BLOQUEADO-MED |
| C-B9 | Si tiene algo pesado encima o lleva mucho tiempo atrapada, díselo a los rescatistas apenas lleguen. | F9 | BLOQUEADO-MED |
| C-B10 | Deja una tela o cinta visible en la calle para guiar al personal. | F7 + propuesta | PROPUESTA |
| C-B11 | Si hueles gas, no uses llamas ni interruptores; llama desde lejos del olor. | F4, F6 | BLOQUEADO-EXP (conflicto C1) |
| C-B12 | Cuando lleguen los equipos, quédate fuera de la zona, haz silencio y sigue sus indicaciones. | F12 | LISTO |
| C-B13 | No entres a edificios dañados. | F3, F4 | LISTO |

### 8.3 Textos que NO deben aparecer nunca (lista negra para test)

"ayuda en camino", "ya vienen", "te van a rescatar", "estás a salvo", "aguanta", "estarás bien", "en X horas", "tienes N horas", "no te muevas" (sin matiz), "bebe", "toma agua", "torniquete", "usa el modo avión", "pinta una V", "L-", "D-" (símbolos INSARAG), cualquier cifra de supervivencia.

---

## 9. Contradicciones entre fuentes (declaradas, no resueltas)

| ID | Contradicción | Qué dice cada una | Decisión provisional |
|---|---|---|---|
| C1 | **Teléfono con riesgo de gas** | F3/F4/F1: manda un texto, bangea una tubería; F6 (cap. 13): "no use interruptor, aparato ni **teléfono** si hay peligro de fuga de gas; evacúe". F4 y F1 también prohíben fuego e interruptores por chispa | A1: no prohibir el mensaje al atrapado (no puede evacuar) pero avisar del gas; B2: "llama desde lejos". Revisión experta (P3) |
| C2 | **¿Llamar al 123 o no?** | F1 pág. 42: llama a líneas de emergencia **solo si es necesario**, porque pueden colapsar | Puente dice "llama si hay riesgo para la vida" (atrapado = necesario) y **no** invita a llamar por trámites. Coherente con 02/04 |
| C3 | **Comer y beber del atrapado** | F9: la ingesta oral temprana forma parte del manejo clínico del equipo; para ciudadanos no hay fuente | Copy bloqueado (C-B8); decidir con médico |
| C4 | **Torniquete** | F11: preferible fabricado, para hemorragia grave de extremidad; F9: no uso rutinario en aplastamiento, solo hemorragia incontrolable | No se enseña. Solo presión directa |
| C5 | **Liberar o no la compresión** | F9: la liberación sin atención médica puede ser mortal **y** no debe retrasarse sin necesidad | No instruir a civiles. Solo informar a rescatistas |
| C6 | **Carro en agua** | F8: quedarse en corriente rápida, techo si sube; prensa/autos: salir ya, ventanas | Bloqueado hasta experto acuático |
| C7 | **Habla con la persona vs. silencio** | `informacion.ts` (repo) dice "habla con la persona"; F12 pide silencio en zona de rescate | "Háblale bajito" solo antes de que lleguen los equipos, "silencio" cuando lleguen |
| C8 | **Ahorro de batería vs. mantenerse comunicable** | F22: modo avión; el SMS necesita radio | No modo avión (decisión propia) |
| C9 | **Pantalla encendida vs. ahorro** | F14 (Wake Lock) frente a la meta de ahorrar | Wake Lock apagado por defecto |
| C10 | **Cifras de supervivencia** | Prensa: ventana de 72 h; F13: 15 min en avalancha | Ninguna cifra en UI |

---

## 10. Hallazgos sobre el contenido actual del repo (solo lectura; NO se modificó)

Archivo `src/content/informacion.ts` (leído hoy):
- Línea ~98 (FAQ "Hay personas atrapadas bajo escombros…"): recomienda "Habla con la persona para tranquilizarla, pídele que haga ruido (golpear una tubería), marca el sitio y no enciendas fuego". **Lo bueno:** coincide con F1, F3, F5 en golpear, no fuego y llamar. **Faltan** (con fuente): cubrirse boca y nariz, silbato, "tres veces cada pocos minutos" (F2), preferir texto, presión directa. **Riesgos:** "marca el sitio" sin definir puede llevar a usar pintura o símbolos (R-14); "habla con la persona" puede contradecir el silencio de F12; no hay fuente ni fecha por consejo.
- Línea ~112 ("Rescate y personas atrapadas"): "No muevas escombros pesados", "pídele que golpee en vez de gritar": **bien**, coincide con F1/F5. Misma falta de fuente.
- Todo el contenido habla solo de **sismo** (`informacion.ts` y `/recursos`). Para otros eventos no hay hoja.
- Los números mostrados (123, 119, …) se tratan en 04; no se repite.

**Propuesta (no ejecutada):** al implementar, **añadir** (no reemplazar, REGLA #6.0) las nuevas hojas y migrar los consejos existentes al modelo 6.8 con fuente; los textos actuales quedan intactos hasta que Cristian apruebe (decisión P1).

---

## 11. Reglas de diseño del modo atrapado (invariantes que deben ser build roja)

1. **Primer elemento enfocable de `/sos`, `/sos/atrapado` y `/sos/cerca` = "Llamar al <número>"** (T5.2).
2. Cadenas prohibidas (8.3) no aparecen en ninguna ruta `/sos/**` ni en `content/**` de escenario atrapado (test).
3. Todo consejo renderizado tiene `fuente_url` de la lista blanca (UNGRD, SGC, IDEAM, Cruz Roja Colombiana, IFRC, INSARAG, FEMA/Ready.gov, CDC, WHO/OMS, Ready/AAC avalanche.org) y `fecha_consulta`; los `bloqueado_*` **no** se renderizan.
4. Ninguna ruta `/sos/**` hace `fetch` a servidores en N0 (ya exigido para el simulacro, T5.4) ni carga recursos de terceros.
5. Ninguna pantalla `/sos/**` muestra cifras de tiempo de supervivencia ni de respuesta.
6. Plantillas de SMS: **≤160 caracteres y solo GSM-7** (test sobre cada plantilla con datos de peor caso).
7. Plus Code: ida y vuelta contra los **vectores de prueba oficiales de OLC** (F20); el deletreo en español cubre los 20 símbolos.
8. Wake Lock: solicitado solo tras un gesto; liberado al salir o a los 3 min en A4; re-solicitado en `visibilitychange` solo si el usuario lo eligió; no hay llamadas en carga de página.
9. Audio: nunca autoinicia (F16); estado visible "sonido activo/inactivo"; **frecuencia máxima de pulsos** (≤ 3 por tanda, tandas ≥ 60 s) como parámetro con test.
10. Estrobo: ninguna animación con más de 3 destellos por segundo (F23); `prefers-reduced-motion` honrado.
11. `/sos/**` no muestra banner de cookies ni modal que oculte el botón de llamar; sin analytics con ubicación ni payloads de salud.
12. Sin enlaces de patrocinio o donación (ya en plan maestro) ni en las pantallas de atrapado.
13. A 320 px: los cuatro botones principales visibles sin scroll; objetivos táctiles ≥ 44 px (pantalla A1 con 80 px el botón de llamar).
14. `axe` sin violaciones; `prefers-contrast` y modo oscuro nativo en la ruta.
15. Estado "Enviado" **no existe** en N0; solo "Abre tu mensaje" o "Sin enviar".

---

## 12. Casos que HAY que dejar al abogado o al médico

### 12.1 Para revisión MÉDICA (bloqueados hasta firmar)

| ID | Caso | Por qué |
|---|---|---|
| M1 | "Muévete despacio" frente a "no te muevas" (A9) | F5 dice no levantar polvo; F1 no lo dice; riesgo de lesión espinal; R-9 |
| M2 | Mover a un herido salvo peligro inmediato (B7) | F11 limita el movimiento; la excepción no está en la fuente |
| M3 | Dar o no dar comida y bebida (B8) | F9 favorece líquidos orales por el equipo; no hay regla ciudadana (C3) |
| M4 | Liberar la compresión (B9, R-4) | F9: liberación sin atención = riesgo; no demorar = riesgo (C5) |
| M5 | Torniquete: ¿se enseña o no? | F11 vs F9 (C4) |
| M6 | ¿Puede un ciudadano responder "peso encima, desde hace cuánto"? ¿Es útil o aumenta la ansiedad? | F9 |
| M7 | Niños, embarazadas, adultos mayores, personas con anticoagulantes o dependientes de oxígeno | Sin fuente |
| M8 | Hipotermia y calor extremo bajo escombros | Sin fuente |
| M9 | Hidratación del atrapado y de quien está encerrado | Sin fuente primaria para ciudadanos |
| M10 | Respiración lenta y ansiedad (A1): ¿es un consejo médico? | F1 lo dice, pero conviene confirmar redacción |

### 12.2 Para revisión JURÍDICA (abogado colombiano; este informe no es asesoría)

| ID | Caso | Por qué |
|---|---|---|
| J1 | Consentimiento y base legal para tratar ubicación (y salud) de una persona atrapada, incluidos **terceros** (la persona de la que alguien informa) | Ley 1581, art. 6 b) (interés vital solo si el titular está incapacitado; 02 §0 y 06) |
| J2 | Datos de **menores** en el modo "cerca" | Art. 7 Ley 1581; 06 |
| J3 | Guardar "última posición conocida" en el dispositivo (6.7) | Ubicación como dato sensible por prudencia; caducidad |
| J4 | **Responsabilidad por el consejo**: descargo "no reemplaza la línea de emergencias", uso de las guías UNGRD, Cruz Roja, IFRC, Ready.gov (paráfrasis con atribución; no sello oficial) | Evitar que parezca respaldo institucional |
| J5 | **Uso de nombres y logos** de UNGRD, SGC, Cruz Roja, USAR COL | No se debe usar su marca |
| J6 | Responsabilidad si un usuario del modo B resulta herido por intentar rescatar | Texto de advertencia |
| J7 | Falsa alarma intencional: consecuencias y términos de uso | NO VERIFICADO el régimen aplicable |
| J8 | Mensajes a un **contacto de confianza**: el contacto es un tercero cuyo número se guarda localmente | Ley 1581 y si aplica |

---

## 13. Plan de trabajo sugerido (tareas T-ATR; se acoplan al plan maestro, sin modificarlo)

| Tarea | Qué | Dep. | Skills | Riesgo |
|---|---|---|---|---|
| T-ATR-1 | Modelo de contenido `Consejo` con fuente, fecha y estado + test que impide renderizar bloqueados | T1.4 | `arquitecto-senior`, `frontend-senior`, `senior-qa-engineer` | B |
| T-ATR-2 | Migrar los consejos actuales de `informacion.ts` al modelo (añadir fuente; no borrar) | T-ATR-1, P1 | `technical-writer` | M |
| T-ATR-3 | `/sos` S1 con 2 botones nuevos; invariante del primer foco | T5.2 | `ux-senior`, `frontend-senior` | M |
| T-ATR-4 | `/sos/atrapado` A1-A2 con chips, Plus Code y SMS | T-ATR-3, T5.2 | `frontend-senior` | M |
| T-ATR-5 | Marcapasos de golpes (A3), pantalla negra, Wake Lock opcional | T-ATR-4 | `frontend-senior`, `performance-engineer` | M |
| T-ATR-6 | `/sos/cerca` B0-B4 | T-ATR-3 | `ux-senior`, `frontend-senior` | M |
| T-ATR-7 | "Prepara tu teléfono" + tarjeta de supervivencia imagen/estática | T6.2, D4 | `frontend-senior`, `ux-senior` | M |
| T-ATR-8 | **Medición de batería** y pruebas en dispositivos (3 Android, 2 iPhone): modos A1, A3, A4 con/sin Wake Lock; volumen del pitido; pruebas de `sms:` y `tel:`; torch | T-ATR-5 | `senior-qa-engineer`, `performance-engineer` | A (descubre límites) |
| T-ATR-9 | Pruebas de invariantes (sección 11) | todas | `senior-qa-engineer` | B |
| T-ATR-10 | Prueba de comprensión con 5 personas **bajo estrés simulado** (ejercicio) | T-ATR-4 | `ux-senior` | B |
| T-ATR-11 | Revisión médica y jurídica (sección 12) y firma de consejos bloqueados | P2, P3 | — (humanos) | A |
| T-ATR-12 | Sesión con USAR COL/Bomberos: patrón de golpes, silencio, símbolos | P7 | `po-senior` | M |

---

## 14. Decisiones que son de Cristian

Convención: P = pregunta de este informe (no colisiona con D1..D15 del plan maestro).

| ID | Decisión | Recomendación | Costo de equivocarse |
|---|---|---|---|
| P1 | **Alcance (REGLA #6.0):** ¿añadir los modos A/B y la migración de `informacion.ts` al modelo con fuente, sin borrar los textos actuales? | Sí: **solo añadir**; los textos actuales se conservan hasta aprobación | Medio |
| P2 | ¿Quién es el **revisor médico** (nombre, entidad) y el **abogado**? Sin ellos, los textos BLOQUEADOS no salen | Pedir a un médico de urgencias o a la Cruz Roja Colombiana; abogado de D6 | Alto: o se publica sin revisión o no sale el modo B |
| P3 | **Conflicto C1 (gas vs. teléfono):** ¿consulta a un experto USAR (Bomberos o UNGRD) antes de publicar? | Sí, antes del lanzamiento | Alto |
| P4 | ¿Se publica algo sobre **vehículo en agua** y lodo/nieve, o solo "llama y comparte tu ubicación" hasta tener experto? | Solo lo segundo hasta tener experto (C-A13 bloqueado) | Alto |
| P5 | **Marcapasos de golpes:** ¿se construye en la primera versión? | Sí, es de bajo costo y alto valor; con el valor de *T* decidido con USAR COL | Bajo |
| P6 | **Pitido electrónico (Web Audio):** ¿se ofrece pese a que ninguna fuente oficial lo avala? | Sí, como opción secundaria con aviso; **nunca** como señal principal | Medio |
| P7 | **Reunión con USAR COL / Bomberos** (y Cruz Roja Colombiana) para validar patrón, intervalos y símbolos | Sí, antes del piloto; es la mejor fuente primaria faltante | Medio |
| P8 | ¿"Última posición conocida" (6.7) se incluye? | Posponer a la segunda versión y al abogado (J3) | Medio |
| P9 | ¿Se acepta que **no habrá "enviado" ni confirmación** en N0, y que el SMS lo pulsa el usuario? | Sí; es la única forma honesta sin servidor | Bajo |
| P10 | **Idiomas:** ¿traducir el modo atrapado primero a inglés y portugués? | Inglés después de revisión médica; ver 04 §3.6 (humana, no máquina, para texto de vida) | Medio |
| P11 | ¿Se añade una **guía de escenarios** (inundación, deslizamiento, nieve) a `/recursos` ya, o espera a los informes de otras catástrofes? | Esperar y unificar con los demás informes | Bajo |

---

## 15. NO VERIFICADO (lista explícita)

1. **Eficacia y alcance de sonido del altavoz del teléfono** para ser oído a través de escombros: sin fuente. Ninguna fuente oficial recomienda sonar el celular; recomiendan silbato y golpes.
2. **Precisión de GPS bajo escombros o dentro de un edificio colapsado:** F21 solo dice que empeora cerca de edificios; no hay cifra para este caso.
3. **Si los operadores del 123 aceptan Plus Codes** o pueden usar la ubicación (el 123 de Bogotá declara no poder acceder a la ubicación del celular: dato de 02, de fuente institucional).
4. **SMS al 123 en Colombia:** no confirmado (04 §2.3).
5. **Guía oficial para persona ya atrapada en deslizamiento, flujo de lodo, avenida torrencial o nieve:** no encontrada.
6. **Vehículo en agua:** solo una fuente primaria (F8) y contradice a la prensa. No leí NWS (404).
7. **Protocolo civil de "silencio para escuchar":** F12 lo pide durante la operación; no leí una norma civil INSARAG. Las señales de F10 son entre equipos.
8. **Patrón de golpes: "cada pocos minutos" no tiene cifra** en F2. Cualquier valor numérico del temporizador es PROPUESTA.
9. **Consejo de ascensor atrapado tras sismo:** sin fuente primaria.
10. **Nota INSARAG F9** es para personal sanitario de equipos USAR; no se probó su aplicación por ciudadanos.
11. **Wake Lock en iOS PWA corregido en 18.4:** según foros y fuentes secundarias (F24); no leí Apple.
12. **Vibración en iOS:** asumida como no soportada; la tabla de MDN no cargó.
13. **Soporte de Contact Picker, Web Share con archivos y `sms:`/`body` por plataforma:** pendiente de pruebas en dispositivos (02 §5).
14. **Ahorro de batería de fondo negro y de cada modo:** sin medición; T-ATR-8.
15. **Documento de la UNGRD de otros eventos** (inundaciones, movimientos en masa): el portal `portal.gestiondelriesgo.gov.co` no respondió desde mi red; solo hallé la guía de sismo en el repositorio institucional. Las guías UNGRD de otros eventos **no se leyeron**.
16. **SGC** (guía antigua "información de preparativos ante un sismo"): llegó **VÍA EXTRACTO**; no leí el original.
17. **Hoja de Ready Army** sobre polvo y gritos: **VÍA EXTRACTO**; no se usa como base.
18. **Estudio de Cambridge 2007** "If I get trapped under debris…" sin resumen accesible: no leído.
19. **Cifras de supervivencia** (72 h, 96 h, 15 min): ninguna se usa.
20. **Fuentes de Colombia sobre el sismo de agosto de 2026:** el evento y sus cifras no se verificaron en SGC/UNGRD.

---

## 16. Oportunidades de mejora y honestidad sobre este informe

1. **Este informe es lo más sólido para sismo y colapso y lo más débil para el resto.** El 70 % del valor está en F1 (UNGRD) y F2 (Cruz Roja). Para lodo, nieve, agua y vehículo hay vacío primario: **la mejor inversión es una reunión con USAR COL y Bomberos (P7)**, no más búsqueda web.
2. **Una pantalla bien hecha no salva a nadie atrapado sin señal.** El producto serio de este módulo es la **preparación**: "Prepara tu teléfono", tarjeta como captura, silbato en el kit. Conviene medir si alguien llega a `/sos` **antes** del desastre; si no, el modo A es una promesa vacía. Métrica propuesta: porcentaje de visitas que activan "Prepara tu teléfono" (sin PII).
3. **El mayor riesgo real no es técnico: es el voluntario del modo B.** Un buen test de comprensión (T-ATR-10) debe medir si la persona **deja de mover escombros** tras leer la pantalla.
4. **Cuando haya N1:** unir este flujo con `RESCATE_BUSQUEDA`, con una cola prioritaria y con el SLA de G3 del plan maestro. Hasta entonces, sigue siendo una herramienta local y debe decirlo.
5. **Lectura crítica:** el informe 02 ya había marcado "habla con la persona"-tipo ambigüedades en copy; este informe las encontró de nuevo en `informacion.ts`. Conviene un **barrido de copy** completo del repo con el mismo estándar (fuente por consejo) antes del piloto, no solo del modo atrapado.

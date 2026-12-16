# 14 - Veredicto del juez independiente: propuesta multiamenaza y persona atrapada

Fecha: 2026-12-15. Skill: `llm-judge`. Modo: solo lectura (no se editó nada salvo este archivo).
Leído: 08, 09, 10b, 11b (parcial: §0, §2.2, §4, §5.3, §7-§9), 12b (parcial: §4, §9) y 13 completo. No releí línea por línea las secciones de fuentes de 08, 10b, 11b y 12b: audité contra las tablas de consejos, contradicciones y decisiones.

## Verificación propia de fuentes (hecha hoy)

| Afirmación | Resultado |
|---|---|
| Ready.gov/floods: "quédate dentro del carro en agua rápida; al techo si el agua sube dentro"; 6 in tumban a una persona, 1 ft arrastra un vehículo | CONFIRMADO (WebFetch). Coincide con 09 F8 y 10b X-3/X-4 |
| Feed CAP del IDEAM: Atom que indexa CAP 1.2, 13 entradas, actualizado 2026-12-15T20:30Z, CC BY 4.0 | CONFIRMADO (WebFetch). Ojo: es un **índice**; cada alerta es otro XML (11b ya lo sabe) |
| Cruz Roja Americana: "silbato o golpear sobre algo sólido tres veces cada pocos minutos" | CONFIRMADO solo por extracto de búsqueda; el PDF devolvió 403 a mi cliente. "Tubería o pared" NO es de la Cruz Roja (viene de otras agencias, 09 lo reparte bien entre F2/F3/F5) |
| UNGRD guía sismo nov-2024 págs. 40-43 (F1) | NO VERIFICADO por mí: el PDF supera 10 MB. Por prensa: sí aparece "proteger boca y nariz" y "no rescatar sin capacitación". **"Evita gritar" no lo encontré atribuido a la UNGRD** (solo en una nota mexicana). La prensa también atribuye a la UNGRD que esconderse bajo muebles "no es seguro" en construcción de concreto y ladrillo (secundaria, NO VERIFICADO) |

## Rúbrica 0-10

| Criterio | Nota | Una línea |
|---|---|---|
| (a) Consejos de vida con fuente y sin riesgo de empeorar | 7,0 | El gating (estado, firma, `bloqueos`, lista negra) es bueno. Hay textos en 10b que contradicen a 09 y el gating de 13 no los captura |
| (b) No promete rescate ni sustituye a la autoridad | 8,0 | Muy bien en N0. Hay dos grietas en el wizard (SIN_TURNO) y en `/seguimiento` |
| (c) Tareas implementables sin colisión y medibles | 6,5 | Contención de archivos sólida; varios criterios "medibles" dependen de un humano sin umbral, y hay dependencias omitidas |
| (d) Cobertura para "muy completo" | 6,0 | Falta el offline real, el familiar remoto, accesibilidad sensorial, apoyo psicosocial y medición |
| (e) Afirmaciones sin fuente | 7,0 | Las marca casi todas; quedan contradicciones entre informes sin declarar y fuentes no reabiertas |
| **Global** | **6,9 / 10** | **APROBADO CON OBSERVACIONES: no pasar a código de contenido de vida hasta cerrar las correcciones obligatorias** |

## (a) Consejos de vida: hallazgos

1. **Dos textos de "atrapado" que no coinciden y 13 no reconcilia.** 10b §4.1 (certeza A) dice: "avisa por mensaje de texto" primero y "evita salidas arriesgadas: **moverte puede derrumbar más**". 09 deja "muévete despacio" como BLOQUEADO-MED (C-A9) porque el "no te muevas" absoluto no está en F1 y puede empeorar. 13 §0 C8 declara "un solo modelo" pero T10.14 toma "los consejos de 10b §3" y T10.9 los de 09 §8: la fase `atrapado` puede recibir la frase de 10b por la puerta de T10.14. La lista negra de 13 A2 solo bloquea "no te muevas" literal, no "moverte puede derrumbar más". Es el riesgo más concreto de empeorar la situación de una persona atrapada.
2. **Orden "llamar antes que texto" es inferencia propia.** F1 pág. 42 pide texto y llamar solo si es necesario; 13 A1 pone LLAMAR primero con la razón "atrapado = necesario". Probablemente es lo correcto, pero es juicio de diseño, no fuente; debe quedar en la lista de decisiones (hoy está en una nota).
3. **Gas vs teléfono (C1 de 09) queda sin resolver en la pantalla principal.** 09 decidió "no prohibir el mensaje pero avisar del gas"; el A1 de 13 lista "no encender fuego ni interruptores" y manda a usar el teléfono, sin aviso de gas. IFRC (F6) dice no usar teléfono con fuga. O se escribe el aviso o se bloquea explícitamente y se documenta la decisión; hoy no está ni lo uno ni lo otro.
4. **Chip "En un vehículo" ambiguo.** Bajo escombros (F1 pág. 41: bocina, silbato, golpear metal; C-A11 LISTO) y en agua (BLOQUEADO-EXP) caen en el mismo chip y en el mismo valor `VEHICULO`. 13 línea 80 y A19 solo bloquean "vehículo en agua". Sin una segunda pregunta, quien está en un carro bajo escombros recibe solo "llama" (pierde un consejo con fuente) o el que está en agua recibe el de escombros.
5. **Golpear sin condición de parada.** "Golpea tres veces cada pocos minutos" es de F2 (verificado por extracto). Pero F12 pide silencio total cuando operan los equipos. C-A6 (silencio entre golpes) es PROPUESTA y no está en el "Haz esto ahora" de 5 líneas. Falta una línea "si oyes a los equipos, sigue sus indicaciones".
6. **Sismo "durante" (10b §3.1 #1, certeza A-):** "bajo una mesa solo si es robusta". La prensa atribuye a la UNGRD lo contrario para concreto/ladrillo (secundaria). 10b X-1 declara la contradicción quedarse/salir pero no esta; hay que abrir el texto UNGRD antes de publicar cualquier "durante".
7. **Cifras:** 10b §3.5 #5 (ceniza ~10 cm) y X-7 la dejan publicable con certeza "A-"; 13 §1.4 y G13 la bloquean. Alinear (13 es más prudente; 10b debe corregirse).
8. 10b §3.2 #8 (hervir 1 min / 3 min sobre ~2.000 m) cita P-17 que no pude auditar; verificar contra OMS/CDC antes de firmar.
9. Positivo: 13 trata bien la lista negra (A2), la ausencia de cifras de supervivencia (A3, 72 h sin fuente), el B0 "primero tu seguridad" y los bloqueos médicos. No encontré ningún consejo médico publicable sin firma.

## (b) Promesas y reemplazo de la autoridad

- Bien: "Puente no es el servicio de emergencias", "Enviado" no existe en N0, nada de "ayuda en camino", `SALIR` no ordena evacuar, `/alertas` con "Puente no emite alertas" y "ausencia de datos no es ausencia de peligro".
- **Grieta 1:** wizard con `SOS_ATENCION != ACTIVA` (el valor por defecto). Hoy `atencion.ts` devuelve `SIN_TURNO` fijo, pero tras el 201 aparece "Recibimos tu aviso". Con nadie leyendo la cola, "recibimos" sugiere atención. Para una persona atrapada esa frase puede bajar la insistencia en llamar. Hace falta un texto distinto para el caso sin coordinador (p. ej. "tu aviso quedó guardado; nadie de Puente lo está leyendo ahora; sigue llamando") o decidir que no se cree el Caso.
- **Grieta 2:** el subestado `TRASLADADO_A_SOCORRO` y `SOCORRO_CONFIRMA_EN_SITIO` (T10.28) no tiene invariante sobre si se refleja en `/seguimiento/[token]`. Si el ciudadano ve "Trasladado", lo lee como "van a rescatar". Añadir invariante DNH: esos estados nunca se muestran al ciudadano o se muestran con la frase "se avisó; no sabemos si llegaron".
- **Grieta 3:** "cola offline" del wizard atrapado (12b pantalla E) y A6: el estado "en cola, sin enviar" debe ser visible y distinto; hoy el invariante solo cubre N0.

## (c) Tareas: implementabilidad y colisiones

Bien: tabla de colisiones (§3.2), un solo dueño por archivo caliente, Ola 0 disjunta, M3a/M3b separadas, sin dependencias npm, bandera apagada para lo dudoso.

Problemas:
1. **T10.21 no depende de T10.8** pero su aceptación (caso atrapado excluido de `agregadoMapa` con `WHERE` explícito) la define T10.8. En la práctica el orden por olas lo cubre; en el grafo no consta.
2. **`ficha String?` (una) en M3b vs `fichas[]` en T10.23.** Si llegan varias fichas, no hay definición de si se crean varios `ItemDeAyuda` o se guarda la primera. Resolver antes de T10.8.
3. **`/alertas` en `sitemap`/`RUTAS_PUBLICAS` (T10.25) con bandera apagada:** no hay criterio de que la ruta devuelva 404 y se omita del sitemap mientras `ALERTAS_EXTERNAS=off`.
4. **Criterios que no son medibles tal como están escritos:** T10.22 ("umbral que fija Cristian", sin cifra), T10.19 ("mide y publica latencia" sin límite), T10.18 (frescuras 30 min/2 h son cifras de partida sin fuente), T10.20 (≤45 s con 5 personas: humano, sin definir tarea ni quién), T10.26 (depende de BD/Docker que hoy no corre), T10.11 (batería en 5 dispositivos sin criterio de aprobación). Cada uno necesita un número de aceptación o pasar a la tabla de "no resoluble con código" (§5) con dueño.
5. **Test A7 (GSM-7)** se apoya en una tabla escrita a mano y la propia propuesta dice que no está verificada contra 3GPP TS 23.038: un test que valida contra un fixture no verificado da falsa confianza. Tarea previa: verificar la tabla.
6. T10.14 declara "0 consejos publicados" y T10.15 acepta "amenaza sin consejos publicados muestra pendiente de revisión": todo el camino feliz (consejo publicado) solo se prueba con fixtures. Añadir un test con consejo `publicada` de prueba marcado como no-producción.
7. **No hay ninguna tarea T10.x de Service Worker/precache.** Ver (d).

## (d) Qué falta para llamarlo "muy completo"

1. **Offline real.** Toda la promesa para la persona atrapada exige que la página ya esté cargada. El propio 13 admite "sin service worker (D4 pendiente)" y T10.13 no puede afirmar offline. Sin una tarea de SW/precache (con política de actualización y prueba en modo avión parcial), el flujo A1-A4 no existe para quien no lo abrió antes. Es el hueco funcional más grande.
2. **Familiar o testigo remoto.** B0-B4 asume presencia física ("¿hay olor a gas?"). 12b dice que quien reporta casi siempre es un tercero, a menudo lejos. Falta modo "mi familiar está atrapado y yo estoy en otra ciudad" (qué datos reunir, qué decir al 123, a quién llamar, qué NO hacer: ir corriendo a la zona).
3. **Accesibilidad sensorial y cognitiva.** Sordos o con baja audición (el flujo depende de llamar), baja visión, bajo nivel de lectura, otros idiomas de Colombia. Solo hay es-CO. Los 80 px y el contraste no bastan; falta alternativa a la llamada de voz (si existe canal de texto al 123 es NO VERIFICADO).
4. **Apoyo psicosocial.** Ninguna pantalla de primeros auxilios psicológicos para quien espera, para familiares o para quien presenció; la OMS tiene guía primaria (no investigada en estos informes).
5. **Medición.** No hay métricas de éxito del producto de atrapado (tiempo a "Llamar", abandono, % que llega a compartir ubicación) con la restricción de no recoger payloads de salud ni ubicación. Sin eso no se puede saber si funciona.
6. **Eventos compuestos.** `amenazasAsociadas` existe en el schema, pero no hay guía ni ficha para sismo+tsunami, ciclón+inundación o erupción+lahar; los 6 guiones de v1 se tratan por separado.
7. **Pruebas con rescatistas y víctimas simuladas** más allá de "5 personas": ejercicio con USAR/Bomberos y una prueba con la tarjeta bajo estrés están en §5 como humano, pero sin fecha ni responsable.
8. **Casos sin cubrir en 09:** ascensor atrapado (E2, NO VERIFICADO), personas con discapacidad atrapadas, niños que reportan, animales de asistencia.
9. **Cobertura de amenazas:** tormenta severa y sequía sin guía; se comunica bien, pero para "cualquier catástrofe natural" la v1 solo tiene 6 de 11 con guía y todas en borrador.
10. **Cobertura de la fuente colombiana:** casi todo inundación/incendio/vehículo/volcán/frío/calor es de EE. UU. o IFRC. Esto sigue siendo la brecha de mayor riesgo y depende de Cristian.

## (e) Afirmaciones sin fuente o no reabiertas

- 13 declara no haber releído las secciones de fuentes de 08, 09, 10b, 11b y 12b; hereda sus marcas. Eso es honesto pero significa que no hay segunda verificación independiente de las URLs hasta este juicio, que solo comprobó tres (Ready.gov/floods, feed IDEAM, extracto de Cruz Roja) y no pudo abrir la guía UNGRD.
- **Contradicción interna no declarada en 13:** 12b §4.6 dice "no encontré texto primario de la UNGRD sobre qué hacer atrapado bajo escombros"; 09 §0 y F1 dicen que sí existe y lo citan por página. 13 usa la versión de 09 sin mencionar el choque. Si F1 no es como lo describe 09, casi toda la fila "LISTO" de A1 cae a "fuente extranjera".
- Sin fuente y declarados: T del marcapasos, 60 s, 3 pulsos, umbral de agrupación de reportes, pesos de triaje/índice, frescuras de alertas, ≥4/5 de comprensión, "ADD COLUMN no reescribe la tabla" (conocimiento general, NO VERIFICADO), aceptación de Plus Code por el 123, SMS al 123.
- Sin fuente y NO declarados con la misma claridad: "evita gritar" atribuido a F1/UNGRD (no lo corroboré); la frase "hazte un ovillo" de 10b cita a la UNGRD "según un buscador, no leído" aunque IFRC F6 sí lo respalda.
- 10b X-6 recoge que IFRC dice volver tras 2 horas sin aviso: descartado correctamente.

## Veredicto

APROBADO CON OBSERVACIONES. La arquitectura de seguridad (build roja por contenido, firmas, 0 consejos publicados, N0 local, números desde registro) es sólida y la separación aditiva respeta la REGLA #6.0. No se debe implementar el contenido de la fase `atrapado` hasta resolver las correcciones obligatorias de abajo, y no se puede llamar "muy completo" mientras no exista la tarea de offline real y el modo remoto.

## Decisiones que son de Cristian (añadidas por el juez)

1. ¿Tarea nueva de Service Worker/precache como prerrequisito del modo atrapado? (recomiendo sí: sin ella A1-A4 no cumplen su promesa).
2. ¿Texto para "Recibimos tu aviso" cuando no hay coordinador: variante honesta o no crear el Caso?
3. ¿Aviso de gas en A1, o bloqueo explícito hasta experto?
4. ¿Se muestran subestados de traslado al ciudadano?
5. Quién y cuándo ejecuta las pruebas humanas (USAR/Bomberos, médico, 5 personas).

## No verificado (por este juez)

Guía UNGRD F1 (texto y páginas); PDF de la Cruz Roja (403); "evita gritar" como texto UNGRD; mesas robustas frente a lo que atribuye la prensa a la UNGRD; P-17 (hervir agua); fuentes de 08/10b/11b/12b no reabiertas; todo lo de BD, Docker, E2E y dispositivos reales (nada se ejecutó).

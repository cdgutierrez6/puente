# 06 — Marco legal y de privacidad para operar Puente con datos reales (incl. ubicación precisa)

Fecha de consulta de todas las fuentes: 2026-12-15. Skills aplicadas: `legal-advisor:legal-advisor`, `senior-security-auditor`.

> **NO ES ASESORÍA JURÍDICA.** Es investigación de apoyo para preparar la consulta con un abogado colombiano de protección de datos. Donde no pude verificar algo está marcado **NO VERIFICADO**.

Contexto del repo leído: `docs/DEUDA.md`, `docs/DEPLOY.md`, `docs/OPERACION.md`, `docs/adr/0001`, `prisma/schema.prisma`, `src/content/informacion.ts`. Hechos relevantes: Caso tiene `baseLicitud` (AUTO_REPORTE→consentimiento, TERCERO→INTERES_VITAL), `caducaPiiAt` + cron de purga diario, `CasoContacto.lngExacta` (ubicación exacta privada), cifrado AES-GCM implementado, triaje con `claude-haiku-4-5-20251001` solo si `TRIAGE_IA_AUTORIZADA=true` (exige DPA). **No existe página de Términos ni Política de Privacidad** (solo `/confianza` y un párrafo en `informacion.ts`), y `DEUDA.md` admite que el consentimiento no guarda versión/texto de la política aceptada.

---

## 1. Colombia — Ley 1581 de 2012

| Tema | Qué dice (fuente) | Consecuencia para Puente |
|---|---|---|
| Ámbito | Aplica al tratamiento en territorio colombiano o cuando la ley colombiana sea aplicable al responsable no establecido por normas/tratados (art. 2; texto exacto del inciso **NO VERIFICADO** en esta consulta, la página compilada devolvió solo el encabezado). | Operador persona natural en Colombia = **Responsable del Tratamiento** bajo Ley 1581 para TODOS los usuarios, estén donde estén. |
| Datos sensibles | Art. 6: "Se prohíbe el Tratamiento de datos sensibles, excepto cuando" hay autorización explícita (lit. a) o interés vital del titular **física o jurídicamente incapacitado**, caso en el que "los representantes legales deberán otorgar su autorización" (lit. b). [Normograma Cancillería](https://cancilleria.gov.co/normograma/compilacion/docs/ley_1581_2012.htm) | La base INTERES_VITAL del ADR-0001 D4 **no es un cheque en blanco**: el literal b) está redactado para el titular incapacitado, y exige autorización del representante legal. Un tercero que reporta a un vecino NO es representante legal. Riesgo jurídico real: **exige abogado**. |
| Urgencia médica | Art. 10 lit. c): no se requiere autorización en "casos de urgencia médica o sanitaria" (mismo enlace). | Apoyo parcial; está en el art. 10 (datos en general), su alcance sobre datos *sensibles* (art. 6) y sobre un desastre no médico **NO VERIFICADO**; pregunta para abogado. |
| ¿La ubicación es sensible? | Art. 5 define sensibles (salud, origen racial, etc.). La geolocalización no figura en la lista del GDPR art. 9 ([GDPR art. 9](https://gdpr-text.com/read/article-9/)); para Ley 1581 no lo verifiqué. Pero "necesito ayuda médica/estoy herido" + ubicación = dato de salud + ubicación. | Tratar ubicación precisa **y** cualquier texto de salud como sensible por diseño. |
| Menores | Art. 7: "proscrito" tratar datos de niños salvo los de naturaleza pública / interés superior con requisitos. | Casos con menores (frecuentes en desastres) → política explícita; **abogado**. |
| Incidentes | Art. 17 lit. n): informar a la autoridad violaciones a los códigos de seguridad. | Necesitas runbook de incidente de seguridad con aviso a la SIC. |
| Sanciones | Art. 23: multas hasta 2.000 SMLMV (personales e institucionales). | Riesgo patrimonial personal si operas como persona natural. |
| Transferencia internacional | Art. 26: prohibida a países sin nivel adecuado, con excepciones (autorización expresa e inequívoca; interés público legal, etc.). **La Circular Externa 005 de 2017 de la SIC incluye a "Estados Unidos de América" en su lista de países con nivel adecuado** ([Normograma DIAN](https://normograma.dian.gov.co/dian/compilacion/docs/circular_superindustria_0005_2017.htm)). | El envío a Vercel/Neon/Anthropic (EE. UU.) **no requiere declaración de conformidad previa por el solo hecho del destino**, siempre que esa lista siga vigente (la Circular Externa 002 de 2018 modificó el numeral 3.2: confirmar versión consolidada en la SIC; **NO VERIFICADO** que hoy siga igual). Aun así: contrato de transmisión/encargado + informar en la política. |
| RNBD | Decreto 090 de 2018 limitó la obligación a sociedades y ESAL con activos > 100.000 UVT y personas jurídicas públicas; **las personas naturales quedan excluidas**. [Decreto 090/2018](https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=85039); resumen: [Deloitte 2025](https://www2.deloitte.com/content/dam/Deloitte/co/Documents/legal/Registro-Nacional-de-Bases-de-Datos-2025.pdf). | **Hoy, como persona natural, no estarías obligado a inscribir en RNBD.** Si migras a SAS/ESAL, revisar el umbral de activos. Confirmar con abogado que sigue vigente. Seguir obligado a política de tratamiento, autorización, atención de derechos, seguridad. |

### Consecuencia de ser persona natural
Responsabilidad patrimonial ilimitada (multas, indemnizaciones, ver §4). La skill legal consultada recomienda SAS cuando hay riesgo/crecimiento. **Pregunta de producto**: ¿constituir una SAS o ESAL (fundación) antes de operar con datos reales? Mi lectura: sí, antes del lanzamiento público, aunque eso sube el tema RNBD solo si supera 100.000 UVT en activos (improbable).

---

## 2. GDPR — ¿cuándo aplica a un servicio ofrecido a todo el mundo?

- **Art. 3(2)**: aplica a responsables no establecidos en la UE si ofrecen bienes/servicios a personas en la UE o monitorean su comportamiento. Las directrices del CEPD exigen evaluación *in concreto*: [EDPB Guidelines 3/2018](https://edpb.europa.eu/sites/edpb/files/files/file1/edpb_guidelines_3_2018_territorial_scope_en.pdf). El texto del sitio es el borrador de consulta; la versión final es de nov. 2019 (verificar).
- Un sitio accesible desde la UE **no basta** por sí solo; sí pesan señales de "targeting": idiomas/monedas de la UE, mención de UE, selección de país UE en los selects. **Ojo de diseño:** ofrecer en el selector de país los 27 Estados miembros y publicar UI en sus idiomas es la señal que más te acerca al GDPR. Decisión consciente, no accidental.
- **Art. 9(2)(c)**: tratar datos de salud es lícito si es "necessary to protect the vital interests of the data subject or of another natural person" cuando el titular no puede dar consentimiento física o jurídicamente. [GDPR art. 9](https://gdpr-text.com/read/article-9/). Aquí el GDPR es más amplio que la Ley 1581 (cubre "another natural person", o sea, al tercero reportante).
- **Art. 27 (representante en la UE)**: no se exige si el tratamiento es "occasional", no es a gran escala de categorías especiales y es improbable que implique riesgo. [GDPR art. 27](https://gdpr-text.com/read/article-27/). Una plataforma de emergencias que trata salud + ubicación a escala no encaja cómodamente en "occasional". **NO VERIFICADO** cómo lo interpretan las autoridades para ONG humanitarias → pregunta a abogado.
- Interés vital art. 6(1)(d) y considerando 46 (desastres naturales/emergencias humanitarias): no pude recuperar el texto oficial en esta consulta (EUR-Lex devolvió vacío). **NO VERIFICADO** en fuente primaria.
- Lectura de riesgo: **riesgo bajo-medio de que alguna autoridad europea ejerza jurisdicción; riesgo real de exposición mientras el volumen UE sea mínimo es bajo.** Estrategia pragmática: lanzar con alcance explícito (ver §6), no dirigirse a la UE, y diferir representante UE hasta que haya tráfico UE medible.

---

## 3. Encargados/proveedores (cadena de datos)

| Proveedor | Hecho verificado | Implicación |
|---|---|---|
| **Anthropic** | DPA incorporado por referencia a las Commercial Terms (sección C) [Commercial Terms](https://www.anthropic.com/legal/commercial-terms); Anthropic es encargado; SCCs módulos 2 y 3, anexos UK/Suiza; aviso de brecha en 48 h; borrado a 30 días del término [DPA](https://www.anthropic.com/legal/data-processing-addendum). El DPA lista "special categories: None" en su Schedule 1 (describe lo que el cliente declara, no prohíbe enviarlas; **abogado** debe leerlo). Commercial Terms: Anthropic no entrena con Customer Content (sec. B); el cliente declara tener "all rights and permissions" sobre los Inputs (L.1) y **indemniza** a Anthropic por reclamos de terceros sobre Inputs (K.2); responsabilidad limitada a lo pagado en 12 meses, sin cláusulas especiales para emergencias (D.3: el cliente decide si hace falta revisión humana). | Con API key comercial y Commercial Terms aceptadas, el DPA **ya aplica**: el supuesto de `DEUDA.md` ("DPA pendiente de firma") parece resuelto por incorporación, **pero confirmar en la cuenta/Console**. Tú asumes la indemnidad por los datos que envías → minimizar PII antes del modelo (ya en DEUDA). |
| Retención en Anthropic | Por defecto el contenido de la conversación no se retiene salvo modelos "Covered" (30 días); si el contenido es marcado por sistemas de seguridad, puede retenerse hasta 2 años; ZDR se solicita a ventas, por organización [Docs](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention). | El modelo configurado (`claude-haiku-4-5-20251001`) no figura en la lista de Covered Models de esa página, pero **verificar** antes de cambiar de modelo. ZDR es opcional para tu caso; pedirlo solo si el abogado lo exige. El "puente" correcto es **no enviar PII** (redacción previa), no depender de ZDR. |
| Usage Policy de Anthropic | Tiene requisitos para "high-risk use cases": revisión humana cualificada de recomendaciones de alto riesgo y avisar que hubo IA; la lista nombra salud/triaje de acceso a cuidado [Usage Policy](https://www.anthropic.com/legal/aup). Emergencias no figura como área nombrada. | El triaje con IA **no debe decidir** prioridad sola: debe pasar por coordinador humano y avisarse al usuario. Alinea con tu diseño (fallback por reglas). |
| **Vercel** | DPA (encargado) con SCCs 2021 y UK IDTA; **se aplica a planes Enterprise y Pro**; la sección 4 de los Términos limita Hobby a "personal or non-commercial use" [DPA](https://vercel.com/legal/dpa), [Terms](https://vercel.com/legal/terms). Sin plazo fijo de aviso de incidentes ("without undue delay"). | **Si hoy corre en Hobby, operar datos reales de terceros infringe los términos y queda fuera del DPA.** Pasar a Pro mínimo antes de datos reales. Confirmar plan actual. |
| **Neon** | DPA existente; la página `neon.com/dpa` es un anexo del Master Cloud Services Agreement de Databricks y no menciona SCCs/DPF; subprocesadores en `neon.com/subprocessors` (actualizado 2 mar 2026). [Neon DPA](https://neon.com/dpa), [subprocesadores](https://neon.com/subprocessors) | **NO VERIFICADO**: mecanismo de transferencia y plazo de aviso de brecha. Pedir/leer el DPA vigente y la región del proyecto antes de producción. |

---

## 4. Responsabilidad civil si el servicio no responde

- Régimen general colombiano: art. 2341 C.C. (culpa que causa daño obliga a indemnizar); presunción de culpa por actividad peligrosa art. 2356; prescripción ordinaria 10 años (art. 2536) [Cancillería C.C.](https://cancilleria.gov.co/sites/default/files/Normograma/docs/codigo_civil_pr073.htm); [Corte Suprema, actividades peligrosas](https://cortesuprema.gov.co/corte/wp-content/uploads/2022/03/DE-LAS-ACTIVIDADES-PELIGROSAS-ALGUNOS-ESTUDIOS-CONTEMPOR%C3%81NEOS-P.pdf).
- **NO VERIFICADO**: si una plataforma privada de coordinación de ayuda se califica como "actividad peligrosa", si Ley 1523 de 2012 (SNGRD) crea deberes para entidades privadas o voluntarios, y si un descargo en Términos es oponible a un tercero (la víctima) con quien el operador no contrató. Un descargo de responsabilidad **no** blinda frente a culpa grave/dolo en general.
- La mejor defensa es **no crear una expectativa que luego se incumple**: la responsabilidad nace del daño causado por la *confianza* en una promesa implícita. Por eso las "No prometas" de §7 son cuestión de diseño legal, no de copy.
- Cadena de limitación: Anthropic limita su responsabilidad a las tarifas de 12 meses; tú no podrías repetir contra ellos más allá de eso.

---

## 5. Retención y purga

- Principios que ya aplicas: finalidad, minimización, TTL `caducaPiiAt`, cron diario de purga, revocación de consentimiento. Bien.
- Faltantes a decidir con abogado: **plazo concreto** por tipo de dato (ubicación exacta: propuesta de ingeniería = horas/días tras cerrar el caso; texto libre: semanas; auditoría de acceso sin PII: más largo), retención de **backups** de Neon (la restauración a un punto en el tiempo conserva datos "purgados" durante la ventana: `DEPLOY.md` lo marca como pendiente), retención de **logs** de Vercel (Hobby 1 h, Pro 1 día, según [docs Vercel](https://vercel.com/docs/plans/hobby)), y retención de datos que Anthropic pueda mantener (2 años si se marca el contenido).
- Derechos del titular (acceso, rectificación, supresión, revocación): necesitan canal real (correo + plazo). La Ley 1581 fija plazos para consultas/reclamos (10 y 15 días hábiles, por memoria; **NO VERIFICADO** en esta consulta).

---

## 6. Clasificación: HOY / ABOGADO / NO PROMETER

### A. Se puede hacer HOY con riesgo aceptable (sin esperar abogado)
1. Publicar **Política de Privacidad + Términos** reales (hoy no existen), con: identidad y contacto del Responsable, finalidades, datos recogidos, encargados (Vercel, Neon, Anthropic) y que están en EE. UU., derechos y canal, retención, y alcance geográfico.
2. **Guardar versión + texto + timestamp** del consentimiento (hoy solo timestamp; `DEUDA.md` L155).
3. **Consentimiento explícito, granular y separado** para ubicación precisa (opt-in, no preseleccionado); ubicación aproximada por defecto.
4. **Minimización a Anthropic:** no enviar nombre/teléfono/dirección/coordenadas; solo texto redactado. Mientras no esté hecho, `TRIAGE_IA_AUTORIZADA=false`.
5. Subir Vercel a **Pro** y verificar región/DPA de Neon.
6. Texto de seguridad en todo SOS: "llama primero al número de emergencias de tu país" (verificable, es dato público).
7. Aviso de brecha: runbook interno + aviso a titulares y SIC.
8. Seguir sin hacer público ningún dato personal; mapa solo agregado k≥5.

### B. Exige ABOGADO antes de datos reales a escala
1. Base jurídica de TERCERO/INTERES_VITAL frente al texto literal del art. 6 b) Ley 1581 (representantes legales) y art. 10 c).
2. Datos de **menores** y de salud.
3. Constituir SAS/ESAL vs persona natural, y seguro de responsabilidad.
4. Si el volumen UE justifica **representante art. 27** y base 6(1)(d)/9(2)(c).
5. Lectura del DPA de Anthropic respecto de datos sensibles (Schedule 1 "None") y si conviene ZDR.
6. Confirmar que EE. UU. sigue en la lista SIC (Circular 005/2017 y modificaciones) y qué contrato de transmisión exige el Decreto 1074 de 2015.
7. Redacción final de Términos: límites de responsabilidad, uso aceptable (falsas alertas), relación con organizaciones (voluntarios) y reportes hechos por organizaciones.
8. Cuando una org reclama un caso: ¿es **Responsable** independiente o **Encargado**? (cambia deberes y contratos).

### C. NO se debe prometer (ni en UI, ni en copy, ni en términos)
- "Te rescatamos", "ayuda en camino", "alguien atenderá tu alerta", tiempos de respuesta, 24/7, o que reemplaza a la línea de emergencias.
- "100 % anónimo", "tus datos nunca se filtran", "ubicación solo la ve el rescatista".
- Cobertura mundial de atención: el modelo operativo real solo existe donde haya organizaciones aprobadas por zona.
- Cumplimiento "GDPR/Ley 1581 certificado". Solo "tratamos con base en...".
- Verificación de datos de reportes de terceros.

---

## 7. Preguntas concretas para el abogado

1. ¿Puede el reporte de un tercero con INTERES_VITAL sustentar tratamiento de datos sensibles (salud + ubicación) en Colombia dado el art. 6 b) y el art. 10 c) de la Ley 1581? ¿Qué texto mínimo de autorización/aviso o procedimiento de regularización posterior (contactar a la víctima y pedir autorización) recomienda?
2. Siendo persona natural, ¿qué responsabilidad personal enfrento por (a) una alerta SOS que nadie atiende, (b) una fuga de ubicaciones, y (c) un voluntario que abusa del dato revelado? ¿Es indispensable constituir SAS/ESAL antes de abrir al público?
3. ¿Qué cláusulas de Términos son oponibles a la víctima que no contrata (descargo, "no es servicio de emergencia")? ¿Qué aviso previo debe ser inequívoco antes de enviar un SOS?
4. ¿Las organizaciones receptoras son Responsables o Encargados? ¿Qué acuerdo de tratamiento deben firmar al registrarse en `/ayudar/registro`?
5. ¿Aplica GDPR a Puente si un usuario en España envía un SOS? ¿Necesitamos representante art. 27 o basta con restringir el alcance y no dirigirnos a la UE?
6. Transferencia a EE. UU.: ¿suficiente la Circular 005/2017 vigente + DPA/SCCs de los proveedores, o requiere declaración de conformidad / cláusulas adicionales?
7. ¿Qué retención máxima es defendible para ubicación exacta tras cerrar un caso, y cómo trato los backups de Neon?
8. Menores: ¿cómo trato un SOS donde el titular es un menor o lo reporta un adulto?
9. ¿Debo registrar la base en el RNBD si me constituyo como SAS/ESAL?
10. ¿Hay obligaciones de la Ley 1523 de 2012 o de la UNGRD para plataformas privadas que coordinan ayuda en desastres?

---

## 8. Lo que NO verifiqué (honestidad)
- Texto exacto del art. 2 Ley 1581 y art. 5 (definición de sensible), plazos de reclamos.
- Considerando 46 y art. 6(1)(d) GDPR en fuente primaria.
- Política de Hobby vs. uso comercial en la sección fair-use (confirmé la frase en los Términos, no si Puente hoy usa Hobby).
- DPA vigente de Neon: mecanismo de transferencia y plazo de brecha.
- Régimen de responsabilidad aplicable a plataformas privadas de emergencia.

## Fuentes principales
- Ley 1581: https://cancilleria.gov.co/normograma/compilacion/docs/ley_1581_2012.htm
- Circular Externa 005/2017 SIC: https://normograma.dian.gov.co/dian/compilacion/docs/circular_superindustria_0005_2017.htm
- Decreto 090/2018 (RNBD): https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=85039
- EDPB 3/2018: https://edpb.europa.eu/sites/edpb/files/files/file1/edpb_guidelines_3_2018_territorial_scope_en.pdf
- GDPR art. 9 / 27: https://gdpr-text.com/read/article-9/ , https://gdpr-text.com/read/article-27/
- Anthropic DPA / Commercial Terms / retención / Usage Policy: https://www.anthropic.com/legal/data-processing-addendum , https://www.anthropic.com/legal/commercial-terms , https://platform.claude.com/docs/en/manage-claude/api-and-data-retention , https://www.anthropic.com/legal/aup
- Vercel DPA / Terms: https://vercel.com/legal/dpa , https://vercel.com/legal/terms
- Neon: https://neon.com/dpa , https://neon.com/subprocessors
- Código Civil: https://cancilleria.gov.co/sites/default/files/Normograma/docs/codigo_civil_pr073.htm

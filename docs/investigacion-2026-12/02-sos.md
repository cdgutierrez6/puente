# 02 — Botón de pánico / SOS para catástrofes (web + móvil)

Fecha de consulta de todas las fuentes: **2026-12-15**. Fase de investigación: solo lectura de código + web.
Skills aplicadas: `ux-senior` (flujo/copy bajo estrés), `senior-security-auditor` (STRIDE, privacidad, abuso).
Convención: **VERIFICADO** = leí la fuente o un resultado de búsqueda la respalda; **NO VERIFICADO** = lo afirmo por conocimiento general o no encontré fuente; **PROPUESTA** = decisión mía, no un hecho.

---

## 0. Veredicto corto (lo que cambia decisiones)

1. **El SOS de Puente NO puede ser un "botón de rescate".** Hoy no existe nadie que reciba la alerta (ver §9). Lo que sí se puede construir con honestidad es un **"Avisar a Puente + llamar al 123"**: primero se ofrece la llamada al número de emergencias, y la alerta a Puente es una solicitud de coordinación humana de **máxima prioridad, sin promesa de tiempo de respuesta**.
2. **Offline real en iOS no existe vía Background Sync** (Safari iOS no lo soporta). La cola offline funciona **solo mientras la app está abierta** (reintento en `online`/temporizador). El respaldo sin datos debe ser un **SMS prellenado que el usuario envía** + un **Plus Code dictable por teléfono**.
3. **El respaldo por SMS requiere un número que hoy NO existe** (ni siquiera sé si SMS al 123 funciona en Colombia: NO VERIFICADO). Sin ese canal, el respaldo honesto es "comparte tu ubicación con una persona de confianza" (`navigator.share`/`sms:` a un contacto), que no depende de infraestructura de Puente.
4. **Falsas alarmas: no usar CAPTCHA ni bloqueo en el flujo SOS.** Aceptar siempre, puntuar riesgo en el servidor y que el humano verifique. Evitar disparadores por botón físico (la app Panic Button de Amnesty se retiró en parte por falsos positivos con el botón de encendido).
5. **Precisión honesta:** mostrar siempre el radio (±N m) y degradar a "confirma tu municipio/barrio" con los selects cuando la precisión es mala. La spec W3C no garantiza que la ubicación sea la real.
6. **Ley 1581:** la excepción de "interés vital" del art. 6 b) aplica solo si el titular está **incapacitado**; no sirve como base general. Se necesita **autorización expresa** en el acto de enviar. La ubicación **no figura expresamente** como dato sensible en lo que leí; se diseña como si lo fuera (decisión prudente, a validar con abogado).

---

## 1. Lo que ya hacen los sistemas operativos (para no duplicarlos mal)

| Sistema | Qué hace | Implicación para Puente | Fuente |
|---|---|---|---|
| **Android ELS** | Al llamar/escribir a un número de emergencia **con el marcador por defecto**, calcula la ubicación en el dispositivo (Fused Location) y la envía a un endpoint del **socio** (gobierno/operador); 1ª ubicación ~3-4 s (cifra de Google). Transporte: SMS de datos o HTTPS. Google dice no ver la ubicación. "Hasta 3000x más preciso que triangulación de torres" = **cifra del proveedor**. | Si 123 está integrado, la ubicación va al centro de emergencias sin que Puente haga nada. **Disponibilidad en Colombia: NO VERIFICADO** (la lista de países no apareció; los docs solo para socios). | https://www.android.com/intl/en_us/safety/emergency-help/emergency-location-service/how-it-works/ · https://developers.google.com/android/els |
| **Apple Emergency SOS vía satélite** | Texto a servicios de emergencia sin red; iPhone 14+; no funciona en interiores; envío de segundos a ~1 min. Países vistos: EE. UU., Canadá, Francia, Alemania, Irlanda, Reino Unido, Austria, Bélgica, Italia, Luxemburgo, Países Bajos, Portugal, Andorra, Islandia, Noruega; México "anunciado" (oct-2025, lanzamiento no confirmado). **Colombia no aparece en lo que leí → NO VERIFICADO** (consultar la página de Apple de la región). | No competir con esto: en zonas sin cobertura, la guía correcta para un iPhone elegible es el satélite de Apple, no la web. | https://support.apple.com/en-euro/101573 · https://www.macrumors.com/2025/10/10/apple-satellite-features-which-countries/ |
| **Línea 123 (Colombia)** | Número único nacional de emergencias (regulador CRC lo atribuye). Cobertura efectiva varía por ciudad (guías comerciales: "Bogotá y grandes ciudades, en expansión" — fuente de baja calidad). En Bogotá, 112/119/125/127 se redirigen al 123. **El operador de Bogotá declara no poder acceder a la ubicación ni a la cámara del celular.** ~70 % de ~22.000 llamadas diarias en Bogotá serían improcedentes (nota oficial). SMS al 123: solo hay un comentario regulatorio de que el sistema "puede recibir y responder SMS"; servicio vivo **NO VERIFICADO**. | (a) La ubicación **no llega sola** al 123 en Bogotá → un Plus Code/dirección que la persona pueda **dictar** tiene valor real. (b) Cuidado: la tasa de llamadas improcedentes muestra que el abuso del 123 ya es un problema; no cargarlo con alertas basura. | https://bogota.gov.co/mi-ciudad/seguridad/la-linea-123-de-bogota-permitira-transmitir-en-vivo-emergencias · https://bogota.gov.co/en/node/249154 · https://colombiatramita.co/policia-seguridad/linea-123-colombia/ |

**Regla de no-duplicación (PROPUESTA):** Puente **no** reemplaza ELS/SOS del teléfono ni el 123. Primera pantalla = "¿Peligro de vida? Llama al 123" (`tel:`). Puente cubre lo que el 123 no cubre en una catástrofe masiva: **coordinar ayuda no-vital con organizaciones** (agua, refugio, medicinas, búsqueda de personas) y dejar un registro de ubicación para esos coordinadores.

---

## 2. Apps de pánico existentes y su crítica

- **Panic Button (Amnesty/iilab/Front Line/Engine Room):** retirada. Razones declaradas: falta de financiación, **falsos positivos cuando el teléfono detectaba pulsación del botón de encendido**, y falta de personal para atender a usuarios. Participantes del piloto reportaron no poder usarla **sin señal**. Fuentes: https://www.theengineroom.org/panic-button-retiring-the-app/ · https://www.amnesty.org/es/documents/act10/2133/2015/en/ (informe "Security is community").
- **Seguridad personal en general:** estudio de laboratorio CHI 2019 (30 participantes) halló beneficio potencial pero "se necesita más estudio" (https://unpaywall.org/10.1145%2F3290607.3312781). Las únicas "historias de éxito" que encontré son **anecdóticas** (un caso en Denver). Crítica documentada en campus: quejas por falsas alarmas en sistemas antiguos (https://www.campussafetymagazine.com/?p=128399).
- **Batería:** no encontré fuente específica sobre drenaje en apps de pánico → **NO VERIFICADO** (no afirmar nada sobre batería de competidores).
- **Test de respuesta de Noonlight vs 911 (CBS Philadelphia):** hay un reportaje pero **no leí el contenido** → no usarlo como evidencia hasta leerlo. https://www.cbsnews.com/philadelphia/news/testing-popular-safety-app-noonlights-response-time-compared-to-911
- **Lo que NO investigué (pendiente):** Ushahidi, Zello, Google Personal Safety, apps de Cruz Roja, ShakeAlert/SASMEX, el Cell Broadcast colombiano. "Investigar si ya hay algo parecido" queda **parcialmente cubierto** (ver informe de landscape, si existe, para la parte de plataformas de coordinación).

**Lecciones de diseño (PROPUESTA, derivadas de lo verificado):**
1. Disparo **solo por toque en pantalla** (nunca botón físico/sacudida).
2. Cancelación de 5 s tras enviar (no confirmación previa que estorbe).
3. Nunca prometer rescate ni tiempo.
4. Plan para "no hay nadie de turno" (kill-switch de copy) — la causa de muerte de Panic Button fue falta de gente, no de código.

---

## 3. Geolocation API web: qué da y qué no

| Tema | Hecho | Fuente |
|---|---|---|
| HTTPS | Solo en **contexto seguro**; requiere consentimiento del usuario; puede bloquearse con Permissions-Policy. | https://developer.mozilla.org/docs/Web/API/Geolocation/watchPosition |
| Garantía | La spec W3C es agnóstica de la fuente y **no garantiza** que la posición sea la real del dispositivo. La spec volvió a Candidate Recommendation en marzo-2026. | https://www.w3.org/TR/geolocation-api/ |
| `enableHighAccuracy`, `timeout`, `maximumAge`, `coords.accuracy` | Opciones de `getCurrentPosition/watchPosition`; `accuracy` es el radio de incertidumbre en metros (conocimiento de la spec; **no pude abrir MDN/W3C en esta ronda para citar el texto exacto → NO VERIFICADO textual**, validar al implementar). | — |
| **iOS Safari / PWA** | Reportes de desarrolladores (foros de Apple, WebKit Bugzilla): Safari re-pide permiso por sesión/día; en PWA instalada el prompt a veces no abre o el estado queda "denied" (reporte iOS 26); `permissions.query` devuelve `prompt` incluso tras conceder. **Evidencia = foros, no documentación oficial.** | https://developer.apple.com/forums/thread/775716 · https://developer.apple.com/forums/thread/804381 · https://developer.apple.com/forums/thread/694999 |
| **Segundo plano** | Una página web **no puede** seguir la ubicación en segundo plano/pantalla bloqueada. Solo foreground. (Consistente con que Wake Lock se libera al ocultar la página; ver §7.) | https://developer.chrome.com/docs/capabilities/web-apis/wake-lock |

**Implicaciones (PROPUESTA):**
- Pedir permiso **en contexto** (al tocar SOS), no al cargar; ofrecer además un paso opcional "prepara tu teléfono" en `/recursos` antes de la emergencia.
- `getCurrentPosition({enableHighAccuracy:true, timeout:10000, maximumAge:0})`; en paralelo `watchPosition` ≤20 s para quedarse con la **mejor** lectura (menor `accuracy`), y detener el watch (batería).
- **Siempre** plan B manual (selects país → departamento → municipio → referencia) — es el pedido del dueño y además la única vía si iOS niega o expira el permiso.
- **Tracking continuo = no.** Solo una foto de ubicación + opción "actualizar ubicación" mientras la pantalla está abierta. Decirlo en la UI.

### Umbrales de honestidad de precisión (PROPUESTA; no vienen de fuente)
| `accuracy` | Etiqueta | Qué hace la UI |
|---|---|---|
| ≤ 50 m | "Ubicación precisa" | muestra círculo ±N m y Plus Code completo |
| 50–500 m | "Ubicación aproximada" | círculo grande + pide confirmar con referencia |
| > 500 m o sin dato | "No pudimos ubicarte bien" | **no** presenta pin; abre selects de municipio/barrio; envía solo lo confirmado |
Nunca dibujar un pin puntual sin círculo. Al coordinador se le muestra el radio, no un punto.

---

## 4. Dictar ubicación por teléfono: Plus Codes vs what3words

- **Plus Codes / Open Location Code:** licencia **Apache 2.0**, uso comercial y no comercial permitido; códigos cortos (p. ej. `8FVC+2V`) requieren una **ubicación de referencia cercana** para decodificarse (el municipio ya seleccionado sirve). La librería no incluye geocodificación. https://maps.google.com/pluscodes/terms/ · https://github.com/google/open-location-code
- **what3words:** hay **plan gratuito** de conversión (un resultado menciona ~75.000 conversiones, **NO VERIFICADO**), plan para ONG/caridades y gratis para servicios de emergencia, pero con **licencia propietaria**, "fair use" y derecho de cambiar la API (acuerdo actualizado 18-abr-2025; texto completo **no leído**). https://what3words.com/api-licence-agreement/ · https://support.what3words.com/en/articles/1519554
- **Decisión (PROPUESTA):** **Plus Code como estándar** (se calcula 100 % en cliente, sin dependencia ni costo, sirve offline). what3words **no** en el camino crítico; solo si una organización aliada ya lo usa (aceptar como campo opcional de texto). Riesgo de dictado: confusiones de caracteres — el alfabeto OLC excluye vocales y letras ambiguas por diseño; mostrar el código en bloques grandes y ofrecer "léelo así: …" (deletreo).

---

## 5. Deep links y SMS de respaldo

- `tel:123` — sin problema en móviles (conocimiento general).
- `sms:` con `body`: RFC 5724 define `?body=` y `&` entre campos, pero **iOS se ha desviado** históricamente (`;` en iOS≤7, `&` en iOS≥8) y hay reportes de que el prellenado falla según versión/hilo existente; Android/Chrome también con reportes mixtos. Fuente: https://www.rfc-editor.org/rfc/rfc5724 · https://weblog.west-wind.com/posts/2013/Oct/09/Prefilling-an-SMS-on-Mobile-Devices-with-the-sms-Uri-Scheme . **Evidencia vieja → probar en dispositivos reales** (matriz iOS/Android) antes de prometerlo.
- **El usuario siempre tiene que pulsar "enviar"** en la app de mensajes; una web no puede enviar SMS sola. Copy honesto: "Se abrirá tu app de mensajes. Pulsa enviar."
- **Número destino:** **NO EXISTE hoy** un número/shortcode de Puente. Opciones: (a) número largo CO con proveedor SMS entrante (costo + registro; **NO VERIFICADO**: requisitos de CRC/operadores para short codes); (b) sin número propio: SMS/WhatsApp a **contacto de confianza** con texto + Plus Code + enlace de mapa (funciona hoy, cero infraestructura). **Recomendación:** lanzar con (b), planear (a) tras tener coordinadores.
- Formato del SMS (≤160 caracteres GSM-7, sin tildes para no pasar a UCS-2 y partirse): `SOS Puente. Estoy en 8FVC+2V (+-30m) Cali, Valle. Necesito ayuda. Tel: 3XXXXXXXXX`.

---

## 6. Cola offline y Background Sync (soporte real)

- **Background Sync (SyncManager):** **Safari iOS: NO soportado** (caniuse, versiones 3.2–26.5 sin soporte); solicitud abierta en WebKit desde 2019 sin implementación vista. https://caniuse.com/wf-background-sync · https://bugs.webkit.org/show_bug.cgi?id=201866 . Chrome/Edge Android sí lo soportan (conocimiento general; **Firefox: NO VERIFICADO**, asumir que no).
- Hoy el `manifest.ts` declara explícitamente **"Sin service worker: no se promete uso sin conexión"** (leído en el repo). Ofrecer SOS offline = **cambio nuevo y aditivo** (service worker), no modificación de lo existente; requiere decisión y pruebas E2E sin red.
- **Diseño (PROPUESTA):** 1) al tocar "Enviar": guardar en **IndexedDB** con `idempotencyKey` (UUID) y estado `en_cola`; 2) intentar `POST` inmediato; 3) reintentos con backoff mientras la app esté abierta y en eventos `online`/`visibilitychange`; 4) en Chromium, además registrar Background Sync como mejora progresiva; 5) a los **30 s sin éxito** mostrar el plan B (SMS/compartir/llamar). Servidor idempotente por clave (reenvíos no duplican casos).
- **Verdad de UI:** nunca mostrar "Enviado" hasta recibir el 201 del servidor. Estados distintos: "Guardado en tu teléfono, aún no enviado" vs "Recibido por Puente".

## 7. Web Push y Wake Lock

- **Web Push iOS:** desde iOS/iPadOS 16.4, **solo en web apps instaladas en la pantalla de inicio** (con manifest), y el permiso debe pedirse por gesto del usuario; Safari normal no puede. https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados (leído vía resultados secundarios, URL con sufijo raro en la búsqueda: validar). Implicación: **no depender de push** para confirmar al usuario; la confirmación primaria es la propia pantalla + la página `/seguimiento/[token]` ya existente. Push = mejora para quien instaló la PWA.
- **Wake Lock:** soportado en todos los navegadores principales desde 2024 (Safari 16.4 con fallas en web apps de pantalla de inicio; iOS completo desde 18.4 según caniuse). **Se libera al ocultar la página**; hay que re-solicitarlo en `visibilitychange`; el navegador puede rechazarlo (batería baja). https://developer.chrome.com/docs/capabilities/web-apis/wake-lock · https://caniuse.com/mdn-api_wakelock . **Uso (PROPUESTA):** solo mientras la pantalla SOS está activa tras enviar (para que el usuario vea el estado y pueda dictar el código); liberar al cerrar; no es una promesa.
- **Consejo de batería (PROPUESTA):** al enviar, sugerir "baja el brillo y activa ahorro de energía".

---

## 8. Prevención de abuso sin bloquear a víctimas reales (STRIDE resumido)

| Amenaza | Riesgo | Control (PROPUESTA) |
|---|---|---|
| **Spoofing** de ubicación/identidad (bromas, ubicar a un tercero) | Alto | Alerta sin verificar por defecto (`NO_VERIFICADO`, ya existe el concepto en DEUDA.md); el humano confirma llamando; **la ubicación de un reporte de tercero NO es la de la víctima** (ya anotado en `docs/DEUDA.md`). Si la persona reporta por otra, el flujo es distinto ("Avisar por otra persona") y sin Plus Code del reportante como si fuera de la víctima. |
| **DoS / inundación** | Alto en catástrofe real y en ataque | Rate-limit por IP+dispositivo ya existe en Postgres (`ratelimit-pg.ts`): para SOS usar **límite alto de ráfaga + colapso de duplicados** (mismo teléfono/mismo Plus Code ±100 m en 10 min = una alerta, con contador). **Nunca CAPTCHA** (bloquea a una víctima estresada; también es regla de seguridad no evadirlo con automatización). Cuota global y alarma al equipo si se dispara. |
| **Info disclosure** (ubicación precisa) | Crítico | Cifrado PII AES-GCM ya existente; ubicación precisa **nunca** en el mapa público (el mapa usa agregados con k-anonimato K=5; mantener, y **excluir SOS del mapa público**); reveal solo con el contrato `core/privacy` + auditoría. |
| **Repudiation** | Medio | Log de quién abrió/reveló cada SOS (ya hay auditoría de reveal; extender). |
| **Elevación** | Medio | Solo roles de coordinación ven la cola SOS; orgs ven solo lo reasignado vía el relay mediado. |
| **Falsa sensación de seguridad** (riesgo de producto, no técnico) | **El más grave** | Copy §10, kill-switch cuando no hay turno, test E2E que **falle el build si el texto de "no reemplaza al 123" desaparece** (invariante frágil = test, REGLA #9). |
| **Disparo accidental** | Alto (lección Amnesty) | Solo táctil en pantalla, 2 pasos, cancelar 5 s, "fue un error" notifica al coordinador para no gastar recursos. |

Puntaje de riesgo servidor (señales, **no bloqueo**): ubicación fuera de la región activa del incidente; mismo dispositivo >N alertas/día; sin teléfono verificable; coordenadas con accuracy extremo; ráfagas desde una IP. Sirve solo para **ordenar la cola**, nunca para descartar.

---

## 9. Modelo operativo real: quién recibe un SOS y qué se promete

**Hoy (verificado en el repo y docs):** `docs/OPERACION.md` §5 punto 3 dice que sin coordinadores reales "la app frustra a quien pide ayuda". WhatsApp (F7) no está activo. Modo `demo`. **Nadie atiende alertas hoy.** Esto bloquea publicar un SOS real, y debe decirse así al dueño.

**Lo que NO existe todavía (lista explícita):**
- Coordinadores humanos con turno 24/7 (o al menos en ventana de catástrofe declarada).
- Acuerdos escritos con organizaciones por zona (Cruz Roja, Defensa Civil, bomberos voluntarios, juntas, alcaldías) — **ninguna ha aceptado nada**; no afirmar convenios.
- Canal de SMS/WhatsApp entrante.
- Protocolo de escalamiento al 123 / UNGRD, y quién llama.
- DPA, aviso de privacidad y política de retención para ubicación precisa; revisión legal.
- Pruebas en dispositivos iOS/Android reales de geolocalización y `sms:`.

**Modelo propuesto (PROPUESTA, por niveles; cada nivel solo se activa si existe de verdad):**
1. **Nivel 0 — siempre:** "Llama al 123" + "Comparte tu ubicación con alguien de confianza" + Plus Code para dictar. Funciona **sin** Puente atendiendo. Este nivel es lo único que se puede lanzar sin personas.
2. **Nivel 1 — coordinador de turno:** el SOS entra a una **cola prioritaria** en `/panel` (nueva vista; no toca las existentes). Meta interna (no promesa pública): primer contacto humano ≤ X min, a definir con el equipo real. El coordinador **llama a la persona**, confirma, y decide: (a) pedirle llamar al 123, (b) **llamar al 123 en su nombre** si ella lo autoriza y está incapacitada (ahí sí aplica el art. 6 b de la Ley 1581, validar con abogado), (c) reasignar a una organización por el relay mediado ya existente.
3. **Nivel 2 — organizaciones por zona:** reciben el caso **ya verificado** y solo con el dato mínimo; sin acceso a la ubicación exacta hasta reclamar (contrato `reveal` existente).
- **Interruptor de turno (PROPUESTA clave):** estado global `SOS_ATENCION = {ACTIVA | SIN_TURNO}`. Con `SIN_TURNO`, la pantalla cambia: 123 primero y compartir con contacto; el envío a Puente se ofrece como "dejar aviso, lo verá un coordinador cuando haya turno" — **sin** palabras como "ayuda en camino".
- **Qué se promete (copy):** "Tu aviso llega a un coordinador de Puente. **No es una llamada de emergencia y no podemos garantizar respuesta.** Si estás en peligro, llama al 123." Y **nada más**.

---

## 10. UX bajo estrés (ux-senior) — principios

- ≤ **2 toques** hasta enviado: (1) botón SOS siempre visible (barra inferior, todas las pantallas); (2) "ENVIAR MI UBICACIÓN" tras la pantalla de 123. Cancelable 5 s.
- Tipografía grande (≥ 20 px cuerpo, botones ≥ 64 px), contraste AA mínimo (idealmente AAA para los 2 CTAs), **iconos + una frase corta**, una acción por pantalla, sin teclear salvo teléfono (opcional) — selects para país/departamento/municipio (ya pedido por el dueño).
- Accesibilidad cognitiva: sin jerga ("coordenadas", "geolocalización"), frases de ≤ 8 palabras, verbos imperativos, un solo color de alerta; no depender del color (icono+texto); `aria-live="assertive"` en cambios de estado; compatible con lector de pantalla; haptic/vibración corta al enviar (`navigator.vibrate`, no en iOS: NO VERIFICADO).
- Idioma: es-CO por defecto; el número de emergencia depende del **país** (por eso el selector de país primero: 123 CO, 911 US/MX, 112 UE…). **Tabla de números por país = trabajo pendiente** y es dato que debe verificarse país por país (NO VERIFICADO aquí).
- Sin animaciones que retrasen; 1 s máximo hasta ver el estado.

---

## 11. ESPECIFICACIÓN PROPUESTA DEL FLUJO SOS

### 11.1 Entrada
Botón fijo "SOS" (rojo, icono + palabra) en el layout público. Ruta `/sos` (también accesible sin JS pesado: HTML con enlaces `tel:`).

### 11.2 Pantallas y copy (es-CO)

**S1 — ¿Qué pasa?** (primer toque lleva aquí)
- Título: "¿Estás en peligro ahora?"
- Botón 1 (grande, rojo): "📞 Llamar al 123" → `tel:` (según país detectado/seleccionado).
- Botón 2: "Avisar a Puente mi ubicación".
- Texto pequeño fijo: "Puente no reemplaza la línea de emergencias."
- Si `SOS_ATENCION=SIN_TURNO`: botón 2 pasa a "Dejar aviso (lo verá un coordinador)" y se añade "Compartir con alguien de confianza".

**S2 — Obteniendo ubicación** (tras tocar Botón 2; aquí el navegador pide permiso)
- "Buscando tu ubicación…" + barra de progreso + botón "Elegir lugar yo mismo" (→ S2b) visible desde el segundo 0.
- Timeout 10 s → pasa a S3 con lo mejor obtenido o a S2b.

**S2b — Elegir lugar (plan B, sin teclear)**
- Selects en cascada: País → Departamento/Estado/Condado → Municipio → "Barrio o vereda" (si hay catálogo; si no, opcional corto) + chips de referencia ("Casa", "Albergue", "Vía", "Colegio", "Otro").
- Copy: "Elige dónde estás. Puedes ajustar después."

**S3 — Confirmar y enviar** (segundo toque efectivo)
- Muestra: mapa pequeño con **círculo** de ±N m + etiqueta de precisión (§3) + "Tu código: **8FVC+2V**" (deletreable).
- Campos opcionales con selects/chips: "¿Cuántas personas?" (1,2,3,4,5+), "¿Alguien herido?" (Sí/No), teléfono (input numérico, con "Sin teléfono" como opción).
- Aviso de consentimiento (una frase, en el botón): botón "ENVIAR MI UBICACIÓN" + debajo: "Al enviar, autorizas que Puente use tu ubicación **solo para coordinar tu ayuda**. La borramos al cerrar tu caso. [Ver detalles]". (Redacción final = abogado.)
- "No es una llamada de emergencia. Si puedes, llama al 123."

**S4 — Enviado con cuenta atrás de cancelación**
- "Enviando en 5 s…" con botón grande "Cancelar" (si cancela: "Cancelado. No se envió nada.").

**S5 — Estado** (se mantiene con Wake Lock)
- Estados (máquina §11.3). Copy por estado:
  - `EN_COLA_LOCAL`: "Guardado en tu teléfono. **Aún no se envió.** Reintentando… Mientras tanto: [Llamar al 123] [Enviar por mensaje]".
  - `ENVIADO`: "Puente recibió tu aviso." (solo tras 201).
  - `VISTO_POR_COORDINADOR` (ack humano): "Un coordinador vio tu aviso."
  - `CONTACTO_INTENTADO`: "Te intentaron llamar. Contesta si puedes."
  - `REASIGNADO`: "Pasamos tu caso a una organización de tu zona."
  - `CERRADO`: "Tu caso se cerró. Borramos tu ubicación exacta." 
  - **Prohibidos:** "ayuda en camino", "llegarán en X minutos", "estás a salvo".
- Enlace persistente `/seguimiento/[token]` (ya existe) y botón "Actualizar mi ubicación".

### 11.3 Máquina de estados (servidor; cliente espeja)
`BORRADOR(cliente) → EN_COLA_LOCAL → ENVIADO → VISTO_POR_COORDINADOR → CONTACTO_INTENTADO → {REASIGNADO | ESCALADO_123 | CERRADO}`; transiciones laterales: `CANCELADO` (≤5 s), `DUPLICADO` (colapsado), `MARCADO_FALSA_ALARMA` (solo humano; el usuario ve "cerrado", sin acusación). Ningún estado es automático desde `ENVIADO` hasta `VISTO…`: **solo un humano lo mueve**.

### 11.4 Fallos y respuesta de UI
| Fallo | Respuesta |
|---|---|
| Permiso denegado | S2b directo + "Puedes activar la ubicación en Ajustes" (sin culpar) |
| iOS vuelve a pedir permiso / PWA sin prompt | S2b; mantener ruta manual siempre visible |
| Timeout / baja precisión | S3 con etiqueta "aproximada" y selects de confirmación |
| Sin red | `EN_COLA_LOCAL` + plan B (SMS/compartir/123); reintentos mientras abierta |
| Servidor 5xx / SIN_TURNO | Aviso guardado; mensaje de §9; no "enviado" |
| Rate-limit (429) | No mostrar error de "demasiados intentos" a una víctima: aceptar y encolar; mostrar "ya recibimos tu aviso" si es duplicado |
| Cierre de la app | Al reabrir, recuperar de IndexedDB y retomar |

### 11.5 Datos y privacidad (a revisar por abogado; NO es asesoría jurídica)
- Base de licitud: **autorización expresa** en el acto de enviar (Ley 1581 art. 5-6). La excepción art. 6 b "interés vital" (verificada: aplica cuando el titular está física o jurídicamente incapacitado; la autorización la da el representante) **no** cubre el caso general. Fuente: https://normograma.dian.gov.co/dian/compilacion/docs/ley_1581_2012.htm
- Ubicación como **no listada expresamente** como dato sensible (hallazgo de búsqueda; SIC sin guía de geolocalización encontrada) → **tratarla como sensible por prudencia**. Si hay usuarios en la UE/otros países: **GDPR u otras leyes locales NO VERIFICADO**; geofencing de activación por país con revisión legal por país antes de abrir.
- Minimización: guardar `lat/lng` redondeadas a lo necesario + `accuracy` + timestamp; **no** guardar historial de posiciones del `watchPosition` (solo la mejor); IP no se persiste con la alerta.
- Retención (PROPUESTA): coordenada exacta se purga al cerrar el caso o máx. **7 días** tras última actividad (reusar `caducaPiiAt` + cron de purga existentes); el agregado sin PII puede quedar.
- Acceso: cifrado en reposo (AES-GCM existente), vista solo para coordinación, auditoría de cada reveal.
- **Cambio de schema** (nueva `ViaIntake`/urgencia `SOS` y campos de precisión) = **T2** (DB) → pasa por `/sdd`, aditivo (no borra nada).

### 11.6 Pruebas mínimas (invariantes que deben ser build roja)
1. La pantalla S1 siempre contiene "Llamar al 123" **antes** de cualquier acción de Puente.
2. El copy "no reemplaza" y "no garantizamos respuesta" siempre presentes.
3. Ningún estado muestra "ayuda en camino".
4. Sin red: el payload se persiste y se reenvía con la misma `idempotencyKey`.
5. SOS no aparece en `/mapa` público.
6. Accuracy >500 m nunca renderiza un pin sin círculo.
7. E2E en iOS Safari + PWA y Android Chrome con permiso denegado/expirado.

---

## 12. Decisiones pendientes para Cristian

- **P1 (alto):** ¿Se publica SOS real sin coordinadores? Mi lectura: **no**; lanzar Nivel 0 (123 + compartir + Plus Code) ya, Nivel 1 cuando haya personas. Esto **reduce el alcance deseado** si se interpretaba como "botón de rescate": es una decisión de producto, no la tomo yo.
- **P2:** Añadir service worker (hoy el manifest dice que no hay). Es **aditivo**, pero cambia la promesa documentada de la PWA → decisión explícita.
- **P3:** Número de SMS entrante / WhatsApp (costos, proveedor, registro).
- **P4:** Plazo de retención y texto de consentimiento (abogado).
- **P5:** Alcance internacional: ¿se activan números de emergencia y selects de otros países ya, sin abogado local por país?

## 13. Oportunidades de mejora / honestidad sobre esta investigación
- Calidad: lo verificado con fuente primaria es sólido en Plus Codes, caniuse (Background Sync), Wake Lock, Web Push iOS (vía secundaria), Ley 1581 art. 6 b, Panic Button. **Débil:** estado de ELS/Apple en Colombia, SMS al 123, requisitos de short code, comportamiento exacto de `sms:` en iOS actual, tabla de números por país, estudios de efectividad (solo anécdotas + un estudio de 30 personas).
- Siguiente paso de mayor valor: **prueba de campo de 2 horas** con iPhone y Android reales (permiso, accuracy en interior/exterior, `sms:`, PWA) y **entrevista con un operador de 123/Defensa Civil/Cruz Roja local** para saber qué dato necesitan *dictado* y si aceptarían recibir de Puente.
- Hoy la investigación no cubrió Cell Broadcast, SASMEX/alertas oficiales ni apps de coordinación (Ushahidi, Zello): conviene un paso aparte.

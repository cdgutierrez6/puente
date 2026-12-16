# 05 - Arquitectura WEB + APP offline-first para Puente

Fecha de consulta de todas las fuentes: 2026-12-15. Fase de solo lectura: no se tocó código.
Marca "NO VERIFICADO" = no pude confirmarlo con fuente primaria en esta pasada.
Skills aplicadas: arquitecto-senior, mobile-development:mobile-development (frontend-senior no se invocó: no hay código que escribir en esta fase).

## 0. Estado real del repo (leído)
- `src/app/manifest.ts`: PWA mínima instalable, comentario explícito "Sin service worker: no se promete uso sin conexión". Hoy NO hay offline.
- API pública ya existente: `POST /api/solicitudes` (rate-limit PG por IP, falla cerrado, `Idempotency-Key` 22-128 chars de la que se DERIVA el token de seguimiento), `/api/mapa`, `/api/municipios`, `/api/organizaciones`, `/api/seguimiento/[token]`, `/api/panel/{relay,revelar}`, `/api/salud`, `/api/cron/purga`. La idempotencia ya está; es la pieza clave para una cola offline.
- Auth: Auth.js v5 beta.32, JWT en cookie (10 h, no revocable; `docs/DEUDA.md` ya propone `tokenVersion`). Zod 3.25 en el borde.
- CSP: `connect-src 'self' + tiles`, `worker-src 'self' blob:`; `Permissions-Policy: geolocation=(self)`. Un service worker same-origin cabe sin abrir la CSP.
- Next 16.5.1. La guía oficial instalada (`node_modules/next/dist/docs/app/guides/progressive-web-apps.md`, lastUpdated 2026-11-23) lista Serwist como opción para offline con service worker y marca `useOffline` como experimental.

## 1. Comparativa de las 4 opciones (evidencia 2026)

| Criterio | PWA (Serwist) | Capacitor sobre la web | Expo / React Native | TWA (Bubblewrap) |
|---|---|---|---|---|
| Código compartido con web | 100 % | ~100 % (misma web en WebView) | Solo lógica TS (zod, cliente API); UI se reescribe | 100 % |
| Offline | Service worker + IndexedDB; limitado en iOS | Igual que PWA + plugins nativos (SQLite, red) | El mejor control (SQLite, tareas) | Igual que la PWA (es Chrome) |
| Ubicación en segundo plano | Imposible/no fiable | Plugin comunitario, Android necesita servicio en primer plano | expo-location background (NO VERIFICADO en esta pasada) | No |
| Push | Android ok; iOS solo si está instalada (16.4+) | Nativo (FCM/APNs) | Nativo | Web Push de Chrome |
| Tiendas | No | Play + App Store | Play + App Store | Solo Play |
| Riesgo de rechazo iOS | n/a | Alto (4.2) | Bajo-medio | n/a |
| Coste/tiempo extra | Bajo | Medio | Alto (segundo front) | Muy bajo |

### 1.1 PWA con Serwist en Next 16
- Serwist tiene camino Turbopack propio: paquete `@serwist/turbopack` (+ `esbuild`, `serwist`), ruta `app/serwist/[path]/route.ts`, `app/sw.ts` con `defaultCache`, `SerwistProvider` que registra `/serwist/sw.js`. Serwist 10+ declara soporte para Next >= 15. Fuente: https://serwist.pages.dev/docs/next/turbo . Última release vista: serwist 9.5.12 (22-jul, año no mostrado en la página; pie 2026): https://github.com/serwist/serwist/releases . Contradicción: la doc dice "Serwist 10" y la página de releases muestra 9.5.12 -> hay que fijar versión en un spike antes de comprometer. Un tutorial (LogRocket, ene-2026) todavía usa `next build --webpack`; es terciario.
- Alternativa sin librería: service worker escrito a mano (la guía oficial de Next trae el patrón de push). Para el alcance de Puente (cachear shell + rutas críticas + outbox) es viable y reduce una dependencia; trade-off: se pierde precache automático. Decisión del spike, no de esta investigación.
- Lo que SÍ se puede garantizar offline (con la web ya cargada una vez): abrir la app, ver pantallas de SOS/solicitud/recursos/guía de qué hacer (contenido estático precacheado), capturar el reporte y la ubicación (si el GPS del teléfono funciona sin datos: el GPS no necesita internet; la tabla de municipios debe ir precacheada), guardar en cola local y mostrar "guardado, aún NO enviado".
- Lo que NO: el mapa vivo `/mapa` (k-anonimato exige datos frescos del servidor; tiles solo de la zona precacheada), el panel de coordinación, el relay en tiempo real.

### 1.2 Límites reales de iOS (PWA)
- Background Sync y Periodic Background Sync: no soportados en Safari iOS (caniuse, entradas "3.2 - 26.x: Not supported"): https://caniuse.com/wf-background-sync ; https://caniuse.com/wf-periodic-background-sync . Chrome Android sí desde v49: https://web-platform-dx.github.io/web-features-explorer/features/background-sync . Consecuencia: en iOS la cola solo se vacía con la app ABIERTA (evento `online`, `visibilitychange`, al abrir). Un SOS encolado con el iPhone en el bolsillo NO sale solo.
- Web Push en iOS: solo para web apps añadidas a la pantalla de inicio, iOS/iPadOS 16.4+, permiso solo tras gesto del usuario, sin cuenta Apple Developer: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ . Push silencioso/declarativo: NO VERIFICADO.
- Almacenamiento: WebKit impone tope de 7 días a almacenamiento escribible por script (IndexedDB, SW registrations) en Safari sin interacción; las web apps de pantalla de inicio llevan contador propio, pero la excepción es parcial e inconsistente según bugs de WebKit: https://bugs.webkit.org/show_bug.cgi?id=237350 ; https://webkit.org/?p=14403 . Implicación: la cola offline no debe ser el único lugar donde viva un reporte; mostrar al usuario el recibo y avisar "ábrela para enviar".
- Geolocalización en segundo plano en una PWA: no encontré fuente que la soporte; tratar como NO disponible. Solo `watchPosition` en primer plano y pantalla encendida (Wake Lock: NO VERIFICADO).

### 1.3 Capacitor
- Su propia doc advierte que no existen servicios en segundo plano persistentes garantizados en móviles: https://capacitorjs.com/docs/apis/background-runner . Plugin comunitario de geolocalización en segundo plano: en Android muestra notificación permanente (servicio en primer plano), y su tabla de compatibilidad solo llegaba a Capacitor 6 en lo que vi: https://github.com/capacitor-community/background-geolocation . Alternativa de pago (Transistorsoft, licencia). Compatibilidad con Capacitor actual: NO VERIFICADO.
- Riesgo App Store: guideline 4.2 "should include features, content, and UI that elevate it beyond a repackaged website": https://developer.apple.com/app-store/review/guidelines/ . Un WebView de la web sin funciones nativas (push, ubicación nativa, cola SQLite) invita al rechazo.

### 1.4 Expo / React Native
- SDK 55 (RN 0.83.2, React 19.2) solo corre en Nueva Arquitectura: https://expo.dev/changelog/sdk-55 . No hay problema técnico, el problema es de coste: segunda UI (React Native no reutiliza Tailwind/DOM/MapLibre web), segundo ciclo de QA, el equipo es de una persona. Compartir se limita a paquetes TS (esquemas zod, cliente de API generado, i18n, listas de países/municipios). Costes EAS: NO VERIFICADO.

### 1.5 TWA / Bubblewrap (solo Android)
- Es la PWA empaquetada para Play. No añade capacidades nuevas (sigue siendo Chrome). Valor: presencia en Play Store y confianza. Bubblewrap/Digital Asset Links: no verificado en esta pasada.
- Cuenta personal de Play creada tras 13-nov-2023: closed test con al menos 12 testers durante 14 días continuos antes de producción; las pruebas internas/abiertas no cuentan: https://support.google.com/googleplay/android-developer/answer/14151465 . Una cuenta de organización estaría exenta según fuentes secundarias (requiere D-U-N-S, hasta 30 días): NO VERIFICADO en la fuente primaria.

## 2. Políticas de tienda que cambian el diseño (hallazgo crítico)
1. **Apple 5.1.5**: "Location-based APIs shouldn't be used to provide emergency services..." (cita corta, https://developer.apple.com/app-store/review/guidelines/ ). Una app iOS que se presente como "botón de pánico que despacha ayuda con tu ubicación" choca de frente. Encuadre defendible: "compartir mi ubicación y mi situación con coordinadores/organizaciones y llamar al número de emergencia local", nunca "servicio de emergencia". Aun así el resultado de la revisión es incierto.
2. **Apple 1.7**: apps para reportar actividad criminal deben involucrar a la policía local. Puente no es eso, pero conviene no mezclar el lenguaje.
3. **Apple 4.5.4**: las notificaciones push no pueden ser necesarias para que la app funcione ni llevar datos sensibles -> el contenido del push de un caso debe ser genérico ("Tienes un mensaje en Puente").
4. **Apple 5.1.1/5.1.5**: consentimiento y pedir solo lo relevante.
5. **Google Play, ubicación en segundo plano**: solo si es función central; exige formulario de declaración, video y aviso destacado en la app: https://support.google.com/googleplay/android-developer/answer/9799150 . Guía de 2020 de Google dijo que una app de alertas de emergencia con función central y explicación clara tiene "caso fuerte" (https://android-developers.googleblog.com/2020/02/safer-location-access.html), pero es guía vieja. Nuevo: desde 27-ene-2027 las apps con ACCESS_FINE_LOCATION deben declarar en Play Console por qué no basta la ubicación aproximada o el botón de ubicación: https://support.google.com/googleplay/android-developer/answer/18100766 .
6. **SMS en Android**: los permisos de SMS/llamadas solo para apps que sean el manejador predeterminado de SMS/Teléfono/Asistente; excepciones caso a caso: https://support.google.com/googleplay/android-developer/answer/9047303 . No encontré excepción para emergencias. Por tanto la app NO puede enviar SMS en silencio.
7. Costes: Apple Developer Program 99 USD/año (https://developer.apple.com/programs/whats-included/); Google Play 25 USD únicos (fuentes secundarias, p. ej. https://splitmetrics.com/blog/google-play-apple-app-store-fees/). Plazo de revisión de Apple/Google: NO VERIFICADO (estimar días a semanas, incluir iteración por rechazo).

## 3. SMS y canales de respaldo (qué es honesto prometer)
- Respaldo por SMS = abrir el compositor del teléfono con el mensaje ya redactado (enlace `sms:` a un número de Puente/coordinador) y que la PERSONA toque enviar. Funciona con cobertura de voz/SMS sin datos. Comportamiento exacto de `sms:` en cada SO: NO VERIFICADO con fuente en esta pasada, probar en dispositivos.
- Recibir SMS en el servidor exige una pasarela (Twilio u otro proveedor, número local, coste por mensaje): NO VERIFICADO, decisión de producto aparte; es un servicio que hoy NO existe.
- Orden en pantalla SOS (do-no-harm): 1) "Llama a la línea de emergencias de tu país" (número desde la tabla por país, no tipeado), 2) "Enviar mi ubicación a Puente" (online -> API; offline -> cola + opción SMS/compartir), 3) texto fijo: "Puente no reemplaza a las líneas de emergencia y no garantiza respuesta".
- `navigator.share` / WhatsApp con enlace de ubicación como canal adicional elegido por el usuario (hacia sus contactos, no a Puente): válido y barato.

## 4. CONTRATO ÚNICO DE API (OpenAPI 3.1)
Principio: la web (Server Components, formularios) y la app consumen las MISMAS rutas `/api/v1/*`. Una sola fuente de verdad: los esquemas zod existentes (`core/intake/schema`, etc.) generan el OpenAPI; el cliente TS se genera del OpenAPI; test de contrato en CI que falla si el handler y el spec divergen. (Generador concreto, p. ej. zod-openapi o zod-to-openapi con zod 3.25: NO VERIFICADO, evaluar en spike; ojo: zod 4 cambiaría la opción.)

- Versionado: prefijo `/api/v1`. Las rutas actuales (`/api/solicitudes`...) SE CONSERVAN (REGLA #6.0); `/api/v1/*` se añade como alias que delega en el mismo handler. Cambios compatibles (campos opcionales nuevos) no suben versión; rotura = `/v2` con ventana de convivencia >= 12 meses (las apps instaladas no se actualizan a la fuerza). Header `X-Puente-Client: web|android|ios/<ver>` y endpoint de "versión mínima soportada" para forzar actualización solo en seguridad.
- Recursos mínimos: `POST /v1/solicitudes` (existe), `POST /v1/sos` (nuevo: ubicación + consentimiento + nivel), `GET /v1/seguimiento/{token}`, `GET /v1/geo/paises`, `/v1/geo/paises/{iso}/divisiones`, `/v1/geo/.../municipios` (para los selects; la lista debe poder descargarse comprimida y cachearse para uso offline; fuente de datos geográfica pendiente en otro informe), `GET /v1/mapa`, `/v1/organizaciones`, `/v1/panel/*` (solo autenticado), `GET /v1/salud`.
- Idempotencia: `Idempotency-Key` OBLIGATORIA en toda escritura enviada desde la cola (hoy opcional). La app genera UUIDv4/ULID con >=22 chars al crear el reporte, NO al enviar; reintentos repiten la clave. Respuesta de reuso: devolver el mismo resultado (hoy existe `CLAVE_REUSADA` 409; para la cola conviene que el mismo cuerpo+misma clave devuelva 200 con el recibo original, 409 solo si el cuerpo difiere: cambio a diseñar y probar, no se toca ahora).
- Errores: `application/problem+json` (RFC 9457) con `codigo` estable (los códigos de `intake` ya existen). Sin PII en errores.
- Rate-limit: ya existe en Postgres, clave por IP. En móviles las IP son compartidas (CGNAT) y en un desastre muchas personas salen por la misma torre: clave compuesta IP + `X-Device-Id` aleatorio local, y presupuesto mayor para `/v1/sos` que para solicitudes normales, sin dejarlo abierto (anti-abuso/doxxing ya señalado en DEUDA). Responder `429` + `Retry-After`; la cola del cliente respeta el header con backoff exponencial y jitter. Headers `RateLimit-*` del borrador IETF: NO VERIFICADO el estado del estándar.
- Autenticación, tres planos:
  1. Víctima/ciudadano: SIN cuenta. Capacidad = token de seguimiento (ya existe, derivado de la clave de idempotencia). Sin cookies, sin riesgo CSRF; el token viaja por header/ruta.
  2. Panel/organizaciones en WEB: cookie Auth.js (httpOnly, SameSite, CSP) como hoy.
  3. Organizaciones/voluntarios en la APP: no reutilizar la cookie en un WebView ajeno. Access token corto (<=15 min) + refresh rotativo en Keychain/Keystore (expo-secure-store o equivalente), revocable en servidor. Esto REQUIERE resolver primero la deuda ya anotada: `tokenVersion` o sesiones en BD (docs/DEUDA.md). Hasta entonces la app nativa NO debe tener rol de panel; si es PWA/TWA se queda con la cookie web, que es más simple y es otra razón para ir PWA primero.
- OpenAPI describe también `securitySchemes` (cookie, bearer) y marca cuáles rutas son públicas, para que el test de invariantes (ya existe `sesion-panel.test.ts`) compare spec vs. guards.

## 5. Modelo de la cola offline (cliente, idéntico en web y app)
Outbox en IndexedDB: `{id, idempotencyKey, tipo, payload, creadoEn, intentos, estado: pendiente|enviando|enviado|fallido, recibo}`. Máquina de estados + reintento con backoff; vaciar en: evento `online`, al abrir, `visibilitychange`; Android/Chrome además `SyncManager` (progresivo). Recibo local visible siempre ("Guardado en tu teléfono, aún NO enviado"). Ubicación: precisión + timestamp + origen (GPS/manual) y bandera "manual por selects" como respaldo cuando no hay GPS (los selects país -> división -> municipio también funcionan offline si la lista está precacheada). Retención local corta y borrado al confirmar el envío; la ubicación precisa no se guarda en claro más tiempo del necesario (alinear con ADR de PII; cifrado local: NO VERIFICADO como necesidad, decidir con senior-security-auditor).

## 6. RECOMENDACIÓN y orden de entrega
Decisión recomendada (self-consistency, 3 enfoques): A) solo PWA, B) PWA + TWA en Play, C) PWA + app nativa Expo. Elijo **B ahora, C solo si la evidencia lo exige**.

1. **Contrato primero (1-2 semanas, sin riesgo):** `/api/v1` + OpenAPI generado + test de contrato + `Idempotency-Key` obligatoria en escritura + `/v1/geo/*` + `/v1/sos` en servidor. Sin esto web y app divergen. Bloquea todo lo demás.
2. **Modelo operativo del SOS (en paralelo, no es código):** quién atiende. Hoy NO existe nadie que atienda: no hay coordinadores 24/7 ni acuerdo con orgs por zona. Sin eso `/v1/sos` es un buzón. Hasta que exista, el botón debe decir lo que es: "Avisar a las organizaciones registradas en tu zona, sin garantía de respuesta; llama primero a emergencias". Si en una zona no hay organización activa, mostrarlo.
3. **PWA offline-first (2-4 semanas):** service worker (Serwist Turbopack tras spike de versión) con precache del shell, SOS/solicitud, recursos, listas geo; outbox; indicadores de estado; instalación guiada (iOS: "Compartir -> Añadir a pantalla de inicio"; sin `beforeinstallprompt` en iOS, la propia guía de Next lo avisa). Pruebas en dispositivos reales con modo avión y red 2G emulada.
4. **TWA Android en Play (1 semana de trabajo + 14 días de closed test si cuenta personal):** solo ubicación en primer plano; NO pedir `ACCESS_BACKGROUND_LOCATION`. Preparar declaración 2027 de ubicación precisa.
5. **iOS:** quedarse con la PWA instalada. App nativa en App Store solo tras (a) piloto con organizaciones reales y (b) consulta previa a App Review sobre 5.1.5; riesgo de rechazo alto. No gastar los 99 USD antes.
6. **Capacitor/Expo:** solo si el piloto demuestra necesidad medida (push fiable en iOS, GPS en segundo plano para voluntarios de campo). Para voluntarios con rol, Expo/Capacitor depende de resolver `tokenVersion`.

## 7. Qué NO se puede prometer (texto para producto/legal)
- Que una alerta SOS será atendida, ni el tiempo de respuesta, ni que llegue ayuda.
- Que un SOS enviado sin conexión salga solo: depende de que la persona recupere señal y, en iPhone, abra la app (sin Background Sync).
- Seguimiento continuo de la ubicación de una persona en iOS, ni en Android desde la PWA/TWA.
- Que la ubicación sea exacta (el GPS puede tardar o fallar bajo techo/edificios caídos).
- Que funcione sin haber abierto la app con conexión al menos una vez (el service worker tiene que instalarse antes).
- Que el almacenamiento local persista indefinidamente en iOS (tope de 7 días en parte de los casos).
- Envío de SMS automático desde el teléfono; el SMS lo envía la persona.
- Cobertura de tiles de mapa fuera de las zonas precacheadas.
- Aprobación de las tiendas ni plazos; Apple puede rechazar por 5.1.5.
- Que la app reemplace a la línea de emergencias (texto obligatorio en pantalla).

## 8. Riesgos y trabajo no hecho
- Datos: ubicación precisa = dato sensible (Ley 1581; GDPR si hay usuarios fuera). Consentimiento explícito antes del primer envío, minimización, retención corta, nunca pública (k-anonimato del mapa se mantiene).
- Abuso: SOS falsos/doxxing; el rate-limit por IP no basta, requiere verificación suave y revisión humana.
- Dependencias: Serwist (mantenedor único, versión por fijar), plugin de geolocalización comunitario (compatibilidad no verificada).
- No verifiqué: tiempos de revisión de tiendas, costes EAS, comportamiento de `sms:` por SO, Wake Lock en iOS, estado de Bubblewrap, cuenta de organización exenta del closed test. Marcados arriba.
- No leí `docs/OPERACION.md`, `PLAN.md`, `adr/*` a fondo en esta pasada (solo DEUDA y código de API/auth/CSP).

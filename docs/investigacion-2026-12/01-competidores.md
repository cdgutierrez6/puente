# 01 — Competidores y estado del arte (coordinación de ayuda en desastres)

Fecha de consulta de TODAS las fuentes: **2026-12-15**. Herramienta: WebSearch/WebFetch. Convención: **VERIFICADO** = leído en la fuente o devuelto por la búsqueda con URL; **NO VERIFICADO** = no se pudo confirmar. Esta fase es solo lectura; no se tocó código.

## 0. Hallazgo de contexto que cambia el encuadre

El 10-ago-2026, 07:34, un sismo Mw 7,4 (profundidad 103 km, epicentro San José del Palmar, Chocó) afectó 16 departamentos ([OPS sitrep 5](https://www.paho.org/es/documentos/informe-situacion-5-colombia-terremoto-agosto-2026-19-agosto-2026)). Balance UNGRD a dos meses: 335 fallecidos, 4.516 heridos, 103 desaparecidos, daños en 500 municipios de 16 departamentos ([Vanguardia, oct-2026](https://www.vanguardia.com/colombia/2026/10/10/terremoto-en-colombia-estas-son-las-cifras-de-muertos-heridos-y-viviendas-afectadas-tras-dos-meses/), vía búsqueda; la caída de desaparecidos de 426 a 103 no está explicada: NO VERIFICADO el motivo). Medicina Legal reportó 588 desaparecidos el 29-ago (misma búsqueda; cifras varían por fuente).

Consecuencias para Puente:
- Ya no es un tema hipotético en Colombia: **se improvisaron herramientas en días** (abajo) y eso es la competencia más relevante y más reciente.
- Telecomunicaciones: afectación de señal móvil de 46,1 % en siete departamentos ([RCN](https://www.noticiasrcn.com/colombia/senal-movil-en-colombia-46-esta-afectada-1049064)); conectividad IODA mínima de 38,67 % en Risaralda ([búsqueda; fuente IODA vía prensa](https://impactotic.co/tecnologia/sismo-colombia-conectividad-redes/)). **Una app que solo funciona con datos falla justo cuando se necesita** -> diseño offline-first obligatorio.
- Honestidad: no encontré evidencia de que 123 colapsara (no hay dato), ni de mapa colaborativo oficial.

## 1. Fichas por competidor

### 1.1 Herramientas de búsqueda de personas surgidas en el sismo CO 2026 (competencia directa, Colombia)
| Herramienta | Qué hace | Bien | Falla / riesgo | Licencia/modelo | Interoperar |
|---|---|---|---|---|---|
| **Colombia Te Busca** | Registro ciudadano de desaparecidos, "Tengo información", afiche imprimible, mapa ciudadano (ayuda, peligros, atrapados, mascotas, daños); reduce datos públicos al aparecer la persona ([Publimetro](https://www.publimetro.co/noticias/2026/08/10/colombia-te-busca-asi-funciona-la-pagina-web-para-localizar-personas-desaparecidas-tras-el-terremoto/)) | Rápida, ya existía antes del sismo, flujo claro | Operador no identificado en las fuentes (NO VERIFICADO quién); ciudadana, no oficial; fotos y datos públicos por diseño; ~4.746 registros/728 localizados en un corte ([búsqueda](https://www.enter.co/?p=585875), cifra de un solo reporte) | Sin licencia pública conocida (NO VERIFICADO) | Sin API conocida: NO VERIFICADO |
| **Encontrados.co** | Rescatista sube foto, reconocimiento facial contra reportes; integra Colombia Te Busca ([ITSitio](https://www.itsitio.com/co/inteligencia-artificial/encontrados-co-la-ia-que-ayuda-a-buscar-personas-tras-el-terremoto-en-colombia/)) | Ultraligera (HTML servidor, teléfonos viejos); código abierto en GitHub según el artículo | Creadores no identificados; **biometría facial = dato sensible (Ley 1581)**; solo 17 reencuentros al momento del artículo | Abierto (licencia NO VERIFICADA) | Posible vía repo público |
| **Asocapitales (terremoto-colombia)** | Mapa por ciudad de desaparecidos pendientes, búsqueda por nombre/código, mapa de centros de acopio, línea 300 761 6647; reportes al PMU ([Infobae](https://www.infobae.com/colombia/2026/08/12/asi-funciona-la-herramienta-de-asocapitales-para-ubicar-personas-desaparecidas-tras-el-terremoto-en-colombia/)) | Institucional, conectada al PMU; Ley 1581 declarada | **Pide cédula + foto + ubicación** (alto riesgo si se filtra); solo ciudades capitales | Propietaria/institucional | Ninguna conocida |
| **Cruz Roja Colombiana / IFRC** | Restablecimiento de contacto familiar, respuesta nacional, llamamiento de 25 M CHF ([IFRC](https://www.ifrc.org/es/press-release/terremoto-en-colombia-ifrc-lanza-llamamiento-25-millones-francos-suizos-mientras)) | Legitimidad, protocolo humanitario real (RFL) | Canal humano, no escala digital; no hay API pública conocida | Institucional | Es el aliado natural, no el competidor |
| **Registro Nacional de Desaparecidos (Medicina Legal, SIRDEC)** | Fuente oficial de desaparecidos ([mencionado en Publimetro](https://www.publimetro.co/noticias/2026/08/10/colombia-te-busca-asi-funciona-la-pagina-web-para-localizar-personas-desaparecidas-tras-el-terremoto/)) | Autoridad | Consulta pública, sin flujo de coordinación | Estatal | Solo consulta |

Lección: en 24 h el ecosistema produjo **3 herramientas de "buscar personas"** fragmentadas. El hueco **no** es "otro buscador de desaparecidos".

### 1.2 Plataformas globales de crisis
| Herramienta | Qué hace | Bien | Falla | Licencia / modelo | Interoperar |
|---|---|---|---|---|---|
| **Ushahidi** | Mapeo de reportes crowdsourced (SMS, web, app) | 2.000+ despliegues en 140+ países ([DPG](https://www.digitalpublicgoods.net/r/ushahidi)); AGPL-3.0 ([repo](https://github.com/ushahidi/platform)); Digital Public Good | Hoy se vende como servicio de pago ([TechRadar](https://www.techradar.com/news/ushahidi-the-crisis-cartographer)); PHP legado, cliente aparte; el repo no muestra releases y las pruebas están "WIP" (señal de mantenimiento débil, **NO VERIFICADO** su actividad real) | AGPL-3.0 (copyleft de red: obliga a publicar derivados) | Importar/exportar reportes; AGPL desaconseja incrustar su código en Puente |
| **Sahana Eden** | Framework de gestión de emergencias (personas, albergues, inventario, voluntarios) | MIT ([OSGeo](https://live-archive.osgeo.org/4.5/ja/overview/sahana_overview.html)); muy completo | Python/web2py de otra era, 15.213 commits, 41 estrellas, sin releases ([repo](https://github.com/sahana/eden)); UX densa para voluntarios; despliegue pesado | MIT, Sahana Software Foundation | Referencia de **modelo de datos**; reutilizar ideas, no código |
| **Crisis Cleanup** | Órdenes de trabajo de limpieza post-desastre, orgs reclamam casos | Modelo "la organización es la puerta de entrada" (voluntarios deben afiliarse a org registrada, VOAD/gobierno) ([ayuda](https://crisiscleanup.zendesk.com/hc/en-us/articles/200603007)); reduce duplicación | Pensado para EE. UU. (VOAD); repo v1 retirado el 2020-03-27, sucesor Python/Vue en otro repo ([GitHub](https://github.com/CrisisCleanup/crisiscleanup-2)); licencia del repo NO VERIFICADA | Sin fines de lucro | **Es el modelo operativo más cercano a Puente**; no hay integración técnica prevista |
| **Google Person Finder** | Registro de personas por crisis | Código abierto; cualquiera puede levantar su instancia | Google lo activa y **desmonta crisis por crisis, borrando datos** ([ayuda](https://support.google.com/personfinder/answer/1725651?hl=en)); si hoy está activo para nuevos desastres: **NO VERIFICADO**; no se activó (que yo encuentre) en el sismo CO 2026 | Apache-2.0 (NO VERIFICADO en esta consulta) | Su formato **PFIF** es el estándar de intercambio de personas: **NO VERIFICADO aquí**, a revisar |
| **Meta Safety Check / Crisis Response** | "Estoy a salvo", Community Help, recaudación | Alcance masivo | No hallé fuentes 2025-26; solo 2017 ([Meta](https://about.fb.com/news/2017/09/a-new-center-for-crisis-response-on-facebook/)). **Estado actual: NO VERIFICADO** | Propietario | Ninguna |
| **Zello** | Walkie-talkie sobre datos (Cajun Navy en Harvey/Irma/Ian) | Funciona con 2G; 6 M de descargas antes de Irma ([TechCrunch](https://techcrunch.com/2017/09/10/zello-tops-us-app-store-as-the-walkie-talkie-for-hurricane-volunteers)) | **Requiere internet**, no es radio real ([AppleInsider](https://appleinsider.com/articles/17/09/06/psa-zello-app-for-iphone-is-not-an-actual-walkie-talkie-still-needs-internet-connectivity-to-work)); Zello mismo dice que no es herramienta de rescate | Propietario | Ninguna; las orgs ya lo usan: Puente puede decir "canal Zello" en un perfil |
| **Bridgefy / mesh** | Mensajería offline Bluetooth | Funciona sin red | Auditorías: rompibles, desanonimizable, sin autenticación criptográfica; el parche con libsignal no bastó ([USENIX 2022](https://www.usenix.org/conference/usenixsecurity22/presentation/albrecht)); diseñada para desastres pero "inadecuada para escenarios de amenaza" | Propietario | **No integrar**; ni prometer mesh en Fase 1 |
| **HOT (Humanitarian OSM Team) / Tasking Manager** | Mapeo remoto de daños/vías sobre OSM | BSD-2-Clause ([DPG](https://www.digitalpublicgoods.net/r/hot-tasking-manager)); 235 organizaciones; mejor base cartográfica | No coordina personas ni casos; requiere activación y mapeadores | Abierto | **Sí**: usar OSM/tiles; vincular zonas dañadas |
| **KoboToolbox / ODK** | Formularios offline, evaluación de daños y necesidades | BSD-2 (Kobo, [fuente](https://kobotoolbox.org/about-us/software), vía búsqueda); estándar de campo; funciona sin red | Para ONG con técnicos, no para ciudadanos | Abierto | **Sí**: exportar/importar evaluaciones EDAN; estándar de facto en ONG |
| **Verificado 19S (México 2017)** | ~250 voluntarios verificaron y mapearon daños, acopios, refugios ([Poynter](https://poynter.org/tech-tools/2017/after-mexico-citys-earthquake-this-site-is-crowdsourcing-to-map-emergency-resources)) | **La lección clave: verificación humana > volumen de reportes** | Dependía de Google Maps/Cloud; código abierto NO confirmado; fue ad-hoc y se desmovilizó | Voluntario | Modelo de proceso, no de código |

### 1.3 Alertas y apps oficiales (no competidores: son aguas arriba)
- **Android Earthquake Alerts**: expansión a 200+ regiones anunciada el 2026-10-15 (de 98) ([Google](https://blog.google/products-and-platforms/platforms/android/android-earthquake-alerts-expansion-2026/)); el artículo **no menciona Colombia** (el servicio existía antes, ver [Infobae](https://www.infobae.com/tecno/2026/08/10/por-que-no-aparecio-la-alerta-de-sismos-en-mi-celular-android-en-el-terromoto-en-colombia/): exige Android 9+, ajustes, no iPhone). Google desactivó el sistema en **Brasil** tras una falsa alarma en feb-2025 ([Android Central](https://www.androidcentral.com/apps-software/google-shuts-down-its-earthquake-alerts-in-brazil-after-a-warning-failure)). Riesgo: depender de un tercero que puede apagarse.
- **Cell Broadcast en Colombia**: **no existe un sistema nacional único** hoy; hay proyecto de ley del SNAST (senadora María Lucía Villalba, nota del 19-ago-2026) ([RCN](https://www.noticiasrcn.com/economia/alerta-sismica-colombia-celulares-tv-sistema-1051876)); la Res. 6141/2021 ya preveía CBS y operadores dicen que los terminales no traen la función activa de fábrica ([CRC, comentarios](https://www.crcom.gov.co/system/files/Proyectos%20Comentarios/2000-41-7-6/Comentarios/comcel-2000-41-7-6021025.pdf); vía búsqueda). La Res. CRC 8030/2025 menciona un "Agregador de Alertas" ([normograma](https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_crc_8030_2025.htm)). **Esto es una puerta: si el Agregador/CBS emite CAP, Puente puede consumirlo** (NO VERIFICADO que lo haga).
- **UNGRD "Yo Reporto"**: app oficial para reportar emergencias, atendida 24/7 por ~25 personas (cifra antigua) ([Occidente / Contexto Ganadero, vía búsqueda](https://www.contextoganadero.com/regiones/la-sequia-emergencia-que-mas-reportan-colombianos-por-app-de-la-ungrd)); línea nacional 018000 113 200. Es reporte unidireccional, no coordina oferta de ayuda (inferencia mía).
- **SIATA / SGC / ECU 911**: no verifiqué (SIATA y SGC: NO VERIFICADO sus apps; ECU 911: NO VERIFICADO). Línea 123 de Bogotá sí existe con geolocalización por SMS/WhatsApp y videollamada ([Bogotá](https://bogota.gov.co/servicios/linea-123)); su alcance nacional **NO VERIFICADO**.
- **FEMA / Cruz Roja Emergency**: alertas NWS/IPAWS y mapa de albergues, solo útiles en EE. UU.; FEMA declara que no usa GPS para rastrear ubicación exacta ([FEMA](https://www.fema.gov/about/news-multimedia/mobile-products)). Dato útil para el botón de pánico: **ni FEMA ni Cruz Roja ofrecen botón SOS que entregue ubicación a un coordinador**.
- **MinTIC**: activó Plan de Contingencia y recibió oferta de la Liga Colombiana de Radioaficionados ([MinTIC](https://mintic.gov.co/portal/inicio/Sala-de-prensa/Noticias/440314:Ministerio-TIC-y-radioaficionados-de-Colombia-unidos-para-apoyar-y-comunicar-a-todas-las-victimas-del-terremoto)). Radioaficionados = canal real offline, aliado para el modelo operativo.

### 1.4 Estándares de interoperabilidad
- **CAP 1.2 (OASIS, jul-2010, ITU-T X.1303bis)**: formato XML de alertas ([OASIS](https://docs.oasis-open.org/emergency/cap/v1.2/CAP-v1.2.html)). Puente debería **consumir** CAP (ingesta de alertas oficiales) y, a futuro, **emitir** CAP para sus avisos de zona. Perfiles nacionales existen (IPAWS, CAP-CP); el colombiano: NO VERIFICADO.
- **EDXL-DE**: sobre de distribución de mensajes de emergencia (OASIS). Utilidad baja salvo que una agencia lo pida.
- **HXL (OCHA)**: etiquetas hashtag sobre CSV/Excel; v1.0 final 2016-03-18, v1.1 existe ([Centre for Humanitarian Data](https://centre.humdata.org/introducing-hxl-hashtags-for-humanitarian-data/)). **Exportar datos agregados con HXL es barato y vuelve a Puente utilizable por OCHA/HDX**. Versión vigente: NO VERIFICADO.

## 2. Qué hacen bien los demás (para copiar con criterio)
1. **Organización como puerta de entrada** (Crisis Cleanup) -> Puente ya lo tiene (`/ayudar/registro`); reforzarlo con verificación y "una zona por org".
2. **Verificación humana antes de publicar** (Verificado 19S).
3. **Ligereza extrema** (Encontrados.co: HTML servidor, teléfonos viejos).
4. **Reducir datos públicos al resolverse el caso** (Colombia Te Busca).
5. **Offline/2G**: Kobo y Zello demuestran que el 2G sirve; Bridgefy demuestra el costo de improvisar seguridad.

## 3. Dónde falla todo el mundo (el hueco real)
1. **Nadie conecta "necesito ayuda ahora" con "una organización de ESTA zona se hace responsable"** con trazabilidad (caso abierto -> reclamado -> cerrado). Las herramientas de 2026 son buscadores de personas, mapas sueltos o apps oficiales de reporte sin ciclo de vida.
2. **Datos sensibles expuestos por defecto**: Asocapitales pide cédula+foto; Encontrados.co hace biometría facial pública; Colombia Te Busca publica fotos. Ninguna ofrece **minimización + k-anonimato + retención corta** como diferenciador. Puente ya tiene K=5 en el mapa y purga por cron.
3. **Funcionamiento degradado**: todas asumen datos móviles; la red cayó 46 % en 7 departamentos.
4. **Fragmentación**: 3 buscadores en 24 h sin interoperar. Hay espacio para un **hub que se conecta, no que reemplaza**.
5. **Selección guiada de ubicación** (país/municipio con selects, pedido de Cristian): no encontré ninguna herramienta revisada que lo resuelva para cualquier país; **no verificado que no exista**, solo que no la hallé.

**Hueco que Puente puede ocupar (tesis):** *capa de coordinación de casos con privacidad por diseño, org-por-zona y ciclo de vida auditable*, **low-bandwidth y offline-tolerante**, que **consume alertas CAP** y **exporta HXL/CSV**, y se **conecta** a buscadores existentes en vez de competir con ellos.

## 4. Qué Puente NO debería intentar
- **No ser "otro Colombia Te Busca"**: buscador público de desaparecidos con fotos. Ya hay tres; el riesgo legal (biometría, menores, Ley 1581) no compensa. Mejor: **enlace/derivación** y, si ocurre, ingesta consentida.
- **No reconocimiento facial** ni datos de cédula públicos.
- **No mensajería mesh propia** (Bridgefy es el contraejemplo documentado) ni "funciona sin señal" como promesa: no puede cumplirse con una web/PWA. Sí: PWA con cola local que sincroniza, y SMS/WhatsApp como canales (cuando estén operativos).
- **No emitir alertas tempranas sísmicas** (competir con Google/SGC/cell broadcast): es infraestructura de operadores y Estado.
- **No clonar Sahana Eden / Ushahidi** completos (alcance enorme, AGPL en Ushahidi contagia).
- **No prometer rescate**: el botón SOS **no sustituye 123 / línea local**; primero ofrecer la llamada. Honestidad operativa: **hoy no existe un equipo humano que atienda alertas SOS 24/7 detrás de Puente** (DEUDA.md: "Operación humana del matching: Pendiente"). Sin esa operación, un SOS que nadie lee es daño. Recomendación: publicarlo solo cuando haya organizaciones/coordinadores comprometidos por zona y un SLA honesto en pantalla.

## 5. Decisiones sugeridas (todo es AÑADIR; nada se reduce)
Marcadas como propuestas, no ejecutadas.
1. Tesis de producto arriba (PO). Métrica de éxito propuesta: % de casos cerrados por una org dentro de X horas **en zonas con cobertura de orgs**, no nº de usuarios.
2. Ingesta CAP (solo lectura) y export HXL/CSV: bajo costo, alto valor de interoperabilidad. Verificar primero si el Agregador de Alertas de la CRC publica CAP.
3. Perfil de org con canales reales: radioaficionados, Zello, WhatsApp, teléfono.
4. Integraciones por **enlace** con Colombia Te Busca / Cruz Roja (RFL) / Medicina Legal en `/recursos`, con **fuente y fecha**.
5. Reuso de OSM/HOT para capas de daño.

**DECISIÓN PENDIENTE de Cristian (requiere 3 confirmaciones)**: cualquier retiro o reducción de lo existente. Esta investigación no propone ninguno.

## 6. Riesgos y vacíos de esta investigación
- Varias cifras vienen de resúmenes de búsqueda, no de lectura directa (marcado "vía búsqueda"). IFRC y Cambio devolvieron 403 al leerlos.
- No verifiqué: estado actual de Person Finder y Meta Safety Check, SIATA/SGC/ECU 911, licencia de Colombia Te Busca/Encontrados.co/Crisis Cleanup v2, perfil CAP colombiano, mantenimiento actual de Ushahidi/Sahana.
- Un M7,4 real implica que hay usuarios potenciales y un listón de expectativas: cualquier error de Puente tendría costo real.

Skills usadas: `innovation-pipeline` (encuadre build/ride/skip: **ride** sobre alertas y buscadores, **build** solo la capa de coordinación), `po-senior` (Discovery Track: dolor, usuario, métrica, alternativa más simple = integrar en vez de construir).

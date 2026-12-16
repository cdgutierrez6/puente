# 11b - Alertas y datos abiertos multi-amenaza para Puente

Fecha de consulta de todas las fuentes: **2026-12-15** (las marcas de hora de los servidores aparecen en UTC y a veces ya en 2026-12-16). Autor: investigación y diseño. Skills aplicadas: `backend-senior` (adaptadores, resiliencia, validación en el borde, flags) y `data-engineer` (calidad de datos: frescura, volumen, rango, lineage).

**Alcance.** Solo investigación y diseño. No se tocó código ni archivos existentes. Se leyeron `20-plan-maestro.md`, `01`, `11`, `12` (A8.3) y el repo (`prisma/schema.prisma`, `vercel.json`, `src/app/api/cron/purga/route.ts`, `src/lib/env.ts`, `package.json`).

**Método.** Cada fuente se probó **en vivo** con peticiones reales desde esta máquina (headers, cuerpos, tamaños, fechas) además de leer su documentación o términos. Lo que no pude confirmar en fuente primaria dice **NO VERIFICADO**. Dónde dos fuentes se contradicen, se dice.

---

## 0. Resumen ejecutivo (leer esto primero)

1. **El informe 01 y la tarea A8.3 dejaron una pregunta abierta: "verificar si el Agregador de Alertas de la CRC publica CAP". Respuesta: no sirve como fuente para Puente.** El Agregador es de la Policía Nacional, alimenta Cell Broadcast a operadores y su base de datos solo se consulta por orden de autoridad (Resolución CRC 6141/2021, art. 14.1.2.1); el Decreto 1428/2024 que lo nombra regula la **Alerta Rosa** (desaparecidos), no desastres. **Pero sí existe un feed CAP oficial colombiano de amenazas naturales: el de IDEAM**, registrado en el Registro de Autoridades de Alerta de la OMM: `https://alertascap.ideam.gov.co/ospa/xml` (Atom + CAP 1.2, bilingüe es-CO/en-CO, con polígonos, licencia declarada **CC BY 4.0**, caché pública de 300 s). Lo leí hoy: 13 alertas activas, actualizado 2026-12-15T20:30Z. Esto cambia el plan: **la ingesta CAP de A8.3 es construible ya.**
2. **Cobertura realista por amenaza hoy:**
   - Inundación/creciente súbita, deslizamiento, incendio forestal, oleaje/marea/vientos: **IDEAM CAP** (oficial, colombiano).
   - Sismo: **USGS** (global, sin llave, 1 min) + **GDACS** como segunda mirada. **SGC (la autoridad sísmica colombiana) no ofrece, que yo haya podido confirmar, ningún feed ni API pública**: su sitio devuelve 403 a clientes no navegador. Se enlaza, no se raspa.
   - Tsunami: **NOAA/PTWC CAP** (informativo, internacional) y enlace a **DIMAR/CNAT** (autoridad colombiana).
   - Incendio (detección satelital): **NASA FIRMS** (llave gratis).
   - Volcán, avalancha, sequía, helada, persona atrapada: **sin feed colombiano verificado**; solo GDACS (volcán, sequía) y contenido estático.
3. **Tres trampas medidas hoy que justifican la regla "frescura o se oculta":**
   - Los CSV "diarios" de IDEAM en `bart.ideam.gov.co` tienen **último dato 02/12/2026 y archivo modificado el 02-Dec-2026**: **13 días de atraso** frente a una frecuencia declarada "Diaria" en datos.gov.co.
   - El conjunto "Precipitación (cada 10 minutos)" de datos.gov.co se actualiza en el portal, pero su observación más reciente era del **2026-12-14 23:58** al consultarlo el 15-dic por la noche: **más de un día de rezago**, no tiempo real.
   - El archivo CAP de tsunami del PTWC (`PHEBCAP.xml`) contiene **solo el último mensaje** (era del 30-nov, ya vencido): quien lo consuma sin revisar `expires` muestra un aviso muerto.
4. **Dos fuentes tienen restricciones que afectan el diseño:** **ReliefWeb** solo permite uso personal no comercial, **sin redistribuir ni crear obras derivadas** (T&C) y exige un `appname` pre-aprobado (mi petición con un nombre inventado dio 403): solo se enlaza. Los conjuntos de datos.gov.co de IDEAM son **CC BY-SA 4.0** (compartir igual): lo que Puente derive y publique hereda esa licencia, que choca con asumir todo bajo MIT.
5. **Recomendación:** construir YA un módulo aditivo `alertas-externas` con **3 adaptadores** (IDEAM CAP, USGS, GDACS), sin migración de base de datos, detrás de una bandera global y una por fuente, con atribución, caché y "obsoleto = oculto". FIRMS, PTWC, tabla de snapshots y Open-Meteo, después. Detalle en las secciones 7 y 8.

---

## 1. Reglas de diseño que gobiernan todo el informe (Do No Harm)

| # | Regla | Consecuencia técnica |
|---|---|---|
| R1 | Puente **no emite** alertas ni las reinterpreta. Muestra, con su fuente, lo que una autoridad ya publicó. | Sin push propio, sin colores "rojo/naranja" inventados, sin traducir severidad a otra escala. Se muestra el texto literal de la fuente. |
| R2 | Siempre: "Consulta la fuente oficial" + enlace + "Ante peligro, llama primero al número local de emergencias". | Texto fijo en el componente, no en datos; test que falla si falta. |
| R3 | Nunca prometer rescate ni tiempos. | Prohibido copy tipo "ayuda en camino"; lista de frases prohibidas en un test. |
| R4 | Un dato sin fecha de publicación y de obtención no se muestra. | Contrato de dominio con `publicadoEn` y `obtenidoEn` obligatorios. |
| R5 | Un dato vencido, cancelado, de prueba o de ejercicio no se muestra como alerta. | Filtro CAP: solo `status=Actual`, `msgType` distinto de `Cancel`, `expires` futuro. |
| R6 | Un dato obsoleto (la fuente dejó de actualizar) se **oculta** y se dice "no se pudo actualizar; consulta la fuente". | Presupuesto de frescura por fuente (sección 7.4). |
| R7 | Ninguna coordenada de una persona (SOS, caso, ubicación del usuario) sale hacia un tercero. | Las consultas salientes usan recuadros fijos, país o centroide de municipio, jamás la posición del usuario (sección 6). |
| R8 | Las alertas externas **no aparecen** en `/sos`, `/solicitar` ni `/seguimiento`. | Una persona en peligro ve primero "Llamar al número local"; una tarjeta de clima ahí distrae. Decisión D2. |

---

## 2. Catálogo de fuentes

Leyenda de veredicto: **YA** = construir en la primera entrega; **DESPUÉS** = construible, pero con dependencia (llave, migración, permiso, decisión); **ENLACE** = solo enlazar; **NO** = descartada.

### 2.1 Resumen comparativo

| Fuente | Amenazas | Formato | Frecuencia observada | Licencia declarada | Llave | Vercel | Veredicto |
|---|---|---|---|---|---|---|---|
| **IDEAM CAP** | inundación súbita, deslizamiento, incendio forestal, oleaje, marea, viento (Colombia) | Atom (índice) + CAP 1.2 XML | `Cache-Control: max-age=300`; índice actualizado 2026-12-15T20:30Z | CC BY 4.0 (en el propio feed) | No | Sí | **YA** |
| **IDEAM `UngrdApi`** | incendios, deslizamientos, hidrológicas por municipio | GeoJSON | Diaria (fecha de inicio = hoy) | **No declarada** | No | Sí, con cuidado | **DESPUÉS** (no documentada) |
| **IDEAM CSV bart** | idem, histórico | CSV `;` Latin-1 | **Atrasada 13 días** | CC BY-SA 4.0 (ficha datos.gov.co) | No | Sí | **NO** como fuente de alertas |
| **datos.gov.co (Socrata) IDEAM** | lluvia 10 min, nivel de río, estaciones | JSON/CSV (SODA) | Portal actualiza; observaciones con ≥1 día de rezago | CC BY-SA 4.0 | Token opcional | Sí | **DESPUÉS** (contexto, no alerta) |
| **SGC** | sismo, volcán (Colombia) | Sin API verificada | n/d | n/d | n/d | n/d | **ENLACE** |
| **UNGRD** | emergencias históricas | datos.gov.co (2019-2022) | Estático | Ver ficha | No | Sí | **ENLACE** (histórico) |
| **CRC/Cell Broadcast/Agregador** | alertas masivas | CAP firmado, privado | n/a | n/a | Autoridad | No | **NO** |
| **USGS** | sismo (global) | GeoJSON, QuakeML, CSV | 60 s | Dominio público (USGS) | No | Sí | **YA** |
| **GDACS** | sismo, ciclón, inundación, volcán, sequía, incendio forestal (global) | JSON (GeoJSON), RSS, CAP | Continua | Contradictoria (ver 2.8) | No | Sí | **YA** (segunda mirada) |
| **NOAA tsunami.gov (PTWC/NTWC)** | tsunami | CAP 1.2, Atom | Por evento; archivo = último mensaje | Gobierno EE. UU.; **NO VERIFICADO** texto | No | Sí | **DESPUÉS** |
| **NASA FIRMS** | detecciones térmicas | CSV por área | RT <= 60 min; NRT | Datos abiertos NASA | **MAP_KEY** gratis | Sí | **DESPUÉS** |
| **Copernicus EMS** | mapas de daño tras activación | Portal / API con código de activación | Por activación | Libre y abierto, sin garantía | No para leer | Parcial | **ENLACE** |
| **ReliefWeb** | contexto humanitario | JSON v2 | Continua | **Solo uso personal no comercial; sin redistribuir** | `appname` aprobado | n/a | **ENLACE** |
| **HDX / HAPI** | datos operativos humanitarios | CKAN, HAPI, HXL | Variable | Por conjunto (CC BY-IGO, CC BY-SA, etc.) | `app_identifier` | Sí | **DESPUÉS** (otro fin) |
| **Open-Meteo** | pronóstico, caudal modelado | JSON | Modelo | CC BY 4.0; gratis solo no comercial | No (gratis) | Sí | **DESPUÉS** / decisión |
| **Meteoalarm** | alertas Europa | Atom/CAP | n/d | **NO VERIFICADO** | n/d | n/d | **NO** (Europa) |
| **WMO Register of Alerting Authorities** | descubrir feeds CAP de otros países | RSS | Se actualiza | Público | No | Sí | **YA** (como directorio, no como feed) |
| **NASA EONET** | eventos naturales agregados | JSON | Continua | **NO VERIFICADO** | No | Sí | **NO** (redundante con GDACS/FIRMS) |

---

### 2.2 IDEAM - Alertas CAP (la fuente principal para Colombia)

- **URL:** `https://alertascap.ideam.gov.co/ospa/xml` (índice Atom; `https://alertascap.ideam.gov.co/ospa/` devuelve el mismo índice). Cada entrada enlaza al mensaje CAP completo `.../ospa/xml/cap/<hash>.xml` (hay también una ruta equivalente `/ospa/cap/<hash>.xml`).
- **Cómo la encontré (primaria):** la entrada de Colombia en el Registro de Autoridades de Alerta de la OMM (`https://alertingauthority.wmo.int/authorities.php?recId=32`, RSS `https://alertingauthority.wmo.int/rss.xml`) declara IDEAM como autoridad de categorías CAP **Geo, Met y Fire** con `capAlertFeed = https://alertascap.ideam.gov.co/ospa/xml`; entrada con fecha 2026-09-17.
- **Formato:** índice Atom con extensión `cap:`; cada alerta es CAP 1.2 con dos bloques `<info>` (es-CO y en-CO). Incluye `severity`, `urgency`, `certainty`, `effective`, `onset`, `expires`, `areaDesc` y **`<polygon>`**. Algunos polígonos son enormes (alerta de marea alta: miles de vértices); otros bloques traen polígonos con carácter inválido al leer (los vi como un símbolo extraño): **el parser debe tolerar polígonos ilegibles** y caer a `areaDesc`.
- **Frecuencia:** el índice responde `Cache-Control: public, max-age=300`. Hoy: 13 entradas activas (marea alta, oleaje/viento Caribe y Pacífico, tiempo severo Pacífico, creciente súbita probable, alerta por deslizamiento, alerta por incendio forestal por municipios).
- **Cobertura:** nacional; tres tipos terrestres (creciente súbita por subzona hidrográfica, deslizamiento y incendio por municipio) y marítimos por región.
- **Licencia/atribución:** el propio feed declara `Copyright, ... (Ideam). Licensed under CC BY 4.0`. Atribuir: "Fuente: IDEAM, licencia CC BY 4.0", con enlace al feed. **NO VERIFICADO:** términos de uso del sitio o límites de petición adicionales.
- **Límites de uso:** no publicados. Ser cortés: un `User-Agent` que identifique al proyecto, `If-None-Match`/`If-Modified-Since` si el servidor los soporta (**NO VERIFICADO** si emite `ETag`; la respuesta que inspeccioné solo mostró `Cache-Control`), no más de 1 petición cada 5 min por instancia.
- **Fiabilidad y trampas observadas:**
  - Texto: el título del índice está en inglés ("Flash flood probability watch"); usar el bloque `es-CO` del CAP completo. Un solo mensaje de "alerta por deslizamiento" lista 6 a 40+ municipios en una línea.
  - Severidad: una "creciente súbita probable" (*probability watch*) viene con `severity=Extreme`. Es la escala de IDEAM: **no recolorear ni reinterpretar** (R1); mostrar la palabra de la fuente.
  - Inconsistencia menor: el título del índice dice "issued ... 4:00 PM UTC" mientras `sent` es 13:55Z; el título usa la hora de `onset`. Usar los campos CAP, no el título.
  - `<sent>` aparece con sufijo `-00:00` en unas y `-05:00` en otras: parsear con zona explícita y normalizar a UTC.
- **Vercel:** viable. Lectura de ~27 KB (índice) + un GET por alerta nueva; el costo está en los CAP con polígonos grandes (decenas o cientos de KB). Poner tope de tamaño (p. ej. 1 MB) y timeout de 8 s.
- **Qué muestra Puente:** tarjeta "Alertas de IDEAM vigentes para tu zona", con título es-CO, área, vigencia ("hasta ..."), enlace al boletín oficial. **Veredicto: YA.**

### 2.3 IDEAM - `UngrdApi` (GeoJSON por municipio)

- **Hallazgo:** `https://alertascap.ideam.gov.co/` redirige a `/UngrdApi/alertas?tipoAlerta=INCENDIOS`. Probé: `INCENDIOS` (494 municipios, 1,12 MB; ALTA 72, MODERADA 178, BAJA 244), `DESLIZAMIENTOS` (51 municipios, 159 KB; ALTA 8, MODERADA 12, BAJA 31), `HIDROLOGICAS` (316 polígonos, 1,47 MB, sin campo de probabilidad). Otros valores que intenté (INUNDACIONES, CRECIDAS, METEOMARINAS, SISMOS, TSUNAMI, VOLCAN) respondieron 400. Sin sección de documentación visible (Swagger: 404).
- **Campos observados:** `Titulo, tDescripcion, TipoAlerta, CodDane, Municipio, Departamento, Region, Probabilidad, FechaInicio, FechaFin` + geometría. `CodDane` encaja con el código DIVIPOLA que Puente ya maneja para municipios.
- **Riesgos:** **no documentada, sin licencia declarada, sin garantía de estabilidad.** Es un contrato implícito: puede cambiar sin aviso. Incluye nivel BAJA para casi todos los municipios; **mostrar BAJA y MODERADA sería alarmismo** y ruido (R1). Peso de 1 a 1,5 MB por tipo.
- **Uso propuesto:** solo como complemento por municipio ("amenaza ALTA hoy en tu municipio") y **solo si IDEAM lo confirma por escrito** (ver decisión D5). Hasta entonces, el CAP cubre lo esencial con menos riesgo. **Veredicto: DESPUÉS.**

### 2.4 IDEAM - archivos abiertos y datos.gov.co

- **datos.gov.co** (Socrata) publica fichas de IDEAM: "Alertas Hidrológicas" (`h4gs-wsmg`), "Alertas de Incendios" (`vnzc-4d6e`), "Alertas de Deslizamientos" (`m3en-ptx7`), "Alertas Meteomarinas" (`3e2y-7ych`). Todas con licencia **CC BY-SA 4.0**, cobertura nacional y frecuencia declarada **Diaria**; apuntan a `https://bart.ideam.gov.co/ospa/DatosAbiertos/<tema>/<archivo>.csv`.
- **Medido hoy:** los cuatro CSV tienen fecha de modificación **02-Dec-2026 23:30**; `alertas_deslizamientos.csv` (107.732 filas, CSV con `;`) termina en `FECHA_EJECUCION = 02/12/2026`. **La frecuencia declarada es falsa o el proceso está caído: 13 días de atraso.** Es el ejemplo para el requisito de frescura: la ficha miente, el dato manda.
- **Datos de estaciones (SODA):** `s54a-sgyg` (precipitación cada 10 min), `vfth-yucv` (nivel máximo del río, horario), `57sv-p2fu` (estaciones IDEAM y terceros), catálogo `hp9r-jxuu`. Ejemplo de consulta: `https://www.datos.gov.co/resource/s54a-sgyg.json?$limit=2&$order=fechaobservacion DESC`. Campos: `codigoestacion, fechaobservacion, valorobservado, nombreestacion, departamento, municipio, latitud, longitud, unidadmedida`. La ficha dice que los datos pasan un control de calidad, y por eso llegan tarde: la observación más reciente que obtuve era del 14-dic 23:58.
- **Uso:** contexto histórico y mapas de lluvia **no** son alerta; no mostrar como "ahora". **Límites de Socrata y token de aplicación: NO VERIFICADO.**
- **Licencia, punto delicado:** CC BY-SA 4.0 exige **compartir igual** las obras derivadas. Un mapa de lluvias derivado de estos datos y publicado por Puente debe publicarse también con CC BY-SA 4.0 y atribución a IDEAM; eso no se puede ocultar bajo la licencia MIT del código. Aislar estos datos (no copiarlos al repo como fixtures sin la nota de licencia) y consultarlo con abogado (D6).
- **Veredicto:** alertas CSV **NO** (atrasadas); datos de estación **DESPUÉS** (si se quiere "contexto de lluvia", con rótulo "último dato disponible: <fecha>").

### 2.5 SGC (Servicio Geológico Colombiano) y volcanes

- **Estado:** `https://www.sgc.gov.co/sismos` respondió **403** a un cliente no navegador; `www2.sgc.gov.co/Paginas/aplicaciones-sismos.aspx` responde 200 (HTML, SharePoint). La búsqueda de documentación no halló API, RSS ni GeoJSON oficial del catálogo. Hay una red sismológica registrada en FDSN con código `CM` (Red Sismológica Nacional de Colombia); **no confirmé que SGC opere un servicio FDSN público**. Tampoco aparece como autoridad en el Registro de la OMM (solo IDEAM para Colombia).
- **Decisión de diseño:** **no raspar** su sitio (hay un bloqueo evidente a clientes automáticos y no hay permiso). En la interfaz: "Para sismos en Colombia, la fuente oficial es el SGC" + enlace. Para dar datos, USGS (2.7) y la propuesta de pedir a SGC un canal formal (D5).
- **Volcanes:** sin feed verificado. GDACS tiene tipo de evento volcán (VO); el estado volcánico oficial (semáforo) es del SGC: **NO VERIFICADO**, solo enlace.
- **Veredicto: ENLACE.**

### 2.6 UNGRD, CRC, Cell Broadcast

- **UNGRD:** en datos.gov.co existe "Emergencias UNGRD" (`wwkg-r6te`, eventos 2019-2022, última actualización de datos 2023-09-07): **histórico, no alertas**. No hallé feed CAP ni API de alertas propia de UNGRD. El feed de IDEAM vive en un endpoint llamado `UngrdApi`, lo que sugiere un convenio IDEAM-UNGRD (**inferencia mía, NO VERIFICADO**). Enlazar el portal de UNGRD para el estado oficial de emergencias.
- **CRC / Sistema de Alerta Nacional:** Resolución CRC 6141/2021 adopta CAP v1.2 como estándar único, exige firma digital y define que el Agregador solo transmite lo que le entrega una Autoridad de Activación; el acceso a su base de datos es "previa orden judicial o de autoridad competente" (art. 14.1.2.1). Resolución CRC 8030/2025 la integra al sistema **Alerta Rosa** (Policía Nacional como agregador y activador). Versión vigente de los artículos: la página de la norma dice que varios fueron derogados por la 8030/2025: **verificar texto vigente** antes de citar números de artículo en público. **Conclusión: no hay feed público para terceros; Puente no puede ni debe intentar leerlo.**
- **Veredicto: NO (CRC/CBS); ENLACE (UNGRD).**

### 2.7 USGS - sismos

- **URL feed resumen:** `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/{significant|4.5|2.5|1.0|all}_{hour|day|week|month}.geojson`. "Updated every minute". Cabeceras medidas: `Cache-Control: public, max-age=60`, `Access-Control-Allow-Origin: *`.
- **API de consulta (FDSN):** `https://earthquake.usgs.gov/fdsnws/event/1/query` con `minlatitude, maxlatitude, minlongitude, maxlongitude, minmagnitude, updatedafter, starttime, limit` (máx. 20000), formatos geojson/csv/quakeml. Recomiendan usar los feeds en tiempo real para aplicaciones automatizadas. **No publican un límite de peticiones**; avisan que podrían imponer límites de ventana/área.
- **Probado:** recuadro de Colombia y vecinos (lat -4,5 a 13,5; lon -82 a -66), M>=2,5 desde 2026-11-15: **14 eventos** (incluye eventos de países vecinos, p. ej. uno M4,6 "19 km ENE de Caraballeda, Venezuela", `status=reviewed`, `felt=108`).
- **Campos útiles:** `mag, place, time, updated, status (automatic|reviewed), tsunami, felt, cdi, mmi, alert (PAGER), sig, net, url`. Un sismo se **revisa**: magnitud y ubicación cambian; `updated` cambia. Mostrar `status` y la hora de última actualización.
- **Licencia:** material producido por USGS = **dominio público de EE. UU.**; piden crédito ("Credit: U.S. Geological Survey"). Contenido de terceros marcado aparte. No se pueden usar el logo/identificador de USGS sin su guía.
- **Fiabilidad:** USGS no es la autoridad colombiana; para Colombia las magnitudes del SGC pueden diferir. **NO VERIFICADO:** la completitud de USGS para sismos menores de M4,5 fuera de EE. UU. (dato para decidir el umbral; propongo no mostrar menos de M4,5 salvo en panel de coordinadores).
- **Vercel:** viable y trivial. **Veredicto: YA.**
- **Qué muestra Puente:** "Sismos recientes (USGS), M>=4,5 en Colombia y vecinos", hora local, `status`, enlace a la ficha del evento y "Fuente oficial en Colombia: SGC". **No** muestra el campo `alert` PAGER ni estimaciones de daños como si fueran hechos. **No** pronostica réplicas (ver 5.3).

### 2.8 GDACS (ONU/CE)

- **API:** `https://www.gdacs.org/gdacsapi/api/Events/geteventlist/SEARCH` y `/latest`; documentación OpenAPI propia en `https://www.gdacs.org/gdacsapi/swagger/v1/swagger.json`. Parámetros de `SEARCH`: `eventlist` (EQ, TC, FL, VO, DR y otros separados por `;`), `alertlevel` (`green;orange;red`), `fromDate`, `toDate`, `country`, `severity`, `pageSize` (**máx. 100**), `pageNumber`, `caller` (identificador de quien llama: usarlo). Respuesta GeoJSON con `eventtype, eventid, name, alertlevel, alertscore, country, iso3, fromdate, todate, datemodified, source, severitydata, url{report,details,geometry}`.
- **RSS y CAP:** `https://www.gdacs.org/xml/rss.xml` (hoy 207 ítems: DR 13, EQ 2, TC 2, WF 190; alertas 203 verdes y 4 naranjas) y `https://www.gdacs.org/xml/gdacs_cap.xml` (CAP de **solo sismos** con impacto humanitario potencial).
- **Prueba:** 1-15 dic 2026, tipos EQ;FL;TC;VO;DR;WF, tres niveles: 100 eventos (página llena: faltan más); en esa página, 80 WF, 18 EQ, 2 TC, **todos verdes**; ninguno con `iso3=COL`. Una etiqueta del feed que no entiendo del todo: `WF` (aparece masivamente en el RSS): **probablemente incendio forestal, NO VERIFICADO**.
- **Términos (PDF de marzo 2025):** alertas de sismo, tsunami y ciclón son **automáticas y no revisadas por humanos**; "as is", sin garantía; "no sustituyen ningún mensaje oficial"; no usar para decisiones sin confirmar; sin garantía de integridad ni puntualidad; el sistema puede caer y los datos cambian sin aviso.
- **Contradicción de licencias (hay que decir cuál):** el RSS declara `copyright: public domain`; el feed CAP declara `Licensed under CC BY 4.0`; el PDF de términos no dice licencia, solo exención de responsabilidad. **Elegir la más estricta: atribuir "GDACS (ONU/CE-JRC), CC BY 4.0" y preguntar a `info-gdacs@gdacs.org` (D6).**
- **Utilidad real para Colombia:** baja para eventos locales (diseñado para "desastres mayores que pueden requerir ayuda internacional"); alta como **vitrina global** (informe 03: Puente para cualquier país) y como contraste de USGS.
- **Vercel:** viable. **Veredicto: YA** (solo niveles `orange;red` en la interfaz; los verdes son ruido).

### 2.9 NOAA tsunami.gov (PTWC / NTWC) y DIMAR

- **Feeds:** `https://www.tsunami.gov/events/xml/PHEBCAP.xml` y `PHEBAtom.xml` (PTWC, Honolulu: internacional Pacífico y Caribe), `PAAQCAP.xml`/`PAAQAtom.xml` (NTWC, Palmer AK: EE. UU. y Canadá). Perfil IPAWS 1.0.
- **Comportamiento observado:** cada archivo guarda **solo el mensaje más reciente**. El PTWC era del 2026-11-30 ("Tsunami Information", M6,8 Chiapas, `urgency=Unknown`, `severity=Minor`, `certainty=Unlikely`, vencido a la hora). El `rel=self` del Atom del PTWC apunta a `PAAQAtom.xml` (error del servicio, no fiarse de los enlaces `self`).
- **Semántica clave:** una "Tsunami Information Statement" **no es una alerta**: dice que ocurrió un sismo sin amenaza de tsunami. Mostrarlo al público como "alerta" es alarmismo directo. Solo tendrían sentido en pantalla las categorías de amenaza/aviso/vigilancia/advertencia, y aun así solo para quien las busque.
- **Autoridad colombiana:** el Protocolo Nacional de Detección y Alerta de Tsunami (SNDAT, versión 3 de 2022: SGC, UNGRD y DIMAR) establece que el **CNAT de DIMAR** recibe boletines del PTWC y declara los estados (Informativo, Vigilancia, Advertencia, Alerta, Cancelación), y que los boletines se publican una vez la UNGRD los emite. (Leído en resultados de búsqueda sobre documentos DIMAR de 2022; no abrí el PDF completo: **NO VERIFICADO** si existe versión posterior.) Implicación: **el estado oficial lo da DIMAR/UNGRD, no el PTWC**; Puente debe enlazar a DIMAR y no republicar boletines del PTWC como si fueran los colombianos.
- **Términos NOAA:** no encontré aviso específico de tsunami en la página; la página enlaza el aviso general de NOAA. **NO VERIFICADO.**
- **Veredicto: DESPUÉS** (y solo con enlace a DIMAR como mensaje principal).

### 2.10 NASA FIRMS (incendios por satélite)

- **API:** `https://firms.modaps.eosdis.nasa.gov/api/area/csv/[MAP_KEY]/[SOURCE]/[west,south,east,north]/[DAY_RANGE]/[DATE]`. Fuentes: `VIIRS_SNPP_NRT`, `VIIRS_NOAA20_NRT`, `VIIRS_NOAA21_NRT`, `MODIS_NRT`, y versiones `_SP`. `DAY_RANGE` 1 a 5. Un recuadro o `world`.
- **Límites:** **MAP_KEY gratuita** (registro por correo); **5000 transacciones por 10 minutos**; consultas largas cuentan como varias. Datos en tiempo real (RT) y ultra-real (URT) se eliminan al procesarse el NRT o a las 6 h.
- **Latencia:** NASA define "tiempo real" como disponible en <= 60 minutos tras el paso del satélite (página FIRMS). Resúmenes secundarios hablan de hasta 3 h para NRT: **dos fuentes no coinciden en el número exacto**; tomar "entre minutos y unas horas, no garantizado".
- **Fiabilidad (guía de usuario VIIRS 375 m, `https://www.earthdata.nasa.gov/s3fs-public/2025-06/VIIRS_C2_AF-375m_User_Guide_1.2.pdf`):** cada píxel tiene confianza baja/nominal/alta; puede haber falsos positivos (reflejo solar, anomalía magnética del Atlántico Sur, sitios muy reflectantes) y **omisiones** (nubes, humo, dosel, incendios entre pasadas); NASA desaconseja estimar área quemada con los puntos. El NRT "no es de calidad científica".
- **Licencia:** datos abiertos de NASA (política "full and open"); piden citar. **NO VERIFICADO** el texto exacto de citación actual (la página de política devolvió 403 a mi cliente).
- **Qué muestra Puente:** nunca "incendio": **"detección térmica por satélite (puede no ser un incendio)"**, con hora de sobrevuelo y confianza. En Colombia, quemas agrícolas/controladas pueden aparecer: **NO VERIFICADO**, pero es el caso típico de falso positivo.
- **Vercel:** viable. La MAP_KEY es un secreto (`FIRMS_MAP_KEY`, solo servidor; nunca en el navegador ni en el repo). **Veredicto: DESPUÉS** (requiere que alguien registre la llave).

### 2.11 Copernicus EMS (mapeo satelital)

- **Acceso:** el mapeo rápido solo lo activan usuarios autorizados (ERCC de la DG ECHO); las activaciones públicas ofrecen productos descargables. Términos del portal: acceso "libre, completo y abierto" bajo el Reglamento (UE) 2021/696 **sin garantía alguna**, y los enlaces a terceros pueden tener otras licencias. Cita sugerida: "Copernicus Emergency Management Service (© año de activación European Union), ID de activación".
- **API:** la ruta `.../public-activations/` exige un código de activación (probé: "Activation code parameter is mandatory"). Sin lista pública sencilla verificada.
- **Observación:** datos.gov.co lista un recurso "Evaluación satelital de daños Cali_ Sismo 2026" etiquetado `copernicus ems` (federado). **NO VERIFICADO** su contenido ni licencia.
- **Uso:** enlace a la página de la activación cuando exista para un evento. **Veredicto: ENLACE.**

### 2.12 ReliefWeb (OCHA)

- **API v2** requiere `appname` **pre-aprobado** por ReliefWeb para cada petición (con un nombre inventado dio 403). Límites de llamadas: **NO VERIFICADO** (la sección enlazada no se pudo leer).
- **Términos:** permiso para descargar y copiar "para uso personal no comercial, sin derecho a revender o redistribuir ni a crear obras derivadas", más restricciones por material y derechos de las fuentes originales.
- **Consecuencia:** Puente **no puede** mostrar un espejo de sus informes. Solo enlace saliente a la página del desastre en `reliefweb.int`. Si algún día se quiere integrar, pedir permiso escrito (D6).
- **Veredicto: ENLACE.**

### 2.13 HDX, HAPI y HXL

- **HDX:** CKAN abierto (`https://data.humdata.org/api/3/action/package_search?q=colombia`: 596 conjuntos hoy). Licencias **por conjunto** (CC BY-IGO permite uso comercial con atribución y marcar cambios; CC BY-SA, ODbL, CC0, etc.). **No hay licencia única**: cada ficha manda.
- **HAPI** (`https://hapi.humdata.org/docs`): términos piden `app_identifier`, unas **10.000 filas por llamada** y ~1 petición por segundo (dato de resultados de búsqueda de los términos; **NO VERIFICADO** en la página primaria).
- **HXL:** estándar de etiquetas en CSV; ya es objetivo de exportación de Puente (informe 12 A8.2). Aquí HDX es **destino** más que origen. Como origen: límites administrativos y presencia operativa (3W), útiles para el selector geográfico (informe 03).
- **Veredicto: DESPUÉS**, fuera del bloque de alertas.

### 2.14 Open-Meteo

- **API:** `https://api.open-meteo.com/v1/forecast` (probada: pronóstico de precipitación diaria para Bogotá) y `https://flood-api.open-meteo.com/v1/flood` (probada: caudal diario modelado `river_discharge`).
- **Términos (`https://open-meteo.com/en/terms`):** gratis para **uso no comercial**, menos de 10.000 llamadas/día, 5.000/hora, 600/minuto; datos bajo **CC BY 4.0**; sitios o apps con suscripciones o publicidad, productos comerciales o **actividades promocionales** cuentan como comerciales y requieren plan de pago. Sin garantía; **no dice nada sobre decisiones críticas para la vida**.
- **Naturaleza del dato:** pronóstico modelado, **no una alerta oficial**. El caudal "flood" es una estimación de modelo global (su fuente exacta: **NO VERIFICADO** en lo leído).
- **Privacidad:** las peticiones llevan latitud/longitud. Nunca enviar coordenadas de una persona; usar el centroide del municipio redondeado (R7).
- **Pregunta abierta:** Puente tiene GitHub Sponsors y una vitrina para empresas: ¿cuenta como "promocional/comercial"? **No lo sé**; decisión D4.
- **Veredicto: DESPUÉS**, y no como alerta: solo como "pronóstico de lluvia para coordinadores".

### 2.15 Meteoalarm, EONET y el directorio de la OMM

- **Meteoalarm:** "Early Warnings for Europe": cobertura de Europa; la página de términos es una aplicación que exige JavaScript y no pude leerla. **NO VERIFICADO** y fuera de foco para Colombia. **NO.**
- **NASA EONET v3** (`https://eonet.gsfc.nasa.gov/api/v3/events`) responde sin llave y agrega eventos (ciclones, etc.); sus términos: **NO VERIFICADO**. Es redundante con GDACS y FIRMS. **NO.**
- **Registro de Autoridades de Alerta de la OMM** (`https://alertingauthority.wmo.int/rss.xml`, 253 KB): lista por país la autoridad y su `capAlertFeed`. Es la forma estandarizada de **descubrir** feeds CAP oficiales de otros países (informe 03, alcance mundial) sin cablear cada país a mano. Registra también USGS (sismos y volcanes). **Veredicto: YA como directorio**; un "adaptador CAP genérico" + una lista curada por país.

---

## 3. Qué fuente cubre qué amenaza (y dónde hay hueco)

| Amenaza | Fuente oficial colombiana | Fuente de contexto | Hueco |
|---|---|---|---|
| Sismo | SGC (sin feed verificado) | USGS, GDACS-EQ | Sin dato oficial en máquina: enlace al SGC |
| Tsunami | DIMAR-CNAT / UNGRD (estados, sin feed verificado) | NOAA PTWC CAP | Sin feed colombiano; no republicar PTWC como alerta |
| Inundación / creciente súbita | **IDEAM CAP** | GDACS-FL (global) | Cubierto en alertas; sin nivel de ríos en vivo fiable |
| Deslizamiento | **IDEAM CAP** (y `UngrdApi`) | - | Cubierto |
| Incendio forestal | **IDEAM CAP** (y `UngrdApi`) | FIRMS | FIRMS exige llave |
| Volcán | SGC (sin feed verificado) | GDACS-VO | Enlace |
| Oleaje / marea / viento / ciclón | **IDEAM CAP** | GDACS-TC | Cubierto en alertas |
| Sequía, helada, avalancha, derrumbe de vehículo, persona atrapada | - | GDACS-DR (sequía) | **Sin feed.** Para persona atrapada no existe fuente de alertas: es contenido estático (guía) y flujo de SOS, otros informes |

**Conclusión sobre "persona atrapada":** las fuentes de alerta **no sirven para ayudar a quien está atrapado** y no deben invadir su pantalla (R8). Su utilidad es para **coordinadores y organizaciones** (panel): contexto de zona (deslizamiento activo, lluvia, réplicas registradas) para decidir si es seguro enviar equipos o priorizar. Aun así, que Puente muestre algo así a un coordinador no debe parecer una recomendación operativa.

---

## 4. Qué muestra Puente con esto (sin reemplazar a la autoridad)

### 4.1 Superficies

| Superficie | Contenido | Quién lo ve | Estado |
|---|---|---|---|
| `/alertas` (página nueva, SSR, ligera, sin JS obligatorio) | Lista de alertas vigentes por departamento/municipio, orden: IDEAM, luego sismos USGS recientes (M>=4,5), luego GDACS naranja/rojo | Público | **YA** |
| Franja en `/recursos` ("Estado oficial hoy") | Una línea por amenaza con enlace a su autoridad; si hay alerta IDEAM vigente en el municipio elegido, tarjeta | Público | **YA** |
| Panel de coordinación | Contexto de zona (alertas vigentes, sismos recientes) junto al caso; sin automatismos | Organizaciones | **DESPUÉS** |
| `/sos`, `/solicitar`, `/seguimiento` | **Nada de alertas externas** | - | Prohibido (R8) |
| Notificaciones push de alertas | **No** | - | Fuera de alcance (R1) |

### 4.2 Reglas de presentación

1. Tarjeta fija: **título (es-CO) / área / vigencia / [Ver fuente oficial] / "Obtenido a las hh:mm"**, y debajo, siempre: *"Puente no emite alertas. Consulta la fuente oficial. Si estás en peligro, llama primero al número local de emergencias."*
2. Severidad: mostrar la palabra de la fuente ("Severa", "Extrema") **sin color propio** en rojo/naranja que sugiera una escala de Puente. Color neutro + icono; el contraste cumple WCAG, el significado va en texto (no solo color).
3. Alarmismo: no mostrar probabilidad BAJA ni MODERADA de la `UngrdApi`; no mostrar "información" de tsunami; no mostrar sismos menores de M4,5 al público.
4. Error o caída: mensaje "No pudimos actualizar las alertas. Consulta directamente: IDEAM / SGC / DIMAR" con enlaces. Nunca una lista vacía que parezca "no hay alertas" (confunde "sin datos" con "sin peligro"). **Esta es la regla más importante de la superficie: ausencia de datos no es ausencia de peligro.**
5. Texto de terceros: se renderiza como texto, nunca como HTML; enlaces solo a dominios de la lista blanca.

### 4.3 Ejemplos de copy (es-CO, a revisar por el equipo de seguridad vital)

- Con alerta: "IDEAM informa una advertencia por deslizamiento en [municipio] hasta el [fecha, hora]. Lee el boletín oficial: [enlace]. Si estás en peligro, llama primero al número local de emergencias."
- Sin alerta: "IDEAM no tiene alertas vigentes para [municipio] en este momento (consultado hace 4 min). Esto no descarta peligro. Fuente: IDEAM, CC BY 4.0."
- Sin datos: "No pudimos consultar a IDEAM. Eso no significa que no haya alertas. Revisa: [IDEAM] [SGC] [DIMAR]."

---

## 5. Riesgos y mitigaciones

### 5.1 Tabla de riesgos

| Riesgo | Evidencia | Mitigación |
|---|---|---|
| **Falso positivo automático** | GDACS: alertas de sismo/ciclón/tsunami automáticas sin revisión humana (términos). FIRMS: puede detectar calor que no es incendio. USGS: eventos `automatic` luego revisados. | Mostrar `status`/confianza; rotular "automático"; filtrar GDACS a naranja/rojo; FIRMS como "detección térmica". |
| **Dato atrasado presentado como actual** | CSV IDEAM 13 días; lluvia 10 min con >1 día; PTWC con mensaje de hace 15 días. | Frescura por fuente + `expires`; "obsoleto = oculto" con aviso; test con fixtures viejos. |
| **Ausencia de datos leída como seguridad** | Caída de IDEAM o de red. | Estado "desconocido" distinto de "sin alertas" (regla 4.2.4). |
| **Alarmismo** | `UngrdApi` marca BAJA en cientos de municipios; PTWC "Information"; severidad `Extreme` en un *watch*. | Filtros de umbral; texto literal; sin push. |
| **Contradicción entre fuentes** | USGS vs SGC magnitudes; GDACS vs USGS; licencia GDACS (public domain vs CC BY 4.0). | Mostrar la fuente de cada cifra; no promediar ni "reconciliar"; decir "la fuente oficial en Colombia es SGC". |
| **Contrato implícito roto** | `UngrdApi` sin documentar; GDACS y CAP IDEAM pueden cambiar. | Pruebas de contrato con fixtures y validación con zod; alarma si el esquema cambia; un adaptador por fuente aislado. |
| **Licencia** | CC BY-SA (compartir igual), ReliefWeb (sin redistribución), Open-Meteo (no comercial). | Matriz de licencia en el registro de fuentes; atribución visible; abogado antes de redistribuir. |
| **Privacidad por fuga de ubicación** | Open-Meteo y APIs con lat/lon; Vercel y proveedores ven IP. | R7: solo recuadros/centroides; el servidor consulta, el navegador no; sin analítica de terceros en `/alertas`. |
| **SSRF / entrada hostil** | Feeds XML de terceros con DTD, polígonos gigantes, enlaces. | Lista blanca de hosts; sin seguir redirecciones a otros hosts; tope de tamaño y tiempo; parser XML sin entidades externas ni DTD; límite de vértices; validación zod. |
| **Carga / costo** | Cada visita recalcula; 1,1 MB por GeoJSON. | Caché compartida; una petición saliente por intervalo y fuente, no por visitante. |
| **Reputación** | Una alerta equivocada con el logo de Puente. | R1: nunca presentada como de Puente; siempre atribuida; bandera de apagado inmediata. |
| **Falso sentido de cobertura** | Puente solo ve lo que las autoridades publican. | Texto "No todas las amenazas tienen alerta pública"; enlaces a autoridades. |

### 5.2 Retrasos conocidos (para fijar presupuesto de frescura)

| Fuente | Retraso observado o documentado |
|---|---|
| IDEAM CAP | Caché del servidor 300 s; retraso de emisión: **desconocido** |
| USGS | Feed cada 60 s; tiempo desde el sismo hasta publicación: **NO VERIFICADO** |
| GDACS | "Casi tiempo real", sin garantía (términos) |
| FIRMS | RT <= 60 min tras sobrevuelo (NASA); NRT, horas |
| PTWC | Por evento; el archivo no se limpia |
| datos.gov.co lluvia | >= 1 día observado |
| CSV bart | 13 días (falla) |

### 5.3 Réplicas y "persona atrapada"

Mostrar la lista de sismos recientes en una zona de terremoto puede ayudar a coordinadores y también asustar a familias. **No pronosticar réplicas ni dar probabilidades**: las predicciones de réplicas son una función de la autoridad; no verifiqué la guía actual de USGS/SGC sobre predicción de réplicas (**NO VERIFICADO**, otro informe debe citar la guía oficial). Mostrar solo hechos con hora ("sismos registrados en las últimas 24 h") y el mensaje de la autoridad.

---

## 6. Privacidad y seguridad de la integración (Ley 1581 y minimización)

- Los datos de alertas **no son personales**; el riesgo es el **usuario** que los consulta. Reglas: el servidor consulta, el navegador solo ve resultados de Puente; sin cookies nuevas; sin enviar la IP de la persona a terceros (las peticiones salientes salen del servidor de Puente).
- Filtro por zona: se hace **en el servidor de Puente** con el municipio elegido (DIVIPOLA) o con el polígono contra el centroide de la unidad geográfica, no enviando la posición del usuario a nadie.
- Nada de lo que se guarde de alertas se mezcla con casos o SOS en base de datos (sin llaves foráneas hacia `Caso`), para no crear un perfil "persona + lo que consultó".
- Cabecera `User-Agent` identificando al proyecto con URL pública del repositorio y un contacto genérico del proyecto, **sin datos personales del equipo** (D3 pide definir el contacto).

---

## 7. Arquitectura mínima, aditiva y apagable

### 7.1 Principios (REGLA #6.0: solo añadir)

Todo es **código nuevo en un directorio nuevo**; no se modifica ningún archivo existente salvo registrar la ruta `/alertas` y las banderas (que el plan maestro ya asigna a dueños de archivos: `src/lib/env.ts` y `src/lib/sitio.ts`; ver 7.6). Un adaptador por fuente, contrato común, caché, atribución, frescura y bandera por fuente.

### 7.2 Estructura propuesta (diseño, no se crea)

```
src/core/alertas-externas/
  contrato.ts          # tipo AlertaExterna + esquemas zod (única fuente de verdad)
  registro.ts          # lista de fuentes: id, nombre, urlOficial, licencia, atribucion,
                       #   ttlSegundos, frescuraMaxSegundos, hostsPermitidos, bandera
  filtros.ts           # reglas CAP (status/msgType/expires), umbrales de severidad, orden
  presentacion.ts      # texto fijo R2, rótulos, "obsoleto/desconocido"
  adaptadores/
    ideam-cap.ts       # Atom + CAP 1.2 -> AlertaExterna[]
    usgs.ts            # GeoJSON -> AlertaExterna[] (sismo)
    gdacs.ts           # GeoJSON -> AlertaExterna[] (EQ/TC/FL/VO/DR)
    (despues) noaa-tsunami.ts, firms.ts, ideam-ungrdapi.ts
  http.ts              # fetch seguro: timeout, tope de bytes, allowlist, sin redirecciones externas, User-Agent
  cache.ts             # lectura con TTL + stale-if-error (ver 7.4)
  servicio.ts          # obtenerAlertas({ zona?, tipos? }) -> { alertas, estadoPorFuente }
src/app/alertas/page.tsx                  # SSR, accesible, sin JS obligatorio
src/app/api/cron/alertas-externas/route.ts # solo si hay plan Pro (precalienta la caché)
```

Mapear al repo real: ya existe el patrón de ruta cron con `CRON_SECRET` y `maxDuration` (`src/app/api/cron/purga/route.ts`): el cron de alertas se copia de ese patrón (autenticación en tiempo constante, falla cerrada).

### 7.3 Contrato de dominio

```
AlertaExterna {
  idFuente: string                  // identifier CAP / eventid / código USGS (para deduplicar)
  fuente: 'ideam-cap' | 'usgs' | 'gdacs' | ...
  amenaza: 'SISMO' | 'INUNDACION' | 'DESLIZAMIENTO' | 'INCENDIO' | 'TSUNAMI' | 'VOLCAN'
           | 'METEOMARINA' | 'CICLON' | 'SEQUIA' | 'OTRO'     // ver D7 sobre el enum
  titulo: string                    // texto de la fuente, idioma es-CO si existe
  descripcion?: string              // texto de la fuente (sin HTML)
  area: { descripcion: string, divipola?: string[], poligonos?: number[][][], bbox?: [..] , punto?: [lon,lat] }
  severidadFuente?: string          // literal de la fuente; NUNCA reinterpretada
  ordenInterno: number              // solo para ordenar; nunca se muestra
  estadoRevision?: 'automatico' | 'revisado'
  vigenteDesde: Date
  expira?: Date
  publicadoEn: Date                 // lo que dice la fuente
  obtenidoEn: Date                  // cuando lo bajó Puente
  urlOficial: string                // enlace a la fuente (https, host permitido)
  atribucion: string                // "IDEAM, CC BY 4.0"
  licencia: string
}
```

Diseño: `severidadFuente` (texto) y `ordenInterno` (número) **separados** para que ordenar nunca implique reinterpretar (R1).

### 7.4 Caché, frescura y degradación (decisión de ingeniería)

- **Dos capas:** (a) caché en el servidor por fuente con TTL = el de la fuente (IDEAM 300 s, USGS 60 s -> usar 120 s para no abusar, GDACS 300 s); (b) *stale-if-error*: si la fuente falla, servir lo último bueno **hasta** `frescuraMaxSegundos`, rotulado con su hora; pasado ese tope, "desconocido".
- **Frescura máxima propuesta (a validar):** IDEAM 30 min; USGS 30 min; GDACS 2 h; FIRMS 6 h; PTWC: `expires` manda. Son cifras de partida mías, no de las fuentes.
- **Dónde cachear:** Next 16.5.1 (verificado en `package.json`); `AGENTS.md` avisa que sus APIs cambian y manda leer `node_modules/next/dist/docs`. La guía local de caché se centra en `use cache`/`cacheLife` con `cacheComponents: true` y **`next.config.ts` no lo tiene activo**: activarlo es un cambio global **no aditivo**; no lo propongo. Para la fase YA usar `fetch` con revalidación por tiempo o una caché en memoria del módulo, **verificando la API exacta en la documentación local antes de implementar**. Para la Fase 1 (persistente) usar tabla en Postgres (7.5).
- **Cron:** Hobby solo permite cron **una vez al día** (informe 11 §8, fuente: documentación de Vercel); no sirve para refrescar cada 5 min. Con Hobby: lectura perezosa con caché (la primera visita tras expirar refresca; costo de la primera petición). Con Pro: cron por minuto que precalienta. **Resultado: el diseño no depende de cron**; el cron solo mejora la latencia de la primera visita.
- **Región:** `vercel.json` fija `iad1` (EE. UU.). Latencia hacia `alertascap.ideam.gov.co` y `datos.gov.co`: **no medida**; medir antes de piloto (T-A5).
- **Tamaño:** poner tope de bytes por fuente (CAP IDEAM <= 1 MB; `UngrdApi` 2 MB si algún día se usa) y descartar polígonos con más de N vértices usando solo `areaDesc`.

### 7.5 Persistencia (Fase 1, opcional)

Solo cuando haga falta historial o rapidez: tabla aditiva `alerta_externa` (snapshot) con `fuente, idFuente` únicos, `payload` normalizado, `publicadoEn, obtenidoEn, expira`, índice por `expira`. **Es una migración de schema** (T2 `/sdd`) y entra en la **cola de migraciones** del plan maestro (hoy M1 geo, M2 consentimiento, M3 SOS): sería **M4**, nunca en paralelo. Retención corta (p. ej. 30 días) con purga en el cron existente. **Sin referencias a `Caso`.** Esta tabla es opcional: **la Fase 0 funciona sin ella.**

Sobre `TipoIncidente` (SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO): el enum actual **no tiene** tsunami, volcán, ciclón/meteomarina ni sequía. Ampliar un enum de Postgres es un cambio de schema; para la Fase 0 el módulo usa su propio tipo `amenaza` (sin tocar la base de datos) y la alineación con `Incidente.tipo` queda a decisión (D7), coordinada con los informes hermanos de esta ronda sobre catástrofes y persona atrapada.

### 7.6 Banderas y apagado

- `ALERTAS_EXTERNAS` (global; **por defecto apagada**, valores `off|on`): apagada = **cero peticiones salientes** y la página `/alertas` no se enlaza desde ningún sitio. Se lee con el mismo patrón fail-fast de `src/lib/env.ts` (zod, un solo lugar). Interruptor de emergencia: cambiar la variable en Vercel y redesplegar (no hay recarga en caliente en serverless; si se quiere apagar sin redespliegue, valor en base de datos con `AjusteSistema`: **otra decisión**, D8).
- `ALERTAS_FUENTES` (lista de ids habilitados, p. ej. `ideam-cap,usgs,gdacs`): una fuente sospechosa se apaga sola sin tocar el resto.
- `FIRMS_MAP_KEY`: secreto, opcional; sin ella el adaptador FIRMS no se carga.
- Límites del plan maestro: `env.ts` y `sitio.ts` tienen **un dueño por iteración**; estos cambios son pequeños pero **deben pedirse al dueño**, no hacerse en paralelo.

### 7.7 Pruebas (invariantes que rompen el build, REGLA #9)

1. **Contrato por fuente** con fixtures reales grabados (CAP IDEAM con polígono ilegible, índice vacío, `status=Test`, `msgType=Cancel`, vencida; GeoJSON USGS; página GDACS de 100). Los fixtures **de datos CC BY-SA** llevan archivo `LICENCIA` aparte.
2. **R5:** ninguna alerta `Test/Exercise/Draft`, cancelada o vencida llega a la UI.
3. **R6:** con reloj simulado, dato más viejo que `frescuraMaxSegundos` se oculta y aparece el aviso.
4. **R2/R3:** el componente de tarjeta falla si falta el texto fijo; lista de frases prohibidas ("ayuda en camino", "llegaremos", "rescate en X minutos").
5. **R7:** test que inspecciona las URL salientes y falla si contienen coordenadas con precisión mayor a la de un centroide municipal.
6. **R8:** test que recorre `/sos`, `/solicitar` y `/seguimiento` y falla si importan algo de `alertas-externas`.
7. **Seguridad:** `http.ts` rechaza hosts fuera de la lista, redirecciones a otro host, respuestas mayores al tope y XML con DTD/entidades.
8. **Bandera:** con `ALERTAS_EXTERNAS=off` ningún `fetch` externo se ejecuta (espía sobre `fetch`).
9. **Contrato de licencia:** cada fuente del registro tiene `atribucion` y `licencia` no vacías y se muestran en la página.

### 7.8 Observabilidad (lineamientos de datos)

Registrar por fuente (sin PII, `src/lib/log.ts` ya scrubea): `fuente, estado (ok|degradado|caído), obtenidoEn, nAlertas, bytes, duracionMs`. Alarma cuando una fuente supera su `frescuraMaxSegundos` o cuando `nAlertas` cae a 0 de forma anómala sostenida (dimensión **volumen** de la puerta de calidad de datos). Lineage: cada alerta lleva `fuente`, `urlOficial` y `obtenidoEn`.

---

## 8. Qué construir YA y qué después

### Fase 0 - YA (sin migración, sin llaves, sin permiso de terceros)

| Tarea | Talla (estimación mía) | Criterio de aceptación |
|---|---|---|
| T-A1 Contrato, registro de fuentes, `http.ts` seguro, banderas | M | Tests 7.7 (3, 7, 8, 9) en verde |
| T-A2 Adaptador IDEAM CAP (Atom + CAP 1.2, es-CO) | M | Fixtures reales; polígono ilegible tolerado; R5 |
| T-A3 Adaptador USGS (recuadro Colombia y vecinos, M>=4,5) | S | `status` y `updated` visibles |
| T-A4 Adaptador GDACS (EQ/TC/FL/VO/DR; solo naranja/rojo en UI) | S | Atribución CC BY 4.0 + aviso "automático" |
| T-A5 Página `/alertas` + franja en `/recursos` + estados "vigente/sin alertas/desconocido" | M | R2, R4, R6, regla 4.2.4; axe 0 serious/critical; 320 a 1920 px |
| T-A6 Medir latencia y tamaño real desde Vercel a IDEAM/USGS/GDACS | S | Cifras en el PR; ajusta TTL y presupuesto |

Condición previa: banderas apagadas por defecto en producción hasta que Cristian apruebe el copy (D1, D2).

### Fase 1 - DESPUÉS (con dependencia explícita)

| Elemento | Dependencia |
|---|---|
| FIRMS | Alguien registra la MAP_KEY con correo del proyecto (D3) |
| NOAA/PTWC tsunami | Decidir si se muestra y cómo enlazar a DIMAR (D2); revisar protocolo vigente |
| Tabla `alerta_externa` (M4) | Cola de migraciones; `/sdd` T2 |
| `UngrdApi` | Respuesta escrita de IDEAM sobre uso y licencia (D5) |
| Datos de estación (lluvia/nivel) como contexto | Abogado sobre CC BY-SA (D6); rótulo de frescura |
| Contexto en panel de coordinación | Diseño con una organización real; no automatiza decisiones |
| Open-Meteo para coordinadores | D4 (¿uso comercial?) |
| Adaptador CAP genérico + directorio OMM (otros países) | Informe 03 define qué países entran; revisión de idioma (informe 04) |

### Fase 2 - NO / solo con permiso

ReliefWeb como fuente (necesita permiso), SGC por raspado (nunca), Cell Broadcast (no accesible), Meteoalarm/EONET (sin valor), push de alertas (fuera de R1).

---

## 9. Decisiones que son de Cristian

| # | Decisión | Mi recomendación |
|---|---|---|
| D1 | ¿Se abre `/alertas` en la primera entrega o se deja detrás de bandera hasta revisar el copy con un experto en gestión del riesgo? | Construir ya, **bandera apagada** hasta revisión del texto de la sección 4.3. |
| D2 | ¿Alertas dentro de `/sos` o del flujo de solicitud? | **No** (R8). Excepción solo con evidencia de usuarios. |
| D3 | Correo/cuenta del proyecto para registrar la MAP_KEY de FIRMS y contacto genérico para el `User-Agent` | Cuenta del proyecto, no personal. |
| D4 | ¿Open-Meteo gratuito es compatible con GitHub Sponsors y vitrina para empresas ("uso comercial/promocional")? | No usarlo en producción hasta aclararlo con ellos o pagar el plan. No es necesario para la Fase 0. |
| D5 | Escribir a IDEAM (uso del feed y de `UngrdApi`, licencia, contacto técnico) y a SGC (canal formal para sismos/volcanes), y a GDACS (licencia contradictoria) | Sí; es gratuito y convierte a Puente en "usuario conocido". Enviar los correos lo hace él. |
| D6 | Abogado: CC BY-SA 4.0 (derivados), CC BY 4.0, ReliefWeb sin redistribución, atribución obligatoria | Incluir en la revisión del informe 06. |
| D7 | ¿Ampliar `TipoIncidente` (tsunami, volcán, ciclón, sequía, etc.) o mantener `OTRO` + etiqueta? Es cambio de schema | Esperar a los informes hermanos sobre catástrofes; hasta entonces el módulo usa su propio tipo. |
| D8 | Interruptor de apagado: variable de entorno + redespliegue o un ajuste en base de datos | Variable de entorno en Fase 0; ajuste en BD si hay piloto real. |
| D9 | Plan de Vercel (Pro) si se quiere precalentar la caché por cron y cumplir términos de uso comercial | Ya es decisión abierta en el informe 11; no bloquea la Fase 0. |

---

## 10. No verificado

- Términos de uso, límites de petición, `ETag` y estabilidad del sitio de IDEAM (`alertascap.ideam.gov.co`); licencia de la `UngrdApi`.
- Si el SGC ofrece API o servicio FDSN público; estado oficial de volcanes en formato máquina; si el SGC permite acceso automatizado.
- Retraso de publicación de USGS tras un sismo; completitud de USGS por debajo de M4,5 fuera de EE. UU.; diferencia real de magnitudes con SGC.
- Significado exacto de la etiqueta `WF` en GDACS (supongo incendio forestal); licencia correcta de GDACS (feeds se contradicen).
- Cota exacta de latencia FIRMS (NASA dice 60 min para RT; fuentes secundarias hablan de hasta 3 h); texto actual de citación de FIRMS; falsos positivos por quemas agrícolas en Colombia.
- Términos de NOAA para sus feeds de tsunami; versión vigente del protocolo SNDAT posterior a 2022; si el CNAT de DIMAR publica en formato máquina.
- Cell Broadcast de desastres en Colombia: si opera, con qué cobertura y si es CAP-compatible; texto vigente de Res. CRC 6141/2021 tras la 8030/2025.
- Límites de tasa y token de aplicación de Socrata (datos.gov.co); contenido y licencia del recurso "Evaluación satelital de daños Cali_ Sismo 2026".
- Límites de llamadas de ReliefWeb; si se concede `appname` a un proyecto de código abierto.
- Términos de EONET y de Meteoalarm; si Vercel Hobby permite este uso (informe 11 deja abiertos los términos); API exacta de caché en Next 16.5.1 para `fetch` sin `cacheComponents` (leer `node_modules/next/dist/docs` antes de implementar).
- Guía oficial de réplicas (qué se puede decir al público); número local de emergencias por país: lo cubre el informe 04, no se re-verificó aquí.

---

## 11. Fuentes consultadas (2026-12-15)

Primarias leídas o probadas en vivo:
- IDEAM CAP: https://alertascap.ideam.gov.co/ospa/xml (y mensajes `.../ospa/xml/cap/<hash>.xml`); IDEAM `UngrdApi`: https://alertascap.ideam.gov.co/UngrdApi/alertas?tipoAlerta=INCENDIOS
- OMM, Registro de Autoridades de Alerta: https://alertingauthority.wmo.int/rss.xml , https://alertingauthority.wmo.int/authorities.php?recId=32
- IDEAM datos abiertos: https://bart.ideam.gov.co/ospa/DatosAbiertos/Alertas_Deslizamientos/ ; datos.gov.co: https://www.datos.gov.co/api/views/h4gs-wsmg.json , `/vnzc-4d6e`, `/m3en-ptx7`, `/3e2y-7ych`, `/s54a-sgyg`, `/wwkg-r6te`; catálogo https://www.datos.gov.co/api/catalog/v1
- SGC: https://www2.sgc.gov.co/Paginas/aplicaciones-sismos.aspx (y 403 en https://www.sgc.gov.co/sismos); FDSN CM: https://www.fdsn.org/networks/detail/CM
- CRC Res. 6141/2021 (normograma): https://normograma.mintic.gov.co/mintic/compilacion/docs/resolucion_crc_6141_2021.htm ; Decreto 1428/2024: https://normograma.mintic.gov.co/mintic/compilacion/docs/decreto_1428_2024.htm ; Res. CRC 8030/2025: https://cancilleria.gov.co/normograma/compilacion/docs/resolucion_crc_8030_2025.htm
- DIMAR, Protocolo de detección y alerta por tsunami (2022): https://www.dimar.mil.co/sites/default/files/noticias/PROTOCOLO%20DETECCIO%C3%ACN%20Y%20ALERTA%20POR%20TSUNAMI_%20FIRMADO_11-02-2022.pdf (leído solo por extractos de búsqueda)
- USGS: https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php , https://earthquake.usgs.gov/fdsnws/event/1/ , https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits
- GDACS: https://www.gdacs.org/gdacsapi/swagger/v1/swagger.json , https://www.gdacs.org/xml/gdacs_cap.xml , https://www.gdacs.org/xml/rss.xml , https://www.gdacs.org/documents/2025/GDACS_Terms_of_use_Mar_25.pdf , https://www.gdacs.org/About/overview.aspx
- NOAA: https://www.tsunami.gov/events/xml/PHEBCAP.xml , https://www.tsunami.gov/events/xml/PHEBAtom.xml , https://www.tsunami.gov/events/xml/PAAQCAP.xml
- NASA FIRMS: https://firms.modaps.eosdis.nasa.gov/api/area/ ; guía VIIRS 375 m: https://www.earthdata.nasa.gov/s3fs-public/2025-06/VIIRS_C2_AF-375m_User_Guide_1.2.pdf (extractos de búsqueda)
- Copernicus EMS: https://mapping.emergency.copernicus.eu/terms-and-conditions/ ; https://rapidmapping.emergency.copernicus.eu/backend/dashboard-api/public-activations/
- ReliefWeb: https://apidoc.reliefweb.int/ , https://reliefweb.int/terms-conditions
- HDX: https://docs.humdata.org/about/data-licenses , https://docs.humdata.org/about/hdx-terms-of-service/hapi-terms-of-service (extracto de búsqueda), https://data.humdata.org/api/3/action/package_search
- Open-Meteo: https://open-meteo.com/en/terms , https://api.open-meteo.com/v1/forecast , https://flood-api.open-meteo.com/v1/flood
- NASA EONET: https://eonet.gsfc.nasa.gov/api/v3/events ; Meteoalarm: https://www.meteoalarm.org/en/live/page/terms-and-conditions (no legible)
- Vercel (cron y límites): documentación citada en `11-arquitectura-seguridad.md` §8 (consultada 2026-12-15)
- Repo: `prisma/schema.prisma`, `vercel.json`, `package.json`, `src/app/api/cron/purga/route.ts`, `src/lib/env.ts`, `node_modules/next/dist/docs/app/getting-started/caching.md`

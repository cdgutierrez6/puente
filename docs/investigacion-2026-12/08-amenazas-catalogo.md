# 08 - Catálogo de amenazas naturales para Puente (y la persona atrapada)

Fecha de consulta de todas las fuentes: **2026-12-15**. Autor: investigación con `po-senior` (qué construir y en qué orden) y `arquitecto-senior` (límites, migración, riesgo). Es investigación y diseño: **no se editó código ni archivos existentes**; solo se creó este informe.

Pedido del dueño (Cristian): Puente debe servir para **cualquier catástrofe natural**, no solo terremotos, y tener muy en cuenta a la **persona atrapada o enterrada** (escombros, derrumbe, deslizamiento, avalancha, vehículo, inundación). "Algo muy completo".

Convenciones: **[Sn]** = fuente de la sección 1. **VERIFICADO** = abrí la fuente primaria y leí el dato. **SECUNDARIO** = solo vi el dato en un resultado de búsqueda o prensa que cita a la autoridad; abrir la fuente antes de publicar. **NO VERIFICADO** = no lo pude confirmar; no se debe publicar como hecho.

---

## 0. Veredicto en 14 líneas

1. **El código casi no depende del tipo de amenaza.** Solo `src/core/demo/sembrar.ts` escribe `tipo: "SISMO"`; ninguna rama de `src/core` lee `Incidente.tipo`. Extender `TipoIncidente` es barato **en código**; lo caro y lo riesgoso es el **contenido** (guía de seguridad con cita) y el **índice de zona**.
2. **Bug latente ya presente:** `core/zones/computo.ts` toma la capa `amenaza` de `ZonaBase.amenaza`, que es la **amenaza sísmica NSR-10 (Aa)**, para **cualquier** incidente. Un incidente `INUNDACION` hoy se puntúa con la amenaza sísmica del municipio. Debe corregirse **antes** de abrir otros tipos (sección 6.4).
3. **TipoIncidente solo se amplía añadiendo** (REGLA #6.0): 10 valores nuevos propuestos; `INCENDIO` queda como está (no se renombra) y se añade `INCENDIO_FORESTAL`.
4. **Un incidente real es compuesto** (sismo → tsunami + deslizamientos; ciclón → inundación + deslizamiento; lluvia → deslizamiento → avenida torrencial). Un solo `tipo` no alcanza: se propone `amenazasAsociadas` (arreglo, aditivo).
5. **Hay cuatro patrones de coordinación**, no uno (sección 3): impacto súbito sin aviso, evacuación anunciada, lenta, y por oleadas. El patrón decide qué pantalla y qué fase tiene sentido.
6. **Fase `ALERTA` (antes del impacto)** es la única adición de fase propuesta. Sin ella, para tsunami, ciclón, erupción en alerta naranja o incendio forestal Puente no tiene nada que coordinar hasta que ya hay víctimas, y el índice de zona (que se alimenta de solicitudes) queda vacío.
7. **La persona atrapada no es una categoría; es una modalidad.** `RESCATE_BUSQUEDA` hoy mezcla escombros, lodo, vehículo, aislamiento por agua y personas desaparecidas. Se propone un enum nuevo `ModalidadAtrapamiento` y la bandera `flagAislados` (sección 5). Determina **quién** responde (USAR/bomberos/rescate acuático), no solo cuánto pesa.
8. **Honestidad sobre los tiempos:** la regla popular de "las 72 horas" **no** la pude confirmar en fuente primaria (NO VERIFICADO). La supervivencia en avalancha de nieve cae **en minutos** y los estudios discrepan (sección 5.3). Puente no puede prometer nada en esa ventana; su valor está en antes (preparación), después (coordinación de ayuda) y en no estorbar al 123.
9. **Puente no es autoridad de alerta.** El protocolo colombiano de tsunami dice que los boletines técnicos van **solo** a las entidades del sistema y que **la UNGRD** genera el mensaje público [S3, §14]. Puente **enlaza** a la fuente oficial con "verificado a las HH:MM"; **no reemite ni inventa alertas**.
10. **Fuentes legibles por máquina verificadas:** solo USGS (GeoJSON, actualizado cada minuto) [S18] y GDACS (API, ≤100 registros por consulta, exige citar la fuente) [S17]. De IDEAM, SGC, DIMAR y UNGRD **no confirmé** un feed CAP público (NO VERIFICADO; IDEAM sí figura en el registro de autoridades de alerta de la OMM [S22]).
11. **Aplicabilidad Colombia:** ALTA para sismo, deslizamiento, inundación, avenida torrencial, incendio forestal, volcán, tormenta severa y tsunami del Pacífico; MEDIA para ciclón (Caribe/San Andrés), sequía/El Niño y heladas; no verificada para ola de calor y avalancha de nieve (sección 7).
12. **Hoy importa una:** hay un episodio El Niño en curso (IDEAM, vía prensa, SECUNDARIO) con los "meses de fin de año" como los más críticos para incendios y sequía. La guía de Puente que solo habla de sismo estaría callada justo en la amenaza activa.
13. **Orden propuesto (MoSCoW, sección 9):** Must = catálogo único de amenazas + guía multi-amenaza con cita + `ModalidadAtrapamiento`; Should = categorías nuevas, capa de amenaza por tipo, fase `ALERTA`; Could = feeds USGS/GDACS; Won't = alertas propias, predicción, promesas de rescate.
14. **Lo que hay que pedirle a Cristian:** 7 decisiones (sección 10), la más sensible es si se publica consejo de autoridades **extranjeras** (Ready.gov) mientras no se consiga el equivalente colombiano.

---

## 1. Fuentes (consultadas 2026-12-15)

| ID | Fuente | Qué usé | Estado |
|---|---|---|---|
| S1 | SGC, estados de alerta volcánica: https://www2.sgc.gov.co/Paginas/estados-de-alerta-volcanes.aspx | Definición de Verde/Amarillo/Naranja/Rojo | VERIFICADO (la página no trae fecha ni lista de volcanes) |
| S2 | SGC, "Colombia es un país en riesgo de tsunamis" (5-nov-2023): https://www2.sgc.gov.co/Noticias/Paginas/Colombia-es-un-pais-en-riesgo-de-tsunamis.aspx | Fuentes Pacífico/Caribe, 1906 y 1979, umbral M ≥ 6.0, "evacuar por su cuenta" | VERIFICADO |
| S3 | DIMAR/SNDAT, Protocolo Nacional de Detección y Alerta de Tsunami, v3, 2022: https://www.dimar.mil.co/sites/default/files/noticias/PROTOCOLO%20DETECCIO%C3%ACN%20Y%20ALERTA%20POR%20TSUNAMI_%20FIRMADO_11-02-2022.pdf | Estados, umbrales, difusión, cancelación | VERIFICADO (texto extraído del PDF; la tabla de umbrales salió ambigua) |
| S4 | IDEAM, Comunicado especial inicio temporada de ciclones 2026 (2-jun-2026): https://ideam.gov.co/sites/default/files/prensa/boletines/2026-06-02/comunicado_de_inicio_de_temporada_mtct_02062026.pdf | Temporada, MTACT, estados no consecutivos | VERIFICADO |
| S5 | Ready.gov, Hurricanes: https://www.ready.gov/hurricanes | Evacuar si lo ordenan | VERIFICADO (autoridad de EE. UU.) |
| S6 | Ready.gov, Floods: https://www.ready.gov/floods | Agua en movimiento, vehículo, atrapado en edificio | VERIFICADO (EE. UU.) |
| S7 | Ready.gov, Landslides and debris flow: https://www.ready.gov/landslides-debris-flow | Señales, "subir la ladera", no entrar al área | VERIFICADO (EE. UU.) |
| S8 | Ready.gov, Volcanoes: https://www.ready.gov/volcanoes | Ceniza, N95, techo | VERIFICADO (EE. UU.) |
| S9 | Ready.gov, Wildfires: https://www.ready.gov/wildfires | Evacuar, humo, atrapado | VERIFICADO (EE. UU.) |
| S10 | Ready.gov, Extreme heat: https://www.ready.gov/heat | Golpe de calor | VERIFICADO (EE. UU.; umbrales en °F) |
| S11 | Ready.gov, Tsunamis: https://www.ready.gov/tsunamis | No esperar la orden | VERIFICADO (EE. UU.; cifras de altura/distancia son de EE. UU.) |
| S12 | Ready.gov, Thunderstorms and lightning: https://www.ready.gov/thunderstorms-lightning | "Si truena, adentro" | VERIFICADO (EE. UU.) |
| S13 | Ready.gov, Drought: https://www.ready.gov/drought | Solo ahorro de agua | VERIFICADO (poco útil: no cubre salud ni alimentos) |
| S14 | Ready.gov, Winter weather: https://www.ready.gov/winter-weather | Hipotermia, CO, vehículo | VERIFICADO (EE. UU.) |
| S15 | Ready.gov, Earthquakes: https://www.ready.gov/earthquakes | Atrapado: golpear tubería, silbato; réplicas | VERIFICADO (EE. UU.) |
| S16 | OASIS, CAP 1.2: https://docs.oasis-open.org/emergency/cap/v1.2/CAP-v1.2-os.html | Categorías, urgencia, severidad, certeza | VERIFICADO |
| S17 | GDACS: https://www.gdacs.org/About/overview.aspx y "GDACS API quick start" (swagger: https://www.gdacs.org/gdacsapi/swagger/index.html) | Operador, API, términos | VERIFICADO (el PDF del quick start lo leí de la caché de herramientas de la sesión; no registré su URL exacta) |
| S18 | USGS, feeds GeoJSON: https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php | Formatos, frecuencia, campos `alert`, `tsunami` | VERIFICADO (la página no explica el significado de `alert`/`tsunami`) |
| S19 | INSARAG, nota médica "Crush Syndrome" v1.3, mar-2023: https://www.insarag.org/wp-content/uploads/2023/03/Attachment-C-MWG-The-Medical-Management-of-the-Entrapped-Patient-with-Crush-Syndrome-final-draft-March-2023.pdf | Definición, alcance (guía para equipos USAR) | VERIFICADO en lo citado; no verifiqué las recomendaciones de tratamiento |
| S20 | IFRC, PAPE mensajes clave, "Corrimientos de tierras y flujos de escombros" (versión en español) | Señales, lluvia detonante, "horas o días después" | VERIFICADO el texto; URL del archivo exacto NO confirmada (candidato: https://preparecenter.org/wp-content/sites/default/files/guia_de_sensibilizacion_y_educacion_publica_mensajes_claves-espa.pdf) |
| S21 | UNGRD vía prensa: https://www.elheraldo.co/colombia/2024/12/26/incendios-e-inundaciones-las-emergencias-mas-frecuentes-en-2024/ ; PAHO: https://www.paho.org/es/monitoreo-amenazas-naturales/monitoreo-amenazas-naturales-27-agosto-2026 | Balance 2024; incendios 2026 | SECUNDARIO (no abrí el balance de la UNGRD) |
| S22 | OMM, registro de autoridades de alerta, Colombia: https://alertingauthority.wmo.int/authorities.php?recId=32 | IDEAM registrado (geofísica, meteorología, fuego) | SECUNDARIO (resultado de búsqueda) |
| S23 | Supervivencia en avalancha: https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2824053 ; https://www.cmaj.ca/content/183/7/789 ; https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Unfaelle_Schadenlawinen/Unfallberichte_Publikationen/Englisch/Eidenbenz_2021.pdf | Curvas de supervivencia | SECUNDARIO (resúmenes de búsqueda) |
| S24 | OMS, calor: https://who.int/mega-menu/health-topics/popular/excessive-heat ; https://www.who.int/europe/news/item/01-08-2024-statement--heat-claims-more-than-175-000-lives-annually-in-the-who-european-region--with-numbers-set-to-soar | Mortalidad por calor | SECUNDARIO |
| S25 | UNDRR/ISC, Hazard Information Profiles (2025): https://www.undrr.org/publication/2025-update-undrr-isc-hazard-information-profiles-hips | 281 amenazas en 8 tipos | SECUNDARIO |
| S26 | SGC + U. Javeriana, guía de zonificación de avenidas torrenciales: https://www2.sgc.gov.co/Noticias/Paginas/SGC-y-U-Javeriana-construyen-Gu%C3%ADa-Metodol%C3%B3gica-para-Zonificacion-de-Amenaza-por-Avenidas-Torrenciales.aspx | Definición de avenida torrencial | SECUNDARIO |
| S27 | IDEAM, visor FEWS: https://fews.ideam.gov.co/visorfews/nacional ; alertas por creciente súbita/inundación (documentos en ideam.gov.co) | Existencia de alertas por color | SECUNDARIO (no abrí los PDF; excedían el límite de la herramienta) |
| S28 | Informes internos: `04-numeros-emergencia-e-i18n.md` (123 verificado contra CRC), `02-sos.md`, `11-arquitectura-seguridad.md`, `20-plan-maestro.md` | Contexto y reglas | Internos |

**Falló la consulta de:** NHC (HTTP 403), PDF de alertas IDEAM (límite de tamaño), Ley 1523 de 2012 en Función Pública (certificado). Esos puntos están marcados NO VERIFICADO abajo.

---

## 2. Estado actual del repo (hechos leídos, no supuestos)

| Hecho | Dónde | Consecuencia |
|---|---|---|
| `enum TipoIncidente { SISMO INUNDACION DESLIZAMIENTO INCENDIO OTRO }` | `prisma/schema.prisma` | Base a extender |
| `TipoIncidente` **no** está espejado en `src/core/domain/enums.ts` ni en `enums-prisma-parity.test.ts` (sí lo están `CategoriaNecesidad`, `FaseIncidente`, etc.) | `core/domain/enums.ts` y su test | Hueco de invariante: se añade `TIPOS_INCIDENTE` y su fila de paridad **antes** de ampliar |
| `enum CategoriaNecesidad`: RESCATE_BUSQUEDA, MEDICO, AGUA_POTABLE, ALIMENTOS, REFUGIO, HIGIENE, COMUNICACION, OTROS | schema | Faltan evacuación, animales, limpieza, protección térmica |
| `ItemDeAyuda.flagAtrapados`, `flagHeridos`, `flagNinos`, `flagAdultosMayores`, `flagDiscapacidad`, `flagEmbarazadas` | schema | Hay bandera de atrapado, **no** modalidad ni aislamiento |
| `FaseIncidente`: AGUDA, RECUPERACION, CERRADO; `PESOS_POR_FASE: Record<Exclude<FaseIncidente,"CERRADO">, …>` | `core/zones/contract.ts` | Añadir una fase obliga (por compilación) a definir sus pesos: bueno |
| `ZonaBase.amenaza` = "Aa NSR-10 / 0.40, cap 1.0 — amenaza sísmica 0..1"; `exposicion` "hoy null" | schema, `datos-base.ts` | Una sola capa de amenaza, sísmica; exposición sin datos |
| `computo.ts` usa `base?.amenaza ?? CAPA_NEUTRA` sin mirar `incidente.tipo`; el índice solo existe para municipios **con solicitudes** | `core/zones/computo.ts` | Bug latente + índice reactivo (vacío antes del impacto) |
| `triage/reglas.ts`: `RESCATE_BUSQUEDA` por "atrapad, sepultad, derrumb, escombro, enterrad…"; `PALABRAS_CRITICO_VIDA`; **"frio" → REFUGIO** | `core/triage/reglas.ts` | Vocabulario centrado en sismo; "frío" sería hipotermia en una ola de frío |
| `PESO_CATEGORIA: Record<CategoriaNecesidad, number>` y `resultadoModeloSchema` (zod `z.enum(CATEGORIAS_NECESIDAD)`) | `core/triage/prioridad.ts`, `schema.ts` | Una categoría nueva rompe la compilación hasta definir peso: bueno |
| La guía de seguridad (`src/content/informacion.ts`) y `/recursos` hablan de sismo ("Durante y justo después del sismo", SGC `sismo.sgc.gov.co`) | `src/content/informacion.ts` | Contenido por amenaza inexistente |
| `Caso.codMpio` solo Colombia (plan maestro D8) | schema | El catálogo mundial vale para guía/alerta, no para casos fuera de Colombia en el piloto |

---

## 3. Modelo conceptual: cuatro patrones de coordinación

Lo que cambia de una amenaza a otra no es el nombre sino **cuándo hay aviso y cuánto dura**. Las 14 fichas de la sección 4 se agrupan en cuatro patrones.

| Patrón | Amenazas | Aviso previo | Qué hace Puente | Fase típica | Peligro de diseño |
|---|---|---|---|---|---|
| **P1 Impacto súbito sin aviso** | sismo (el evento), avenida torrencial/creciente súbita, deslizamiento rápido, avalancha, tormenta severa, tsunami **local** | Ninguno o de minutos | Tras el impacto: casos de rescate/médico, albergues, ayuda por oleadas | AGUDA | Un botón de pánico que nadie atiende (plan maestro: nivel SOS N0/N1/N2) |
| **P2 Evacuación anunciada** | ciclón, erupción con alerta Naranja/Roja, incendio forestal, inundación lenta, tsunami regional/lejano, tsunami en ALERTA | Horas a días | **Antes:** quién no puede evacuar, albergues, zonas de evacuación (enlace a la oficial). **Después:** como P1 | ALERTA → AGUDA | Que Puente "dé la orden" de evacuar; solo la autoridad la da |
| **P3 Lenta** | sequía, ola de calor, ola de frío/helada | Semanas | Necesidades sostenidas (agua, abrigo, salud), no rescate | Larga (sin pico) | Presentar un SOS de rescate donde no aplica |
| **P4 Por oleadas / compuesta** | réplicas, lluvias que repiten, ciclón (surge→inundación→deslizamiento), erupción (ceniza→lahar) | Parcial | Reabrir y reetiquetar el mismo incidente; ofertas y necesidades por oleadas | AGUDA ↔ RECUPERACION | Cerrar un incidente "porque ya pasó" mientras la segunda ola viene |

Evidencia de oleadas en fuente: el protocolo de tsunami dice que los estados **no son consecutivos** y que, tras la CANCELACIÓN, el municipio solo inicia la evaluación si **durante dos horas** el área no sigue afectada por ondas o fuertes corrientes [S3, §13]; el mensaje de IFRC señala que los deslizamientos pueden ocurrir "horas o días" después del detonante [S20]; Ready.gov indica que a un deslizamiento suele seguirle una inundación [S7]; Ready.gov, tras un sismo, pide esperar réplicas [S15].

### 3.1 Fases por amenaza: no copiar el estado oficial al modelo

Los estados oficiales **no** son una escala común ni son secuenciales:

| Autoridad | Estados | Nota |
|---|---|---|
| SNDAT tsunami [S3] | INFORMATIVO, VIGILANCIA, ADVERTENCIA, ALERTA, CANCELACIÓN | "Los estados no son consecutivos" |
| SGC volcanes [S1] | Verde, Amarillo, Naranja, Rojo | Sin números desde sept-2023; cualquier volcán puede pasar a Rojo sin pasar por Naranja (resumen de prensa del cambio, SECUNDARIO) |
| MTACT ciclones [S4] | Protocolo de alertas por estados; hoy INFORMATIVO. Los estados no son consecutivos y la MTACT puede crear estados para escenarios no definidos | De los estados intermedios solo vi el nombre INFORMATIVO |
| IDEAM hidrológico/incendios [S27] | Alertas por color (amarilla/naranja/roja) | Definiciones exactas NO VERIFICADAS |
| CAP (estándar) [S16] | urgencia, severidad, certeza | Vocabulario común posible para el campo `estadoOficial` |

**Decisión de diseño:** `FaseIncidente` es **la fase de la coordinación de Puente** (decidida por un humano), no un espejo de la alerta oficial. El estado oficial se guarda aparte (sección 6.5) y se muestra con su fuente y su hora.

---

## 4. Catálogo: ficha por amenaza

Formato de cada ficha: **Inicio** · **Fases** (alerta, impacto, respuesta, recuperación) · **Necesidades típicas** · **Qué cambia en la coordinación** · **Persona atrapada** · **Fuente oficial que alerta** · **Colombia / mundo** · **Mensajes de autoridad citados** · **Notas Puente**. "Mensaje de autoridad" se cita; el copy final lo revisa un humano y, para Colombia, se busca el equivalente de UNGRD/Cruz Roja Colombiana (D-A4).

Regla transversal de copy (aplica a todas): primero "**Llama al número local de emergencia**" (Colombia: 123, verificado contra CRC en el informe 04), nunca "ayuda en camino", nunca tiempos.

### 4.1 Sismo (`SISMO`, existe)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Súbito, sin aviso (P1) con réplicas (P4) |
| Fases | Alerta: ninguna previa útil. Impacto: segundos. Respuesta: rescate de estructuras colapsadas, médico, albergue. Recuperación: evaluación de edificaciones, reconstrucción |
| Necesidades | RESCATE_BUSQUEDA, MEDICO, REFUGIO (casa insegura), AGUA_POTABLE, COMUNICACION; evaluar si es seguro volver |
| Coordinación | Albergues por oleadas (réplicas); verificación estructural antes de volver; riesgo secundario de tsunami en costa (4.2) y deslizamientos (4.5) |
| Persona atrapada | **Escombros / estructura colapsada**: la modalidad que define USAR. Ver 5.1 |
| Fuente oficial CO | SGC, Red Sismológica Nacional (ya citada en `informacion.ts`: `sismo.sgc.gov.co`) |
| Fuente mundial | USGS: feeds GeoJSON por magnitud, actualizados cada minuto; campos `alert` y `tsunami` existen pero la página no define sus valores [S18]. GDACS (código `EQ` aparece en su API) [S17] |
| Aplica | **Colombia: ALTA.** El SGC describe la subducción de la placa Nazca bajo la Sudamericana y el Cinturón de Fuego del Pacífico [S2]. Mundo: sí |
| Mensajes citados | "Si estás atrapado, envía un texto o golpea una tubería o pared"; "cubre tu boca con la camisa y, en vez de gritar, usa un silbato"; espera réplicas [S15]. Tras un sismo en zona de tsunami, ve a tierra alta apenas pare el temblor [S15] |
| Notas | La guía actual de Puente (agacharse, cubrirse) ya existe; hay que sumar el bloque "si estás atrapado" con la cita S15 y validarlo con un equivalente colombiano |

### 4.2 Tsunami (`TSUNAMI`, nuevo)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Local: minutos (P1, sin tiempo para alerta oficial). Regional/lejano: horas (P2) |
| Fases | Alerta: INFORMATIVO → VIGILANCIA → ADVERTENCIA → ALERTA; Impacto: **varias ondas**; Respuesta: tras CANCELACIÓN y 2 h sin ondas/corrientes fuertes, el municipio inicia la evaluación [S3, §13]; Recuperación: EDAN y reconstrucción costera |
| Necesidades | EVACUACION_ASISTIDA (movilidad reducida, turistas), RESCATE_BUSQUEDA (arrastrados), MEDICO, REFUGIO, AGUA_POTABLE (contaminación salina) |
| Coordinación | La ADVERTENCIA ordena cierre de bajamar, playas, malecones y desplazamiento a zonas de menor exposición; la ALERTA ordena evacuar zonas afectables [S3, §8]. **Puente enlaza a la orden local; no la emite.** Zonas de evacuación: mapa oficial del municipio (no se inventa) |
| Persona atrapada | En el agua/escombros costeros; aislados por inundación (flagAislados) |
| Fuente oficial CO | DIMAR-CNAT evalúa; SGC informa el sismo; **UNGRD difunde al público**; boletines técnicos solo a entidades del SNDAT [S3, §14]. Protocolo firmado por entidades SNDAT: SGC, DIMAR, IDEAM, UNGRD, Corporación OSSO (la lista varía según la fuente, SECUNDARIO). **INVEMAR no aparece** en lo que leí; la premisa de la tarea ("INVEMAR/DIMAR para tsunami") no la pude confirmar |
| Fuente mundial | PTWC y USGS alimentan al CNAT [S3, §9]; GDACS código `TS` NO VERIFICADO (solo vi `EQ`, `TC`, `FL` en ejemplos) |
| Aplica | **Colombia: Pacífico ALTA** (Nariño, Cauca, Valle, Chocó), con 1906 (M 8.8) y 1979 (M 8.1) y más de 1000 muertos entre ambos [S2]. **Caribe: sin registros de tsunamis que hayan afectado las costas**, pero posible [S2]. Mundo: sí (Pacífico, Índico, Mediterráneo) |
| Mensajes citados | SGC: si se siente un sismo fuerte, se observa retroceso o aumento repentino del mar, o se oye un ruido extraño del mar, los habitantes costeros "deben evacuar por su propia cuenta aun cuando todavía no haya un reporte oficial" [S2]. Ready.gov: no esperar órdenes; alturas/distancias de EE. UU. (no transplantar) [S11] |
| Umbral | Protocolo: sismo M ≥ 6.0 para fuentes cercanas del Pacífico y M ≥ 7.5 en la fila del Caribe colombiano; **la tabla del PDF salió ambigua en mi extracción** (NO VERIFICADO el mapeo exacto región ↔ umbral; leer §10.1, p. 15) |
| Notas | Contradicción a señalar: SGC y Ready.gov dicen "evacúa sin esperar", el protocolo describe un sistema por estados. No es contradicción real: el aviso oficial no llega a tiempo en tsunami local. Puente debe mostrar **los dos**, con el primero arriba |

### 4.3 Inundación lenta (`INUNDACION`, existe)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Horas a días (P2); riesgo de repetirse por temporada lluviosa (P4) |
| Fases | Alerta: IDEAM por color; Impacto: agua en vías/viviendas; Respuesta: evacuación, albergues, agua potable; Recuperación: limpieza de lodo, salud |
| Necesidades | EVACUACION_ASISTIDA, REFUGIO, AGUA_POTABLE (contaminación), HIGIENE, MEDICO (infecciones, piel), ANIMALES, LIMPIEZA_ESCOMBROS, ALIMENTOS |
| Coordinación | Alerta ofrece tiempo: cola de "no puedo evacuar" antes del pico; albergues; ayuda por oleadas hasta que baje el nivel |
| Persona atrapada | **Aislada por agua** (techo/piso alto) y **vehículo en agua**. Ver 5.2 |
| Fuente oficial CO | IDEAM: alertas por color para crecientes súbitas e inundaciones por área hidrográfica; visor FEWS [S27]. Sus alertas "pueden ser corregidas" y "no son certificación oficial"; los eventos suelen ocurrir en **afluentes** y no en el río principal (SECUNDARIO, texto de resultados de búsqueda) |
| Fuente mundial | GDACS (código `FL` en su API) [S17] |
| Aplica | **Colombia: ALTA.** UNGRD 2024: inundaciones, "aunque menos frecuentes, la mayor afectación humana" (SECUNDARIO [S21]). Mundo: sí |
| Mensajes citados | 15 cm de agua en movimiento pueden derribar a una persona y 30 cm pueden arrastrar un vehículo (Ready.gov da 6 in y 1 ft) [S6]; no caminar, nadar ni conducir en agua de inundación; no pasar barreras [S6]; si estás atrapado en un edificio, sube al nivel más alto, al techo solo si es necesario, señaliza; no entres a un ático cerrado [S6]; después, evitar el agua (contaminación, cables) [S6] |
| Notas | Ver el desacuerdo en 5.2 sobre el consejo del vehículo |

### 4.4 Avenida torrencial y creciente súbita (`AVENIDA_TORRENCIAL`, nuevo)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Súbito, minutos a horas tras lluvia en cuenca de alta pendiente (P1); suele ser noche/madrugada (NO VERIFICADO) |
| Fases | Alerta: lluvia intensa aguas arriba, a veces ninguna; Impacto: flujo de agua + sólidos; Respuesta: rescate, búsqueda, albergue; Recuperación: lodo y reasentamiento |
| Necesidades | RESCATE_BUSQUEDA (sepultados por lodo/escombros), MEDICO, REFUGIO, AGUA_POTABLE, ALIMENTOS, personas desaparecidas |
| Coordinación | Impacto localizado y devastador; ayuda por oleadas; riesgo de nueva avenida |
| Persona atrapada | **Lodo / flujo de detritos**. Ver 5.1 y 5.2 |
| Fuente oficial CO | IDEAM (alerta por creciente súbita), SGC (zonificación de amenaza; término oficial) [S26], UNGRD |
| Aplica | **Colombia: ALTA.** Definición SGC/Javeriana (2021): flujo en cauce de alta pendiente, generado por lluvias intensas, que transporta agua y sólidos y se deposita al llegar a zonas de menor pendiente (SECUNDARIO [S26]). El SGC usa "avenida torrencial" como equivalente a flujo de detritos, p. ej. Quetame (SECUNDARIO). Una revisión académica agrupa creciente súbita, inundación de escombros y flujo de escombros |
| **Terminología** | "**Avalancha**" en el habla colombiana suele designar esto (flujo de lodo/agua) y no la avalancha de nieve: una nota de prensa llama "avalancha" al flujo de deshielo que destruyó Armero en 1985 (SECUNDARIO). La triage y la UI deben mapear "avalancha" → `AVENIDA_TORRENCIAL` en CO, y reservar `AVALANCHA_NIEVE` para otros países (4.13) |
| Mensajes citados | IFRC: en terrenos muy escarpados los flujos de escombros pueden superar 160 km/h [S20]. Ready.gov: si estás en la trayectoria, **sube la ladera lo más rápido posible** [S7] |
| Notas | IDEAM agrupa "crecientes súbitas y/o inundaciones" en el mismo aviso: el mapeo fuente→tipo de Puente es muchos-a-uno y debe ser decisión humana |

### 4.5 Deslizamiento / movimiento en masa (`DESLIZAMIENTO`, existe)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Rápido (flujos) o lento (flujos de tierra); detonado por lluvia o sismo, a veces **horas o días después** (P1/P4) [S20] |
| Fases | Alerta: lluvia acumulada, grietas, señales; Impacto; Respuesta; Recuperación: reasentamiento, estabilidad del talud |
| Necesidades | RESCATE_BUSQUEDA, MEDICO, REFUGIO, EVACUACION_ASISTIDA, ALIMENTOS, vías cortadas → aislados |
| Coordinación | Ayuda llega tarde por vías bloqueadas: `flagAislados` pesa; segunda ola de deslizamientos en la misma lluvia |
| Persona atrapada | **Sepultada por tierra/lodo** o **aislada por vía cortada**. Ver 5.1 |
| Fuente oficial CO | SGC (susceptibilidad y estudios), IDEAM (lluvia), UNGRD, gestión municipal |
| Aplica | **Colombia: ALTA.** UNGRD 2024: movimientos en masa con 70 fallecidos en 704 eventos, la mayor mortalidad (SECUNDARIO [S21]). Una nota de prensa atribuye a IDEAM que casi 70 % del territorio tiene alto riesgo ante lluvias acumuladas (SECUNDARIO, abril 2025) |
| Mensajes citados | Señales: grietas nuevas, puertas que se atascan, árboles inclinados, agua turbia, ruido creciente [S7][S20]. "Quédate despierto durante tormentas que podrían detonar un deslizamiento: muchas muertes ocurren durante el sueño" [S7]. "Más de 7 a 10 cm de lluvia por día o 1 cm por hora pueden provocar aludes de lodo" **es una guía general de IFRC, no un umbral colombiano** [S20]. No entrar al área: "revisa si hay personas heridas o atrapadas **sin entrar** a la zona; dirige a los rescatistas" [S7] |
| Notas | Esa última instrucción (S7) es la más útil para Puente: convierte al ciudadano en **informante de ubicación** y no en rescatista |

### 4.6 Erupción volcánica (`ERUPCION_VOLCANICA`, nuevo)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Anunciado por el estado de alerta, pero puede saltar a Rojo sin pasar por Naranja (P2/P4: ceniza → lahar → ceniza) |
| Fases | Alerta: Verde → Amarillo → Naranja; Impacto: Rojo (erupción mayor en curso); Respuesta: evacuación, ceniza; Recuperación: limpieza, lahares secundarios |
| Necesidades | EVACUACION_ASISTIDA, REFUGIO, AGUA_POTABLE (ceniza), MEDICO (respiratorio), ANIMALES (ganado), LIMPIEZA_ESCOMBROS (ceniza), PROTECCION (mascarillas) |
| Coordinación | Zonas de amenaza alta/media definidas por el SGC; evacuación preventiva antes del Rojo |
| Persona atrapada | Sepultada por lahar/ceniza o en techo colapsado por peso de ceniza; aislada |
| Fuente oficial CO | SGC (estados de alerta). Definiciones [S1]: **Verde** "volcán activo en reposo"; **Amarillo** "con cambios en el comportamiento del nivel base"; **Naranja** "con cambios importantes en los parámetros monitoreados"; **Rojo** "volcán en erupción": columnas eruptivas, flujos piroclásticos y lahares de gran extensión que ponen en riesgo a la población en zonas de amenaza alta o media |
| Fuente mundial | GDACS (código `VO` NO VERIFICADO); Smithsonian GVP (no abierto) |
| Aplica | **Colombia: ALTA** (la prensa del cambio de esquema habla de 25 estructuras volcánicas activas monitoreadas, SECUNDARIO; la página del SGC no da el número). Nevado del Ruiz: la última nota que vi lo da en Amarilla (ene-2026; **el estado de hoy NO VERIFICADO**, puede haber cambiado). Mundo: sí |
| Mensajes citados | N95 certificada; máscara de tela solo como último recurso; **no subas al techo a quitar ceniza**; evita conducir en ceniza densa; sigue órdenes de evacuación y quédate fuera de valles por donde baja el agua [S8] (Ready.gov **no** trata lahares ni flujos piroclásticos) |
| Notas | Puente **no puede mostrar "el color de hoy" como dato propio**: siempre "según el SGC, a las HH:MM, enlace" |

### 4.7 Ciclón tropical / huracán (`CICLON_TROPICAL`, nuevo)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Anunciado con días (P2) y compuesto: oleaje/marejada, viento, lluvia → inundación y deslizamiento (P4) |
| Fases | Alerta (estados MTACT), Impacto, Respuesta, Recuperación (larga en islas) |
| Necesidades | EVACUACION_ASISTIDA, REFUGIO (albergue previo), AGUA_POTABLE, ALIMENTOS, COMUNICACION (se cae la red), ENERGIA, ANIMALES, LIMPIEZA, MEDICO |
| Coordinación | La mayor ganancia de Puente está **antes**: registro de quienes no pueden evacuar y albergues; después, aislamiento de islas |
| Persona atrapada | Aislada por inundación; en vivienda con techo caído; en mar/embarcación (no es caso de Puente) |
| Fuente oficial CO | **Mesa Técnica de Alertas por Ciclones Tropicales (MTACT):** IDEAM, DIMAR, UNGRD, Aerocivil, FAC [S4]. Temporada **1-jun a 30-nov**; MTACT activó el protocolo en estado INFORMATIVO el 2-jun-2026; los estados **no son consecutivos** [S4] |
| Fuente mundial | NHC (no pude abrirlo: HTTP 403; **definiciones de aviso de huracán "watch/warning" y sus horas NO VERIFICADAS en esta sesión**); GDACS código `TC` [S17] |
| Aplica | **Colombia: MEDIA, concentrada en el Caribe insular y el norte.** "Meses de mayor frecuencia: agosto, septiembre y octubre" [S4]; el mismo comunicado, en su gráfica, escribe "agosto-octubre-noviembre" (inconsistencia interna menor; no usar "pico" como dato sin aclararlo). Huracán Melissa 2025 afectó el Caribe y San Andrés mayormente como tormenta tropical y sin tocar tierra en el país (SECUNDARIO). Mundo: ciclón/huracán/tifón son el **mismo fenómeno** con nombres por cuenca: el glosario i18n debe unirlos |
| Mensajes citados | "Un solo sistema es suficiente para causar impactos significativos" [S4]. Ready.gov: evacuar de inmediato si lo ordenan; la marejada es la primera causa de muertes por huracán **en EE. UU.** (dato de EE. UU., no transplantar) [S5] |
| Notas | San Andrés/Providencia es un caso donde "evacuar" puede significar no poder salir de la isla: albergue y suministro previo pesan más que evacuación |

### 4.8 Incendio forestal (`INCENDIO_FORESTAL`, nuevo; `INCENDIO` queda)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Horas a semanas, con cambios por viento (P2/P4) |
| Fases | Alerta: IDEAM por riesgo (alerta roja por municipio); Impacto; Respuesta (evacuación, humo); Recuperación (suelo desnudo → deslizamiento/avenida, ver 4.4) |
| Necesidades | EVACUACION_ASISTIDA, MEDICO (inhalación), REFUGIO, ANIMALES (ganado, fauna), AGUA, PROTECCION (mascarillas) |
| Coordinación | Evacuaciones por sectores que cambian con el viento; humo afecta ciudades lejanas |
| Persona atrapada | Rodeada por fuego/humo (en terreno o vivienda rural) |
| Fuente oficial CO | IDEAM (alertas), UNGRD (reportes), bomberos y CMGRD (atención) |
| Fuente mundial | GDACS (`WF` NO VERIFICADO) |
| Aplica | **Colombia: ALTA y vigente.** 2024: 6.293 incendios y más de 216 mil ha (UNGRD, SECUNDARIO [S21]). 2026 (El Niño): entre el 16-jun y el 6-ago, 438 incendios en 191 municipios, ~7.153 ha (UNGRD, SECUNDARIO); la cifra de superficie varía de 1.195 ha a 27.000 ha según el medio y la fecha (no comparables). **339 o 340 municipios en alerta roja** según el medio. IDEAM proyecta que El Niño se fortalece hasta inicios de 2027 y que fin de año es lo más crítico (SECUNDARIO) |
| Mensajes citados | Evacuar de inmediato si lo ordenan; N95 contra el humo; ante humo sin evacuación, quedarse en un sitio interior seguro o ir a un edificio comunitario con menos humo; si estás atrapado, llama al número de emergencia con tu ubicación y **enciende luces** para que te encuentren [S9] |
| Notas | Ready.gov no trae guía de vehículo atrapado por fuego [S9]; no inventar |

### 4.9 Sequía (`SEQUIA`, nueva)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Lento, meses (P3); se agrava con El Niño |
| Fases | Alerta (pronóstico estacional), impacto gradual, respuesta (racionamiento, carrotanques), recuperación (cultivos, ganado) |
| Necesidades | AGUA_POTABLE, ALIMENTOS, ANIMALES, MEDICO (deshidratación, enfermedades por agua), HIGIENE |
| Coordinación | No hay "rescate" ni pico: Puente es **canal de necesidades sostenidas** y mapa de puntos de agua; riesgo de saturarlo con casos no urgentes |
| Persona atrapada | No aplica |
| Fuente oficial CO | IDEAM (clima, El Niño), UNGRD |
| Aplica | **Colombia: MEDIA** (SECUNDARIO: un informe Banco Mundial/UNFPA 2001-2021 agrupa sequía, avenidas torrenciales y sismos en 7,7 % de los eventos; el 58 % es inundaciones y el 34,3 % movimientos en masa [S21]); mundo: sí, es de las más mortales históricamente (NO VERIFICADO aquí) |
| Mensajes citados | Ready.gov solo trae conservación de agua [S13]: **fuente insuficiente** para salud/alimentos. Buscar guía de OMS/FAO/UNGRD (pendiente) |
| Notas | Prioridad baja: es la amenaza donde Puente aporta menos y donde más fácil es prometer de más |

### 4.10 Ola de calor (`OLA_DE_CALOR`, nueva)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Días (P3) |
| Fases | Alerta (pronóstico), impacto (salud), respuesta (centros de enfriamiento, agua), recuperación mínima |
| Necesidades | MEDICO (golpe de calor), AGUA_POTABLE, PROTECCION_TERMICA, ENERGIA (cortes), visitar adultos mayores solos |
| Coordinación | Redes de vecinos/organizaciones para personas aisladas; sin zonas de evacuación |
| Persona atrapada | Vehículo cerrado (niños/mascotas), vivienda sin ventilación; no es "atrapamiento" estructural |
| Fuente oficial CO | IDEAM. **Su definición oficial de "ola de calor" no la encontré** (NO VERIFICADO) |
| Aplica | Colombia: **NO VERIFICADO** (zonas cálidas del Caribe y Magdalena Medio existen; no hay base aquí para decir cuándo es "ola"). Mundo: sí; OMS estima ~489.000 muertes por calor al año (2000-2019) y +85 % en mayores de 65 entre 2000-2004 y 2017-2021 (SECUNDARIO [S24]) |
| Mensajes citados | Golpe de calor: temperatura > 103 °F (≈39,4 °C), piel roja, caliente y seca sin sudor, pulso rápido, confusión o pérdida de conocimiento → **llamar a emergencias**, mover a la sombra, enfriar con paños fríos [S10]. Nunca dejar niños o mascotas en un auto cerrado [S10]. "Más de 90 °F por 2-3 días" es **umbral de EE. UU.**: no sirve para el trópico |
| Notas | Cuidado con convertir un umbral extranjero en regla de producto |

### 4.11 Ola de frío / helada (`OLA_DE_FRIO`, nueva)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Horas a días (P3), con picos de madrugada |
| Fases | Alerta (IDEAM), impacto (cultivos, hipotermia en quienes duermen a la intemperie), respuesta (abrigo), recuperación (cultivos) |
| Necesidades | PROTECCION_TERMICA (cobijas, ropa), REFUGIO, MEDICO (hipotermia), ALIMENTOS (cosechas perdidas), ENERGIA |
| Coordinación | Poca coordinación de rescate; foco en personas sin techo y zonas rurales altas |
| Persona atrapada | Vehículo varado en frío (en climas con nieve: Ready.gov "quédate dentro" [S14]) |
| Fuente oficial CO | IDEAM (alertas de heladas) |
| Aplica | **Colombia: MEDIA, en tierras altas.** Heladas en el altiplano cundiboyacense y la Sabana de Bogotá; alerta naranja para 2.500-2.900 m de altitud, con riesgo en la madrugada (SECUNDARIO, prensa citando IDEAM, 2025). IDEAM: la afectación mayor recae en cultivos y aeronáutica, con patologías en las personas (cita en prensa). Mundo: tormentas invernales, nieve (ver 4.13 y 4.14) |
| Mensajes citados | Hipotermia: temperatura < 95 °F (35 °C), temblor, confusión, habla arrastrada → abrigar el centro del cuerpo, secar [S14]. Generador: **monóxido de carbono**, solo al aire libre, a más de 20 pies (≈6 m) de ventanas [S14] |
| Notas | **Choque con el código:** `reglas.ts` manda "frio" a `REFUGIO`. En una ola de frío, "hipotermia" debería ser MEDICO/CRITICO_VIDA. Cualquier regla nueva se prueba con corpus es-CO antes de activarse |

### 4.12 Tormenta eléctrica, granizada y vendaval (`TORMENTA_SEVERA`, nueva)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Súbito, de minutos a horas (P1), localizado |
| Fases | Alerta (IDEAM, nowcasting), impacto corto, respuesta (techos, árboles caídos, líneas eléctricas), recuperación |
| Necesidades | REFUGIO (techo volado), MEDICO (rayo, heridos por caída de estructura), ENERGIA, LIMPIEZA, COMUNICACION |
| Coordinación | Impactos pequeños y dispersos: riesgo de ruido y falsos casos; sirve el K-anonimato (UMBRAL 5) |
| Persona atrapada | Bajo árbol/estructura caída; vehículo bajo agua o árbol |
| Fuente oficial CO | IDEAM |
| Aplica | **Colombia: ALTA en frecuencia, baja en gravedad por evento.** UNGRD 2026: 73 vendavales entre los eventos más repetidos (SECUNDARIO). Mundo: sí (granizo, tornado, ráfagas) |
| Mensajes citados | "Cuando truene, entra" (a un edificio o un auto con techo); evita aparatos conectados y agua corriente; no conduzcas por vías inundadas [S12]. Ready.gov **no** cubre primeros auxilios por rayo ni granizo [S12]: **NO VERIFICADO** el consejo "es seguro tocar a la víctima de rayo" (no lo publiques sin fuente) |
| Notas | Tornado, tifón y monzón quedan para el resto del mundo (sección 7) |

### 4.13 Avalancha de nieve (`AVALANCHA_NIEVE`, nueva; resto del mundo)

| Campo | Contenido |
|---|---|
| Inicio / patrón | Súbito (P1) |
| Fases | Alerta (boletines de avalancha de cada país), impacto, rescate entre compañeros, recuperación |
| Necesidades | RESCATE_BUSQUEDA, MEDICO (hipotermia, asfixia), REFUGIO |
| Coordinación | La ventana de rescate se mide en **minutos** (5.3); el rescate organizado casi siempre llega tarde: no hay rol útil de Puente en la primera hora |
| Persona atrapada | **Nieve** (5.3) |
| Fuente oficial | Servicios nacionales de avalanchas (no verificados aquí) |
| Aplica | Colombia: **NO VERIFICADO** que ocurran avalanchas de nieve relevantes en los nevados; el término "avalancha" en CO es otra cosa (4.4). Mundo: Alpes, Rocosas, Himalaya, Andes del sur |
| Notas | No construir UI propia; sí valor en `OTRO`/guía del país y en el catálogo para no mezclar términos |

### 4.14 Otro (`OTRO`, existe)

Cubre lo no listado: tornado, tifón (ya cubierto por ciclón), monzón, tormenta invernal, hundimiento (sumidero), deshielo glaciar (GLOF), crecida de lago, y también emergencias **no naturales** (químico, tecnológico). Reglas:
- Un incidente `OTRO` exige **descripción en texto** y **revisión humana de reclasificación** (el coordinador lo mueve a un tipo del catálogo o lo deja como OTRO con motivo).
- Puente es de **catástrofes naturales**; lo tecnológico/epidemiológico queda como OTRO sin guía propia (Won't, sección 9).
- UNDRR/ISC reporta un catálogo de **281 amenazas en 8 tipos** (hidro-meteorológico, extraterrestre, geológico, ambiental, químico, biológico, tecnológico, social) (SECUNDARIO [S25]). No se adopta entero: sería sobreingeniería. Se **mapea**: cada valor de `TipoIncidente` lleva su categoría UNDRR/ISC y CAP en el catálogo (sección 6.6).

---

## 5. La persona atrapada o enterrada

### 5.1 Modalidades (qué cambia quién responde)

La bandera `flagAtrapados` hoy sirve para subir prioridad (peso 200). Pero "atrapado" significa cosas distintas, con respondedores distintos:

| Modalidad (`ModalidadAtrapamiento`) | Ejemplos | Respondedor probable | Amenazas |
|---|---|---|---|
| `ESCOMBROS_ESTRUCTURA` | Edificio colapsado, losa, muro | USAR (urban search and rescue), bomberos, defensa civil | Sismo, tormenta severa, ciclón, erupción (techo) |
| `MOVIMIENTO_MASA_LODO` | Sepultado por deslizamiento, flujo de detritos, lahar, avenida torrencial | Rescate con estabilización de terreno, bomberos, defensa civil | Deslizamiento, avenida torrencial, erupción |
| `NIEVE` | Bajo avalancha de nieve | Compañeros y rescate de montaña | Avalancha de nieve |
| `VEHICULO` | Auto en agua, bajo lodo o árbol, varado en nieve | Bomberos, rescate acuático | Inundación, avenida, tormenta, ola de frío |
| `AGUA_AISLADO` | En techo o piso alto rodeado de agua; no está "bajo" nada pero no puede salir | Rescate acuático, defensa civil | Inundación, ciclón, tsunami |
| `FUEGO_HUMO` | Rodeado por incendio o con humo | Bomberos | Incendio forestal |
| `OTRA` | Resto | Coordinador decide | Cualquiera |

Fundamento: INSARAG define las capacidades de un equipo USAR para **estructuras colapsadas**; sus guías clasifican equipos ligero, mediano y pesado, y exigen 24 h de operaciones sostenidas por 7 días en un sitio (mediano) y por 10 días en dos sitios simultáneos (pesado) (SECUNDARIO: cita de una evaluación nacional del checklist INSARAG; no abrí el Manual A). **USAR no es el respondedor de una persona sepultada por lodo ni de un aislado por agua**; por eso la modalidad, no solo la bandera, entra al triage.

Además existe `flagAislados` (nuevo): persona que **no está atrapada pero no puede salir** (vía cortada, agua). Hoy el sistema la mezcla con "necesita rescate" o la deja pasar como `OTROS`.

### 5.2 Consejos para la persona atrapada: solo los de autoridad, con su límite

| Situación | Consejo de la fuente | Fuente | Límite / desacuerdo |
|---|---|---|---|
| Bajo escombros (sismo) | Enviar un texto o golpear una tubería o pared; cubrirse la boca con la camisa; usar un silbato en lugar de gritar | Ready.gov [S15] | Fuente extranjera. Debe contrastarse con UNGRD/Cruz Roja Colombiana (D-A4). Ready.gov **no** menciona fósforos |
| Lo que Puente NO dice | "Sácala rápido", "tírala del brazo" | — | La nota INSARAG define el **síndrome de aplastamiento** como "una condición sistémica potencialmente mortal que puede ocurrir **tras la liberación** de una fuerza compresiva" sobre una masa muscular [S19]. Es una guía para equipos USAR, **no para el público**. Qué hacer por el ciudadano en esa situación: NO VERIFICADO. Puente no da instrucciones médicas de extracción; "llama al 123 y no muevas a la persona salvo peligro inmediato" requiere fuente (pendiente) |
| En edificio inundado | Subir al nivel más alto; techo solo si es necesario; señalizar; no entrar a un ático cerrado | Ready.gov [S6] | Extranjera |
| **En vehículo atrapado por agua en movimiento** | "Quédate dentro; si el agua sube dentro del auto, sube al techo" | Ready.gov [S6] | **Posible desacuerdo con otras guías que mandan salir del auto lo antes posible**; no lo comparé con una fuente colombiana (NO VERIFICADO). **No publicar sin validación humana** |
| En la trayectoria de un deslizamiento | Moverse **ladera arriba** lo más rápido posible | Ready.gov [S7] | Extranjera; no aplica si ya estás sepultado |
| Atrapado por incendio | Llamar con la ubicación; encender luces; "la respuesta puede demorar o ser imposible" | Ready.gov [S9] | El texto admite que puede no llegar ayuda: **Puente debe reflejar esa honestidad** sin asustar |
| Sepultado por avalancha de nieve | Rescate por compañeros en minutos | Estudios [S23] | No es un consejo de autoridad; solo contexto |

### 5.3 La ventana de tiempo: lo que se sabe y lo que no

- **"Las 72 horas de oro":** NO VERIFICADO en fuente primaria. Mi búsqueda no halló USGS/FEMA/INSARAG que la sustenten; halló **informes de prensa** de rescates tras 100 a 261 horas en el sismo de Turquía-Siria de 2023 (p. ej. 261 horas, 175 horas, 210 horas), con expertos que los llaman "circunstancias extraordinarias o raras" (SECUNDARIO). Eso muestra que el rescate tardío ocurre; **no mide probabilidades**. Puente no cita "72 horas" en ningún texto.
- **Avalancha de nieve (SECUNDARIO, **los estudios discrepan**):**
  - Análisis suizo: 92 % de supervivencia a 15 minutos (Falk y colaboradores) y la conclusión de que la ayuda de compañeros es lo decisivo.
  - Estudio de EE. UU.: ~91 % si se rescata en los primeros 10 minutos y ~31 % entre 10 y 30 minutos [S23].
  - Datos canadienses: la caída empieza **antes** que en los suizos; se recomienda extricación en menos de 10 minutos [S23].
  - Entierros de 60 minutos o más (Suiza): sobrevive 19 % (27 de 140) [S23].
  - **Conclusión para el diseño:** en esta modalidad la utilidad de una plataforma de coordinación es ≈ 0 en los primeros minutos. Cualquier diseño que sugiera lo contrario es dañino.
- **Estructuras colapsadas:** nada que Puente deba cuantificar. La ventana depende de agua, aire, lesiones y entorno; las guías médicas INSARAG (v1.3, 2023) reconocen que no hay evidencia concluyente y que sus recomendaciones son **consenso** [S19].

### 5.4 Reglas de producto para la persona atrapada (invariantes de Do No Harm)

1. Cualquier pantalla donde el usuario marque "atrapado" muestra **primero** "Llama al número de emergencia local" (en CO: 123) y luego el formulario.
2. **Nunca** "ayuda en camino", "alguien te va a rescatar", ni un tiempo.
3. Se pide lo mínimo para localizar: **dónde está** (descripción libre además de coordenadas, porque sin cobertura el GPS no llega), cuántas personas, si hay respuesta y el **nivel de contacto** (¿responde cuando le hablan?). Evitar preguntas médicas que nadie pueda interpretar.
4. Aislamiento ≠ atrapamiento: `flagAislados` sube prioridad pero no activa el aviso de "atrapado".
5. Si un tercero reporta a alguien atrapado, la vía `TERCERO` + `INTERES_VITAL` ya existe en el schema (plan SOS); se reutiliza.
6. **Sin ayuda de ubicación sin señal:** el reporte se guarda en el dispositivo (PWA, informe 05) y se envía cuando haya señal; el copy dice "se enviará cuando haya conexión", no "enviado".

---

## 6. Cómo extender el modelo (solo añadiendo)

### 6.1 `TipoIncidente`: valores nuevos

| Valor existente | Se conserva | Nota |
|---|---|---|
| SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO | Sí, sin renombrar | `INCENDIO` = incendio genérico/no forestal; semántica documentada en comentario del schema |

| Valor nuevo | Patrón | Prioridad de contenido |
|---|---|---|
| `TSUNAMI` | P1/P2 | Must (costa Pacífica colombiana) |
| `AVENIDA_TORRENCIAL` | P1 | Must (incluye creciente súbita) |
| `ERUPCION_VOLCANICA` | P2/P4 | Must |
| `CICLON_TROPICAL` | P2/P4 | Should |
| `INCENDIO_FORESTAL` | P2/P4 | Must (vigente) |
| `TORMENTA_SEVERA` | P1 | Should |
| `SEQUIA` | P3 | Could |
| `OLA_DE_CALOR` | P3 | Could |
| `OLA_DE_FRIO` | P3 | Could |
| `AVALANCHA_NIEVE` | P1 | Could (mundial) |

Compuestos: `Incidente.amenazasAsociadas TipoIncidente[] @default([])` (aditivo). El `tipo` es la amenaza **primaria**; las asociadas (p. ej. sismo con tsunami y deslizamientos) activan guías y capas adicionales sin crear tres incidentes.

### 6.2 `CategoriaNecesidad`: valores nuevos

| Valor nuevo | Por qué no cabe en las existentes | Prioridad |
|---|---|---|
| `EVACUACION_ASISTIDA` | "No puedo salir de la zona de amenaza" (movilidad reducida, sin transporte, turistas). Es **preventiva** y propia de P2 | Must |
| `ANIMALES` | Ganado y mascotas (Ready.gov lo menciona en volcán y huracán, SECUNDARIO en otros) | Should |
| `LIMPIEZA_ESCOMBROS` | Remover lodo, ceniza y escombros (recuperación; Ready.gov: no involucrar a niños en la limpieza [S6][S8]) | Should |
| `PROTECCION_TERMICA` | Abrigo, sombra, cobijas (frío/calor); hoy "frío" cae en `REFUGIO` | Should |
| `ENERGIA` | Cortes de luz prolongados (ciclón, calor, frío). CO: depende de que las organizaciones la ofrezcan; si nadie, el ítem queda huérfano | Could |
| `APOYO_PSICOSOCIAL` | Después de pérdidas; mejor derivar a servicio oficial | Could |

**No se añade** `PERSONAS_DESAPARECIDAS`: Colombia Te Busca y similares cubren esa necesidad (informe 01); Puente enlaza en vez de competir.

### 6.3 Otros campos aditivos (en `ItemDeAyuda`)

- `modalidadAtrapamiento ModalidadAtrapamiento?` (nullable).
- `flagAislados Boolean @default(false)`.
- (Opcional) `faseAmenaza` NO; la fase vive en el incidente.

### 6.4 Índice de zona por amenaza (el cambio más delicado)

Problema (sección 0, punto 2): una sola capa `amenaza` sísmica. Diseño propuesto:

1. **Nueva tabla `ZonaAmenaza`**: `(codMpio, tipo: TipoIncidente, valor 0..1, fuente, versionFuente, actualizadoEn)` con `@@id([codMpio, tipo])`. `ZonaBase.amenaza` y `aaRaw` **se conservan intactos** (es la capa del `SISMO`).
2. `computo.ts` elige la capa **por `incidente.tipo`**. Si no hay capa para ese tipo, la capa **no se imputa neutra: se excluye de `capasConocidas`** y los pesos se renormalizan (el mecanismo ya existe en `calcularIndiceZona`). Hoy el `?? CAPA_NEUTRA` solo debería aplicarse a `ipm`, no a una capa que no existe para ese peligro.
3. **Test de invariante** (build roja): "un incidente no sísmico nunca lee `aaRaw`/`ZonaBase.amenaza`"; "toda fase tiene pesos que suman 1".
4. **Pesos por patrón y fase** (hipótesis de partida, **no hallazgo**: sin fuente; calibrar con un experto y K de datos reales):

| Patrón | ALERTA (nuevo) | AGUDA | RECUPERACION |
|---|---|---|---|
| P1 súbito | no aplica | actual: impacto 0,5, amenaza 0,2, exposición 0,2, IPM 0,1 | actual: IPM 0,4, resto 0,2 |
| P2 anunciado | amenaza 0,4, exposición 0,35, IPM 0,25, impacto 0 | actual | actual |
| P3 lento | no aplica | impacto 0,3, amenaza 0,3, exposición 0,2, IPM 0,2 | actual |
| P4 compuesto | según la fase vigente | según la fase vigente | según la fase vigente |

5. **Limitaciones heredadas:** (a) el índice solo existe para municipios **con casos**; en ALERTA no hay casos, así que hay que sembrar las zonas desde la **zona de amenaza** (polígono oficial) y no desde solicitudes; (b) `exposicion` hoy es null para todo el país; sin ella, en ALERTA el índice sería `amenaza + IPM` y no distinguiría densidad; (c) disponibilidad **abierta** de mapas de amenaza de SGC/IDEAM/DIMAR por municipio: NO VERIFICADO (la tabla `ZonaAmenaza` admite carga manual y fuente documentada); (d) K-anonimato (UMBRAL 5) deja muchas zonas rurales suprimidas en P3.

### 6.5 Fase `ALERTA` y estado oficial

- **`FaseIncidente.ALERTA`** (valor nuevo). La abre un humano (coordinador), nunca la dispara un feed. Se rotula "Aviso en curso: aún no hay impacto confirmado" y **no** exhibe "ayuda en camino".
- **Estado oficial** (solo mostrar): `Incidente.estadoOficial String?`, `estadoOficialFuente String?`, `estadoOficialUrl String?`, `estadoOficialVerificadoEn DateTime?`. La UI muestra "Según {fuente}, {hora}: {estado}. Ver la fuente oficial" y **caduca**: pasada cierta ventana sin verificar, el estado se oculta y se dice "sin verificar". La ventana la fija Cristian (D-A6); no propongo número.
- Razón: los estados son por autoridad, no consecutivos, y un estado desactualizado en pantalla es peor que ninguno.

### 6.6 Catálogo único en código (una sola fuente de verdad)

`src/content/amenazas.ts` (nuevo, solo contenido): un registro por `TipoIncidente` con campos
`patron`, `inicio`, `fasesTipicas`, `categoriasTipicas: CategoriaNecesidad[]`, `modalidadesAtrapamiento`, `fuentesOficiales: {nombre, url, pais, tipoAcceso, verificadoEn}[]`, `aplicaA: {CO: "alta"|"media"|"no_verificado", mundo: boolean}`, `categoriaCAP`, `categoriaUNDRR`, `mensajes: {texto, fuenteUrl, fechaConsulta, origen: "CO"|"EXTRANJERA"}[]`.
Tests: (a) **exhaustividad** contra `TIPOS_INCIDENTE` (build roja si falta un tipo); (b) todo `mensaje` tiene `fuenteUrl` y `fechaConsulta`; (c) todo tipo con `aplicaA.CO != "no_verificado"` tiene ≥1 fuente colombiana; (d) ningún mensaje contiene verbos prohibidos ("te rescatarán", "llegará ayuda"); (e) caducidad: fuente sin re-verificar en N meses marca el test en rojo (N = D-A6). Esto convierte el "hay que acordarse" en test (REGLA #9) y alimenta `/recursos`, la guía, el triage y el glosario i18n desde un solo lugar.

Mapeo CAP (de [S16]; la columna "tipo" es mi propuesta, no de la OASIS):

| Valor | `category` CAP | Observación |
|---|---|---|
| SISMO, TSUNAMI, ERUPCION_VOLCANICA, DESLIZAMIENTO | Geo | El estándar dice "Geofísico (incluye deslizamientos)" |
| INUNDACION, AVENIDA_TORRENCIAL, CICLON_TROPICAL, TORMENTA_SEVERA, OLA_DE_CALOR, OLA_DE_FRIO | Met | El estándar dice "Meteorológico (incluye inundación)" |
| INCENDIO_FORESTAL | Fire | |
| SEQUIA | NO VERIFICADO (probable Met/Env) | El estándar no la nombra |
| AVALANCHA_NIEVE | NO VERIFICADO (probable Geo o Met) | |
| OTRO | Other | |

### 6.7 Riesgos de migración (conocimiento general de PostgreSQL/Prisma, **no verificado en esta sesión contra su documentación**; verificar en el RFC)

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | `ALTER TYPE … ADD VALUE` **no se deshace** (no existe quitar un valor de enum sin recrear el tipo). Choca con "migración reversible" del `arquitecto-senior` | ADR de excepción: el `down` deja el valor sin uso; es coherente con "solo añadir" (REGLA #6.0). No hay precedente en el repo: ninguna migración existente usa `ADD VALUE` |
| R2 | Un valor nuevo no es utilizable en la misma transacción que lo crea; Prisma ejecuta cada migración en transacción | Una migración **solo** de enums; la siembra o `UPDATE` en otra posterior |
| R3 | Prisma Client regenerado amplía los tipos: todo `Record<TipoIncidente,…>`/`switch` exhaustivo deja de compilar | Es deseable (build roja guía). Se esperan roturas en `PESO_CATEGORIA`, `PESOS_POR_FASE`, `resultadoModeloSchema` y tests de propiedad |
| R4 | **Paridad dominio ↔ Prisma:** hay que añadir `TIPOS_INCIDENTE` a `enums.ts` y una fila a `enums-prisma-parity.test.ts` **antes** de ampliar (hoy `TipoIncidente` no tiene espejo) | Tarea previa, Must |
| R5 | **Despliegue escalonado y PWA offline:** un cliente nuevo con una categoría nueva contra un servidor viejo recibe 400 (zod `z.enum`). Un cliente PWA viejo en caché no conoce valores nuevos | Patrón expandir/contraer: desplegar el servidor primero; el cliente tolera valores desconocidos mostrándolos como "Otro"; el contrato `/api/v1` (I6) los versiona |
| R6 | **Triage con IA:** nuevas categorías cambian el `input_schema` del tool use y la distribución de salida del modelo | Conjunto de evaluación es-CO por amenaza antes de activar; el fallback `REGLAS` se actualiza primero |
| R7 | **Emparejamiento:** `Organizacion.categorias` es `CategoriaNecesidad[]`; ninguna organización declara las nuevas | Sin ofertantes, los ítems nuevos quedan sin reclamo. UI de organizaciones debe ofrecer las nuevas categorías; informar al coordinador de "categorías sin cobertura" |
| R8 | Índices: `item_de_ayuda(categoria)`, `incidente(fase)` ya existen; la tabla `ZonaAmenaza` necesita índice por `tipo` | Declarar `@@index([tipo])` explícito |
| R9 | `Incidente.tipo` se muestra en el panel y en el mapa público | Revisar etiquetas (i18n) y que ningún texto "SISMO" esté fijo |
| R10 | Vocabulario del triage (es-CO): "avalancha", "creciente", "ceniza", "helada" con falsos positivos ("frío" = REFUGIO hoy) | Corpus de prueba antes de reglas nuevas; las reglas nuevas **añaden**, no reemplazan |
| R11 | Demo: `sembrar.ts` solo siembra un sismo | Añadir simulacros **rotulados** (`esSimulacro: true`) de avenida torrencial y huracán para la vitrina |

---

## 7. Aplicabilidad: Colombia y resto del mundo

| Amenaza | Colombia | Evidencia | Resto del mundo |
|---|---|---|---|
| Sismo | **Alta** | SGC: subducción Nazca-Sudamericana [S2] | Sí |
| Tsunami | **Alta en Pacífico**; Caribe posible sin registros históricos que afectaran costas | [S2] | Sí |
| Inundación lenta | **Alta** | UNGRD 2024 (SECUNDARIO) | Sí |
| Avenida torrencial / creciente súbita | **Alta** | SGC/Javeriana [S26] | Sí (flash flood) |
| Deslizamiento | **Alta** | 70 muertos en 704 eventos en 2024 (SECUNDARIO) | Sí |
| Erupción volcánica | **Alta** | SGC: estados [S1] | Sí |
| Ciclón / huracán | **Media**, Caribe e islas | IDEAM [S4] | Sí (huracán, tifón, ciclón) |
| Incendio forestal | **Alta y vigente** | UNGRD 2024 y 2026 (SECUNDARIO) | Sí |
| Sequía / El Niño | **Media** | IDEAM vía prensa (SECUNDARIO) | Sí |
| Ola de calor | **NO VERIFICADO** | Sin definición oficial hallada | Sí |
| Ola de frío / helada | **Media, tierras altas** | Prensa citando IDEAM | Sí (tormentas invernales) |
| Tormenta severa / vendaval / granizo | **Alta frecuencia** | UNGRD 2026: 73 vendavales (SECUNDARIO) | Sí (tornado, derecho, granizo) |
| Avalancha de nieve | **NO VERIFICADO** (ojo con el término) | — | Sí (montaña) |
| Tornado, tifón, monzón, tormenta invernal, GLOF, sumidero | No cubiertos en esta ronda | — | Sí; van a `OTRO` hasta decidir |

Alcance de la geografía en el piloto: `Caso.codMpio` solo Colombia (plan D8); este catálogo cubre guía y alertas mundiales, **casos** solo Colombia.

---

## 8. Fuentes de alerta: qué integra Puente y cómo

| Fuente | Qué da | Acceso verificado | Uso en Puente |
|---|---|---|---|
| USGS | Sismos globales, GeoJSON, cada minuto, por magnitud | **Sí** [S18] | Opcional (Could): mostrar "último sismo M ≥ X cerca" con enlace; **no abre incidentes solo** |
| GDACS (UN + CE; JRC; OCHA) | Alertas multi-amenaza (verde/naranja/rojo), RSS y API; mínimo ≤100 registros por consulta; citar "Global Disaster Alert and Coordination System, GDACS" [S17] | **Sí** | Opcional (Could); **los significados de verde/naranja/rojo NO los pude confirmar** (la página de overview no los define) |
| SGC (sismos, volcanes), DIMAR, IDEAM, UNGRD | Fuente oficial colombiana | **No confirmado** que haya feed CAP público (IDEAM sí figura en el registro OMM [S22]) | Enlaces manuales a la página oficial + "verificado a las HH:MM" |
| CAP (OASIS) [S16] | Formato de intercambio | Estándar leído | Vocabulario interno para `estadoOficial` y para importación futura |

**Reglas de no-daño:** (1) Puente **no es autoridad de alerta**: no reemite boletines; en tsunami la regla oficial es que el público recibe la información por la UNGRD [S3]. (2) Un feed internacional jamás cambia la fase ni abre un incidente sin un humano. (3) Si la fuente cae o su hora está vieja, se oculta el estado. (4) Atribución obligatoria (GDACS lo exige; USGS: el mensaje de uso lo remite a su política, no lo leí).

---

## 9. Backlog por `po-senior` (MoSCoW + ICE)

ICE = Impacto × Confianza × Facilidad (1-10 cada uno); **son estimaciones mías**, no medidas.

| # | Épica | I | C | E | ICE | MoSCoW | Entregable | Dependencias |
|---|---|---|---|---|---|---|---|---|
| A0 | Corregir `computo.ts` para no usar Aa en incidentes no sísmicos + test | 8 | 9 | 8 | 576 | **Must** | Capas por tipo con exclusión de capa desconocida | Ninguna |
| A1 | `TIPOS_INCIDENTE` en `enums.ts` + paridad | 6 | 9 | 9 | 486 | **Must** | Espejo de dominio + test | Ninguna |
| A2 | Catálogo `src/content/amenazas.ts` con tests (6.6) | 9 | 8 | 7 | 504 | **Must** | Registro único + exhaustividad | A1 |
| A3 | Guía de seguridad multi-amenaza en `/recursos` y `informacion.ts` (sismo, tsunami, inundación, avenida, deslizamiento, volcán, incendio forestal; luego ciclón y tormenta) con cita y fecha | 9 | 7 | 6 | 378 | **Must** | Contenido citado, revisado por humano | A2, D-A4 |
| A4 | `ModalidadAtrapamiento` + `flagAislados` + UI del reporte "atrapado" con reglas 5.4 | 9 | 7 | 6 | 378 | **Must** | Migración aditiva + triage + copy | A1; T2 `/sdd` (cambio de schema) |
| A5 | Ampliar `TipoIncidente` (+10) y `amenazasAsociadas` | 7 | 8 | 7 | 392 | **Must** | Migración de solo enums + coordinación de panel | A1, R1-R5 |
| A6 | `CategoriaNecesidad` +4 (Must: EVACUACION_ASISTIDA; Should: ANIMALES, LIMPIEZA_ESCOMBROS, PROTECCION_TERMICA) | 7 | 7 | 6 | 294 | **Should** | Migración + pesos de triage + UI organizaciones | A5, R6, R7 |
| A7 | Tabla `ZonaAmenaza` + pesos por patrón (6.4) | 7 | 5 | 4 | 140 | **Should** | Capas por tipo; datos manuales con fuente | A0; datos oficiales (no verificado) |
| A8 | Fase `ALERTA` + `estadoOficial` visible con caducidad | 7 | 6 | 5 | 210 | **Should** | Migración + panel + pantalla pública | A5, D-A5, D-A6 |
| A9 | Reglas de triage es-CO por amenaza (corpus + fallback) | 8 | 6 | 5 | 240 | **Should** | `reglas.ts` ampliado, no reemplazado | A6 |
| A10 | Enlaces USGS/GDACS (solo lectura) | 4 | 6 | 7 | 168 | **Could** | Widget "sismos recientes" | A2 |
| A11 | Flujos para sequía, ola de calor y de frío (necesidades sostenidas, sin SOS) | 5 | 4 | 5 | 100 | **Could** | Plantillas de solicitud no urgente | A6; fuentes de salud |
| A12 | Simulacros demo multi-amenaza (R11) | 5 | 8 | 8 | 320 | **Should** | Demo con avenida torrencial y huracán rotulados | A5 |
| W1 | Emitir alertas propias o predecir | — | — | — | — | **Won't** | Puente no es autoridad; riesgo de falsa alarma/falsa calma | — |
| W2 | Prometer rescate, tiempos o "ayuda en camino" | — | — | — | — | **Won't** | Do No Harm (plan maestro) | — |
| W3 | Automatizar el scraping de IDEAM/SGC/DIMAR sin acuerdo | — | — | — | — | **Won't** (por ahora) | Sin feed confirmado ni permisos | — |
| W4 | UI propia de avalancha de nieve en Colombia | — | — | — | — | **Won't** | No verificado que aplique; confunde con "avalancha" colombiana | — |
| W5 | Emergencias no naturales (químicas, tecnológicas, epidemias) | — | — | — | — | **Won't** | Fuera de la misión; `OTRO` sin guía | — |

Propuesta de encaje con el plan maestro (sin editarlo): A0-A2 son higiene y caben antes de I5; A3 se une a **I5 (seguridad vital N0)**; A4-A9 son **T2** (cambian schema) y entran con `/sdd` en I8 o una iteración propia; A5 y A6 conviene hacerlas en **una sola migración de solo enums** para pagar R1/R2 una vez.

### Métricas de éxito (cierre de `po-senior`)
- **Cobertura:** 100 % de los tipos con `aplicaA.CO ∈ {alta, media}` tienen guía con cita y fecha (test del catálogo).
- **Honestidad:** 0 mensajes con promesa de rescate/tiempo (test).
- **Calidad del triage:** por amenaza, tasa de acierto de categoría y de `CRITICO_VIDA` sobre un corpus es-CO etiquetado por humanos (umbral: lo fija Cristian; sin número inventado).
- **Atrapados:** proporción de reportes "atrapado" con `modalidadAtrapamiento` completada y con "llama al número local" mostrado antes del formulario (E2E).

---

## 10. Decisiones que son de Cristian

| ID | Decisión | Recomendación | Por qué |
|---|---|---|---|
| D-A1 | ¿Ampliar `TipoIncidente` con los 10 valores y `amenazasAsociadas`? (solo añadir; el `down` no quita valores) | Sí, en una migración solo de enums junto con las categorías | R1/R2; REGLA #6.0 |
| D-A2 | ¿Mantener `INCENDIO` y añadir `INCENDIO_FORESTAL` (en vez de renombrar)? | Sí, mantener | Renombrar sería reducir lo existente (3 confirmaciones) |
| D-A3 | ¿Aceptar el bug de `computo.ts` (capa sísmica en cualquier incidente) como bloqueante de abrir otros tipos? | Sí, A0 primero | Un índice incorrecto prioriza zonas equivocadas |
| D-A4 | **Consejo de autoridades extranjeras (Ready.gov) en la guía mientras no haya el colombiano.** ¿Se publica con rótulo "Fuente: EE. UU.", o se espera a UNGRD/Cruz Roja Colombiana? | Esperar para vehículo en agua y atrapado bajo escombros; publicar con rótulo el resto. Pedir a un abogado/organización aliada la validación | Un consejo de seguridad vital equivocado causa daño |
| D-A5 | ¿Fase `ALERTA` en `FaseIncidente`? | Sí, abierta solo por humano | Sin ella P2 queda sin pre-evento |
| D-A6 | Ventana de caducidad del estado oficial en pantalla y de re-verificación de fuentes en el catálogo | Elegir un número corto para estados y uno de meses para fuentes (no propongo cifra: dato de operación) | Un estado viejo es peor que ninguno |
| D-A7 | `ModalidadAtrapamiento` y `flagAislados` como migración aditiva con `/sdd` completo | Sí, es lo que pidió expresamente | Es el núcleo del pedido sobre la persona atrapada |
| D-A8 | ¿Quién valida el vocabulario es-CO del triage (corpus) por amenaza? | Una organización aliada de rescate/atención | La IA no valida su propio corpus |
| D-A9 | ¿Incluir emergencias no naturales en `OTRO` con guía o dejarlas fuera? | Fuera (Won't) | Misión y responsabilidad legal |

---

## 11. No verificado (lista completa)

1. **Alertas IDEAM por color (amarilla/naranja/roja): definiciones y umbrales.** No abrí los PDF (límite de tamaño). Solo vi su título, su mensaje de "pueden ser corregidas" y "no son certificación" en resultados de búsqueda.
2. **INVEMAR como actor del tsunami.** La premisa de la tarea lo nombra; las fuentes que leí listan DIMAR, SGC, UNGRD, IDEAM y Corporación OSSO, **no INVEMAR**.
3. **Mapeo región ↔ umbral de magnitud de tsunami** (la tabla del PDF salió ambigua en mi extracción).
4. **Definición de "huracán watch/warning" y sus horas (NHC).** HTTP 403.
5. **"72 horas de oro".** Sin fuente primaria.
6. **Qué debe hacer un ciudadano ante una persona con síndrome de aplastamiento** y todo tratamiento médico del atrapado (solo leí la definición y el alcance de la nota INSARAG).
7. **Consejo de vehículo atrapado en agua según autoridad colombiana** (Ready.gov dice "quédate dentro"; no lo contrasté).
8. **Primeros auxilios por rayo y consejos de granizo.** Ready.gov remite a otras páginas.
9. **Definición oficial colombiana de "ola de calor"** y de "helada".
10. **Estado de alerta actual de los volcanes (p. ej. Nevado del Ruiz).** Solo supe de Amarilla entre fines de 2025 y enero de 2026; la nota de octubre de 2026 no indicaba color.
11. **Número de estructuras volcánicas monitoreadas (25)**: solo en prensa; la página del SGC no lo da.
12. **Cifras UNGRD** (6.293 incendios/216 mil ha en 2024; 70 fallecidos en 704 movimientos en masa; 438 incendios 2026; 339/340 municipios en alerta roja): solo por prensa o PAHO; no abrí el balance oficial. Las cifras de hectáreas de 2026 **se contradicen** entre medios (1.195, 7.153, ~22 mil, 27 mil ha).
13. **Hechos históricos en prensa:** Armero 1985 (cifra de muertos), Iota 2020 (San Andrés), Melissa 2025 (trayectoria y afectación).
14. **GDACS:** códigos `VO`, `WF`, `TS`, `DR` y significado de verde/naranja/rojo; **USGS:** significado de `alert` y `tsunami`.
15. **Disponibilidad de mapas de amenaza abiertos por municipio** (SGC/IDEAM/DIMAR) para cargar `ZonaAmenaza`.
16. **Ley 1523 de 2012** (marco legal del sistema colombiano): la cito como contexto general, **no abrí el texto** (falló el certificado de la fuente). No se usa como fundamento de nada en este informe.
17. **Supervivencia en avalancha:** cifras de resúmenes de búsqueda; abrir los artículos (S23) antes de citarlos.
18. **Riesgos de migración R1-R11:** conocimiento general de PostgreSQL/Prisma, no contrastado con su documentación en esta sesión.
19. **Pesos de la tabla 6.4:** hipótesis mía; no hay fuente que los respalde.
20. **Estadística mundial de mortalidad por calor (OMS, 489.000/año):** resumen de búsqueda.

---

## 12. Oportunidades de mejora

1. **Primer RFC concreto: A0 + A1** (corregir la capa de amenaza y espejar `TipoIncidente`). Son pequeñas, no tocan datos de usuarios y eliminan un riesgo real ya presente.
2. **Conseguir un revisor colombiano de seguridad** (Cruz Roja Colombiana, bomberos o defensa civil) para la guía de la sección 4; sin él, la mitad del contenido sería "fuente extranjera".
3. **Medir antes de afirmar:** armar un corpus de 30-50 reportes sintéticos es-CO por amenaza para el triage, con la ayuda de personas que hayan vivido un desastre, antes de tocar `reglas.ts`.

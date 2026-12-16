# 04 — Números de emergencia mundiales e internacionalización (i18n)

Fecha de consulta: 2026-12-15. Fase de solo lectura: no se tocó código ni `.env`.
Convención: **VERIFICADO** = leído en fuente primaria o en el archivo mismo; **NO VERIFICADO** = dicho por terceros o no se pudo leer.

## 1. Resumen ejecutivo

1. No existe un dataset abierto, con licencia clara y fuente primaria, de números de emergencia (voz y SMS) para todos los países. La mejor base técnica es **libphonenumber `ShortNumberMetadata.xml`** (Apache-2.0, 240 de 241 territorios con campo `emergency`). Es la fuente que usan Android y muchas apps. No incluye SMS de emergencia ni descripción por servicio (policía, ambulancia, bomberos).
2. La fuente institucional (ITU-T E.129) es una tabla web con "© ITU All Rights Reserved" y fechas de 2012 a 2024. No se puede redistribuir sin permiso. Úsala solo como verificación manual.
3. Las fuentes **no coinciden entre sí**, ni siquiera para Colombia (sección 3). Por eso el sistema debe tener un estado "sin certeza" explícito y un respaldo 112/911 con aviso.
4. El repo hoy muestra 123, 119, 132 y 144 para Colombia. Eso **coincide con la CRC** (fuente primaria). Pero la CRC también asigna 112 (Policía) y 125 (Ambulancia), que el repo no muestra. libphonenumber, en cambio, lista 112, 119, 123, 132 y 156 como emergencia.
5. i18n: **next-intl 4.x** es compatible con Next 16 (peer `^16.0.0`). El repo ya tiene `src/proxy.ts` con auth y CSP con nonce, así que next-intl hay que **componerlo** dentro de ese proxy, no reemplazarlo. Eso es lo más riesgoso de la migración.
6. Idiomas: primero **es, en, pt, fr**; **ar (RTL)** va en una segunda ola, con su propio gate de pruebas. Todo el copy de seguridad (panic, "llama primero al número local") exige revisión humana. La traducción automática sola no basta.

## 2. Números de emergencia

### 2.1 Fuentes evaluadas

| Fuente | Licencia | Cobertura | Voz | SMS | Veredicto |
|---|---|---|---|---|---|
| libphonenumber `ShortNumberMetadata.xml` | Apache-2.0 (LICENSE del repo, verificado) | 240 de 241 territorios con `<emergency>` (conteo propio sobre el XML descargado hoy) | Sí, como patrón regex, no como "policía/ambulancia/bomberos" | No (`smsServices` son números comerciales, no de emergencia) | **Base recomendada** para la lista de números "marcables" y para validar |
| ITU-T E.129 (itu.int) | "© ITU All Rights Reserved"; términos no leídos | Casi todos los Estados miembro; 1.160 filas | Sí, por servicio | No | Verificación manual; **no copiar en masa** |
| mysticaltech/data (fork de EmergencyNumberAPI/data) | Dice "ver LICENSE.md"; no se leyó | No indicada | Probable | No | **NO VERIFICADO**: fuente por commits, 10 commits, mantenimiento incierto |
| Wikipedia "List of emergency telephone numbers" | CC BY-SA (no confirmado en el fragmento leído) | Mundial | Sí, por servicio | Notas sueltas | Pista para revisión humana; **no es fuente primaria** y obligaría a compartir igual |
| Reguladores nacionales (CRC en Colombia, etc.) | Por país | 1 país cada una | Sí | A veces | **Fuente de verdad por país**, a mano |
| Microsoft Learn, "Emergency numbers for countries" | Documentación de producto | Amplia | Sí | No | Referencia cruzada, no redistribuible |

Fuentes:
- libphonenumber, licencia: https://github.com/google/libphonenumber/blob/master/LICENSE (consulta 2026-12-15)
- libphonenumber, datos: https://raw.githubusercontent.com/google/libphonenumber/master/resources/ShortNumberMetadata.xml (descargado 2026-12-15 y analizado)
- ITU E.129: https://www.itu.int/net/itu-t/inrdb/e129_important_numbers.aspx (consulta 2026-12-15)
- mysticaltech/data: https://github.com/mysticaltech/data (consulta 2026-12-15)
- Wikipedia: https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers (consulta 2026-12-15; solo leí los primeros 100.000 de 168.695 caracteres)

### 2.2 Qué dice libphonenumber para algunos países (extraído hoy del XML)

| País | Patrón `emergency` |
|---|---|
| CO | `112, 119, 123, 132, 156` (más `expandedEmergency`: 106, 114, 116, 117, 124, 127, 144, 147, 164, 165, 166) |
| US | `112 | 911` |
| BR | `112, 128, 190, 191, 192, 193` y similares (`1(?:12|28|9[023])`) más `911` |
| AR | `100, 101, 107` más `911` |
| MX | `060, 065, 066, 068, 080` más `911` |
| FR | `112, 15, 17, 18` |

(En BR, AR y MX el patrón confirma que 911 se reconoce además del número local. No dice a qué servicio va cada uno.)

Limitación clave: el XML da **qué números son de emergencia**, no **a qué servicio corresponde cada uno**. Para la UI ("Policía 112 / Ambulancia 125") hace falta una capa curada a mano.

### 2.3 Verificación de Colombia contra fuente oficial

Fuente primaria leída: Resolución CRC 5937 de 2020, Anexo 6.3 (Modalidad 1), publicada en el normograma de la Cancillería:
https://cancilleria.gov.co/sites/default/files/Normograma/docs/resolucion_crc_5937_2020.htm (consulta 2026-12-15)

| Número | Servicio según CRC | ¿Está en `informacion.ts` hoy? |
|---|---|---|
| 123 | Número Único de Emergencias | Sí |
| 119 | Bomberos | Sí |
| 132 | Cruz Roja | Sí |
| 144 | Defensa Civil | Sí |
| 112 | Policía | **No** |
| 125 | Ambulancia | **No** |
| 141 | Atención Integral Gubernamental Niños, Niñas y Adolescentes | No |
| 165 | Antisecuestro, antiterrorismo y antiextorsión (Policía) | No |
| 155 | "Línea Mujer" (Modalidad 3, **no** es emergencia vital) | No |

Hallazgos:
- **Lo que muestra el repo es consistente con la CRC.** No hay un número falso.
- **Diferencias entre fuentes:** libphonenumber incluye 156 como emergencia; la CRC (en el texto que leí) **no** lista 156. Hay sitios para viajeros que dan 156 como policía; la búsqueda web lo señala como contradictorio con la CRC. Un sitio (colombiatramita) da 108 para Defensa Civil; la CRC dice 144. **156 queda NO VERIFICADO**: no mostrarlo.
- **La resolución puede haber sido modificada** desde 2020. Leí el texto del normograma; **no verifiqué una versión consolidada ni la vigencia** (NO VERIFICADO). Hay que pedirle a un abogado o contrastar contra el sitio de la CRC antes de producción.
- El **123 por SMS/texto**: la resolución no lo menciona. **NO VERIFICADO** que exista; no prometerlo.
- La operación real del 123 es **local**: en Bogotá lo gestiona la Secretaría Distrital de Seguridad (24/7). Fuente: https://bogota.gov.co/servicios/linea-123 (aparece en la búsqueda; no abrí la página).
- Prudencia sobre 112 en Colombia: aparece asignado a Policía en la CRC y como número de emergencia en libphonenumber, pero **no verifiqué que hoy un marcado a 112 llegue a un operador**. Mostrar 123 primero; 112/125 como secundarios con la etiqueta de la CRC solo tras confirmarlo con un humano.

### 2.4 Recomendación: modelo de datos y gobierno

**Principio:** el número es un **dato versionado con evidencia**, no una constante en el código.

```
EmergencyNumberRecord {
  iso2, 
  numeroPrincipal,                   // el que se muestra primero
  servicios: [{ tipo: "general|policia|ambulancia|bomberos|socorro", numero, etiqueta }],
  respaldoGlobal: ["112","911"],     // se muestra solo si confianza != "alta"
  smsTexto: { disponible: "si|no|desconocido", numero?, requiereRegistro? },
  confianza: "alta | media | baja | desconocida",
  fuentePrimariaUrl, fechaConsulta, verificadoPor, proximaRevision
}
```

Reglas:
1. **Sembrado automático:** script de build que lee el XML de libphonenumber (Apache-2.0, conservar aviso de licencia y NOTICE) y genera el JSON base con `confianza: "media"`. Va fijado a un commit, no a `master`.
2. **Curación manual de los países prioritarios** (los de despliegue real: empezar por CO y los vecinos), con fuente primaria. Esos pasan a `confianza: "alta"`.
3. **Vigencia:** `proximaRevision` a 6 meses; un job (GitHub Action) abre un issue cuando vence, y reporta diferencias entre el XML nuevo de libphonenumber y el JSON curado. Un número que cambió en libphonenumber y no en el curado = alerta.
4. **Prueba de contrato:** test que falle si un país con `confianza: "alta"` no tiene `fuentePrimariaUrl` y `fechaConsulta` (invariante frágil → test, REGLA #9).
5. **Sin certeza** (`confianza` baja o desconocida): mostrar un aviso explícito y los números **112 y 911**. Texto sugerido: "No tenemos confirmado el número de emergencias de este país. Prueba el 112 o el 911; en la mayoría de celulares funcionan aunque no estés en tu país de origen. Si no conectan, pregunta a alguien del lugar." Nunca mostrar uno solo como si fuera seguro.
6. **No afirmar que 112/911 funcionan en todas partes.** El estándar GSM sí prevé que el teléfono reconozca 112 (y 911) como emergencia; lo que encontré fueron solicitudes de cambio de 3GPP y no el texto vigente de TS 22.101. Por tanto: **NO VERIFICADO el texto vigente**; la afirmación pública debe decir "suele funcionar".
7. **SMS de emergencia:** no existe fuente única ni abierta. Campo opcional, `desconocido` por defecto. Solo se muestra si hay fuente primaria del país. Wikipedia menciona Irlanda (SMS al 112), Reino Unido (registro previo por SMS al 999) y EE. UU. (texto a 911 solo en algunas zonas): **NO VERIFICADO** en fuente primaria, usar solo como pista.
8. **Países con redirección** (p. ej. Brasil 112/911 → 190, Argentina 112 → 911): según Wikipedia, **NO VERIFICADO** en fuente primaria. No inferir.
9. **Hecho de diseño que cambia la UI:** que haya selects de país/municipio no implica que el número "de ese país" sea el que importa en un desastre. Hay que preguntar **en dónde está la persona ahora**, no su nacionalidad (ver 3.5).

## 3. Internacionalización

### 3.1 Estado actual del repo (leído)
- `src/app/layout.tsx`: `lang="es-CO"` fijo.
- Todo el copy está en español, en `src/content/informacion.ts` y en los componentes. No hay librería i18n instalada (no hay `next-intl` en `package.json`).
- Next **16.5.1**, React **19.2.8**.
- `src/proxy.ts` ya existe y hace dos cosas críticas: protege `/panel` con Auth.js y emite la **CSP con nonce por petición**. El `matcher` excluye `/api`, archivos con extensión y estáticos.
- La BD tiene `municipio` con clave DANE (`codDane`, 5 dígitos). El selector país/municipio mundial es otro frente (otro informe), pero **no es compatible** con la clave DANE: hará falta un identificador de lugar neutral.

### 3.2 Librería
Evaluación (Next 16 App Router):

| Opción | Pros | Contras |
|---|---|---|
| **next-intl 4.17.3** (MIT; peer `next ^16.0.0`, `react ^19`; verificado en el registro npm) | Soporta Server Components, ICU plurales, `Intl` nativo, ruteo con prefijo, renderizado estático | Su `proxy.ts` choca con el actual; hay que componer |
| Solo la guía de Next (diccionarios + `[lang]`) | Cero dependencias | Pluralización, formatos y typings a mano |
| next-i18next, react-i18next | Conocidos | Orientados al Pages Router; la propia guía de la comunidad cubre App Router pero con más piezas |

Fuente: https://registry.npmjs.org/next-intl/latest (consulta 2026-12-15) y guía de Next incluida en el repo: `node_modules/next/dist/docs/app/guides/internationalization.md` (leída).

**Recomendación:** `next-intl`. Es una dependencia nueva: se justifica porque la alternativa implica reescribir plurales y formateo.

### 3.3 Cambios de Next 16 que importan
- `middleware.ts` ahora es **`proxy.ts`** (confirmado en la documentación de next-intl y en la guía de Next del repo). El repo ya está migrado.
- Con next-intl, el proxy se escribe `export default createMiddleware(routing)` con un `matcher`. Fuente: https://next-intl.dev/docs/getting-started/app-router/with-i18n-routing (consulta 2026-12-15).
- `next/root-params` está disponible por defecto desde Next **16.3**; el repo está en 16.5.1, así que **no hace falta** `experimental.rootParams` ni `setRequestLocale` en cada página. Lo anterior sale de la documentación de next-intl; **no lo probé en este repo** (NO VERIFICADO en el propio proyecto).
- `params` es `Promise` en páginas y layouts (Next 15+); con `[locale]` hay que hacer `await params`.
- Un error conocido tras migrar es "Unable to find next-intl locale"; las guías de terceros lo atribuyen al renombre de archivo y a no devolver `locale` en `getRequestConfig` (NO VERIFICADO contra la documentación oficial; solo blogs).

### 3.4 Riesgos de integración (específicos de Puente)
1. **Composición del proxy.** Hoy `proxy.ts` es una función propia. next-intl devuelve su propia respuesta (redirecciones/rewrites). Hay que ejecutar next-intl primero y **copiar sus cabeceras** (cookie `NEXT_LOCALE`, rewrite) a la respuesta que lleva el nonce/CSP. Si no, se pierde el nonce y los scripts quedan bloqueados.
2. **La protección de `/panel`** se hace por prefijo literal `/panel`. Si las rutas pasan a `/[locale]/panel`, `esRutaProtegida` **dejaría de proteger** el panel. Riesgo de seguridad alto → test que falle si `/en/panel` o `/pt/panel` son accesibles sin sesión.
3. **Preferencia: el panel y el estudio interno quedan en español sin prefijo.** Solo las superficies públicas (solicitar, mapa, ayudar, recursos, seguimiento, SOS) se localizan. Es aditivo y no mueve `/panel`.
4. **Tests existentes:** 1.149 unitarios, 146 de integración y 242 E2E asumen rutas sin prefijo. Con `localePrefix: "as-needed"` y `es` como idioma por defecto, **las URLs actuales no cambian** (se conservan los contratos). Regla #6.0: no se reducen rutas.
5. **`/seguimiento/[token]`:** los enlaces ya enviados por SMS/WhatsApp no deben romperse. Con `as-needed`, siguen válidos.
6. **CSP:** revisar `connect-src` y fuentes si se agregan fuentes tipográficas para árabe.

### 3.5 Idiomas: orden y criterio
Alcance "todo el mundo" no se alcanza con 5 idiomas. Criterio propuesto en vez de una cifra inventada: (a) idioma de quien está **en el desastre**, no de quien lo mira, (b) idiomas de las regiones sísmicas/ciclónicas/inundables donde operen organizaciones, (c) disponibilidad de revisor humano.

| Ola | Idiomas | Motivo | Notas |
|---|---|---|---|
| 0 (ya) | `es` (CO) | Producto actual | Mantener `es-CO` |
| 1 | `en`, `pt`, `fr` | Reaching Latam vecina (pt-BR), Caribe/África francófona, lengua franca (en) | `es` general debe ser `es-419` si se abre fuera de Colombia |
| 2 | `ar` | Gran región con desastres y migración, **exige RTL** | Gate propio |
| 3 | Idiomas indígenas/locales de la zona desplegada (p. ej. quechua, créole haitiano, etc.) | Dependen de la comunidad, no del catálogo | Solo con revisor humano de la comunidad |

Cifras de hablantes: **NO VERIFICADO** (no consulté una fuente). No las uses en el copy.

**RTL (árabe):**
- `<html lang="ar" dir="rtl">` según el locale. El `lang="es-CO"` fijo hoy hay que volverlo dinámico.
- Tailwind 4 trae utilidades lógicas (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start/end`) y variante `rtl:`; migrar los `ml-*/mr-*/left-*/right-*` en superficies públicas. Esto lo conozco por la documentación de Tailwind, **no lo verifiqué en esta sesión**.
- MapLibre: el mapa no se espeja, pero hay que probar controles, atribución y etiquetas con `rtl-text-plugin` (NO VERIFICADO si el estilo actual lo carga).
- Teléfonos y números dentro de texto RTL: envolver en `<bdi dir="ltr">` para que "+57 123" no se desordene.
- **Botón SOS:** su posición/ícono no debe depender del idioma (patrón de memoria muscular); solo el texto.

### 3.6 Traducción del copy crítico: humana vs. máquina
Evidencia encontrada (búsqueda web; son artículos académicos, **no leídos en su texto completo**; se cita lo que el resumen de búsqueda dice):
- Los errores de terminología médica y las omisiones son los que más a menudo generan riesgo clínico alto o mortal en traducción automática (EMNLP 2025): https://aclanthology.org/anthology-files/pdf/emnlp/2025.emnlp-main.535.pdf
- Una traducción que parece adecuada puede **distorsionar la urgencia** del mensaje (2026): https://arxiv.org/html/2601.10082v1 (título "Is MT Ready for the Next Crisis or Pandemic?")
- La retrotraducción ayuda a detectar errores críticos que las herramientas automáticas de calidad no detectan (UMD): https://www.cs.umd.edu/node/25331

Política propuesta (tres niveles):

| Nivel | Contenido | Quién traduce | Gate |
|---|---|---|---|
| **A — seguridad vital** | Botón SOS, "llama primero a [número]", "esto no reemplaza a la línea de emergencias", consentimiento de ubicación, avisos legales de datos | **Persona hablante nativa + segunda revisión**; retrotraducción documentada | Firmado por el revisor y registrado (nombre/fecha). Sin firma, el idioma **no se activa** para estas pantallas |
| **B — operativo** | Formularios, categorías de ayuda, estados del caso | Máquina + revisión humana por muestreo | Revisión de glosario |
| **C — informativo** | Guías, FAQ, `recursos` | Máquina con etiqueta "traducción automática" visible | Aviso en la página |

- **Si un idioma no tiene revisión nivel A, no se publica**: las pantallas de seguridad caen a `es` o `en` con un aviso, nunca a una traducción automática sin revisar.
- Glosario fijo (ayuda, sismo, inundación, atrapado, refugio) con una única traducción por idioma.
- El copy crítico es **corto y en un archivo propio** (`messages/<locale>/sos.json`), para que el revisor humano vea solo eso.
- Pruebas: un test que verifique que todas las claves nivel A existen en cada idioma habilitado (paridad de claves), y que no se haya activado un idioma sin `revisado: true` en un manifiesto.

### 3.7 Fechas, teléfonos, números
- **Fechas y números:** `Intl.DateTimeFormat` / `Intl.NumberFormat` nativos, con el locale activo; next-intl los expone (`useFormatter`). No usar formatos propios.
- **Zona horaria:** almacenar UTC y mostrar en la zona del **lugar del caso**, no del navegador, o se muestran horas erróneas a coordinadores en otro huso.
- **Teléfonos:** guardar en **E.164**; validar con `libphonenumber-js` (MIT, subconjunto de libphonenumber). Una dependencia nueva que se justifica: validar teléfonos a mano por país es una fuente de errores. Selector de prefijo por país con select, coherente con el pedido de no escribir. **Aviso:** no verifiqué su licencia ni su versión en esta sesión (NO VERIFICADO).
- **Nombres de países y regiones:** `Intl.DisplayNames` para traducir nombres de países sin mantener tablas propias.
- **Municipios mundiales:** fuera de alcance de este informe (ver informe de geografía); aquí solo se anota que el identificador debe ser neutral (ISO 3166-1/2 + id de la fuente geográfica), no el código DANE.

### 3.8 Número de emergencia + idioma + ubicación (diseño)
- El país del **número** sale de la ubicación declarada/detectada **del evento**, no del idioma del usuario. Un turista francófono en Colombia ve la UI en `fr` y el 123.
- Orden de decisión: (1) ubicación dentro de un país conocido con `confianza: alta` → su número; (2) si no → bloque "sin certeza" con 112 y 911; (3) el usuario siempre puede cambiar el país con un select.
- **No** usar la geolocalización por IP como única señal: puede ser errónea (VPN, roaming).

## 4. Qué NO existe todavía (honestidad operativa)
- Un dataset global de **SMS de emergencia** con fuente primaria.
- Una verificación de que los números de Colombia estén vigentes **más allá** del texto de 2020 que leí.
- Un revisor humano para cada idioma de la ola 1 y 2.
- Pruebas de RTL en el mapa.
- Un operador real que reciba las alertas SOS (otro informe).
- Confirmación de que `next/root-params` funciona sin `experimental.rootParams` en 16.5.1 dentro de este repo (solo documentación).

## 5. Decisiones pendientes de Cristian
Ninguna reduce o elimina funcionalidad existente. Todas son aditivas.
1. ¿Se agregan 112 y 125 a los números de Colombia en `informacion.ts`? (hoy no están; la CRC los asigna). Recomendación: añadir 125 (ambulancia) y 112 (policía) como secundarios tras verificar con un humano que conectan.
2. ¿Idiomas ola 1 (en, pt, fr) en esta fase, y quién es el revisor humano de cada uno?
3. ¿El panel (coordinadores) queda solo en español? Recomendado sí.

## 6. Oportunidades de mejora
1. Antes de escribir código, un spike de 1 día: `next-intl` con `localePrefix: "as-needed"` sobre una sola página pública (`/recursos`), componiendo con `proxy.ts` y verificando nonce + `/panel` con tests. Si falla, se evita rehacer todo.
2. Pedir a un abogado revisar la vigencia de la Resolución CRC 5937/2020 y de cualquier modificación, y la base legal de mostrar ubicación a terceros fuera de Colombia (GDPR si hay usuarios en la UE).
3. Valoración honesta: esta lista de números es **competente para Colombia** y **solo orientativa para el resto del mundo**. Hacerla confiable fuera de Colombia es trabajo continuo, no una tarea que se cierra.

# 13 - Propuesta multiamenaza y persona atrapada (síntesis de 08, 09, 10b, 11b y 12b)

Fecha: 2026-12-15. Método: `senior-project-planner` (RFC-tareas y olas), `arquitecto-senior` (límites, migraciones, contención de archivos) y `ux-senior` (flujos y handoff). Es diseño, no código: no se editó ningún archivo existente del repo.

**Pedido del dueño (Cristian):** Puente debe servir para CUALQUIER catástrofe natural, no solo terremotos, y tener muy en cuenta a la persona atrapada o enterrada. "Algo muy completo".

**Qué se leyó.** El plan maestro `20-plan-maestro.md` completo, los estados de rondas `30-ronda-1-estado.md` y `31-ronda-2-estado.md`, y de los cinco informes nuevos las secciones de diseño, invariantes, tareas y decisiones (08 §2-§6 y §9-§10; 09 §6-§14; 10b §3-§7; 11b §4 y §7-§8; 12b §4-§6, §8-§9 y §12). **No** releí línea por línea las secciones de fuentes ni de "no verificado" de cada informe: heredo sus marcas. Del repo verifiqué hoy solo por listado: existen `src/app/(public)/sos/`, `src/components/sos/` (con `SimulacroDemo.tsx`, `compartir.ts`, `textos.ts`), `src/lib/pluscode.ts`, `src/lib/geoloc/`, `src/content/emergencia/`, `src/components/solicitar-v2/`; la migración M1 ya está como `prisma/migrations/20261216090000_m1_geo_unidad_aditiva`; `enum TipoIncidente` sigue con 5 valores (SISMO, INUNDACION, DESLIZAMIENTO, INCENDIO, OTRO) y `src/core/domain/enums.ts` **no** tiene `TIPOS_INCIDENTE`.

**Regla de este informe:** todo lo de seguridad vital cita al informe de origen y a la fuente primaria que ese informe leyó (URLs en el Apéndice A, consultadas por ellos el 2026-12-15). Lo que no tiene fuente primaria dice **NO VERIFICADO**. Nada de aquí sustituye la revisión de un médico, un abogado ni un rescatista (sección 5).

---

## 0. Veredicto y las contradicciones entre informes (resueltas antes de diseñar)

Los cinco informes se escribieron en paralelo y chocan en varios puntos. Sin resolverlos, las tareas colisionarían. Esta tabla es lo primero que debe aprobar Cristian (decisión D-13-1).

| # | Choque | Qué dice cada uno | Resolución adoptada aquí | Por qué |
|---|---|---|---|---|
| C1 | Nombres de los tipos nuevos | 08: `ERUPCION_VOLCANICA`, `CICLON_TROPICAL`, `OLA_DE_CALOR`, `OLA_DE_FRIO`, `TORMENTA_SEVERA`, `AVENIDA_TORRENCIAL`...; 10b: `VOLCAN`, `CICLON`, `CALOR`, `FRIO`; 11b: `VOLCAN`, `METEOMARINA`; 12b: `TORMENTA`, `OLA_CALOR`, `OLA_FRIO` | **Se adoptan los de 08** (10 valores). Todo módulo nuevo importa el id desde un solo lugar (`TIPOS_INCIDENTE`). Lo que 11b llama `METEOMARINA` entra como `OTRO` + `subtipo` de texto en la alerta, no como enum | Una sola fuente de verdad (REGLA #9); 08 es el único que hizo el inventario completo y mapeó CAP |
| C2 | Cómo se modela "atrapado" | 08: enum `ModalidadAtrapamiento` (7) + `flagAislados`; 12b: 7 códigos `ATR_*` con `ATR_AISLADO` como modo; 09: "condición" (ESCOMBROS, ENCERRADO, VEHICULO, AGUA, LODO_NIEVE), sin tocar el schema | **Un solo enum de 8 valores**: `ESCOMBROS_ESTRUCTURA`, `MOVIMIENTO_MASA_LODO`, `NIEVE`, `VEHICULO`, `AGUA_ATRAPADO` (rodeado por agua, no puede salir), `FUEGO_HUMO`, `ENCERRADO` (viene de 09: encerrado sin estar aplastado), `OTRA`. **"Aislado" (vía cortada) NO es modalidad: es `flagAislados`** (08 §5.4 regla 4). La chip de 09 "Lodo, tierra o nieve" se guarda como `MOVIMIENTO_MASA_LODO` o `NIEVE` según la segunda pregunta; si la persona no sabe, `OTRA` | Aislado no está en peligro inmediato de muerte (urgencia mínima URGENTE) y atrapado sí (CRITICO_VIDA). Mezclarlos falsea el triaje. Quién responde cambia por modalidad (USAR solo aplica a estructuras colapsadas: 08 §5.1) |
| C3 | Nuevas categorías de necesidad | 08: añadir 4-6 valores al enum `CategoriaNecesidad`; 12b: catálogo de 26 fichas con padre en las 8 actuales + tabla de urgencia mínima, sin tocar el enum | **Se adopta 12b (opción A) para la primera entrega.** El enum `CategoriaNecesidad` NO cambia. Las categorías nuevas de 08 quedan como decisión posterior (D-13-6) | Tocar el enum obliga a cambiar `PESO_CATEGORIA`, `resultadoModeloSchema`, matching y `Organizacion.categorias` (08 R6, R7) y a que ninguna organización las declare. La opción A es reversible y se prueba con un test |
| C4 | Fase `ALERTA` | 08: añadir `FaseIncidente.ALERTA` (abierta solo por humano); 12b: perfil temporal derivado del tipo, sin tocar `FaseIncidente` | **Primera entrega: perfil derivado (12b A).** `ALERTA` queda como migración opcional M3c (T10.30), solo si Cristian la aprueba (D-13-7) | Añadir la fase rompe a propósito `Record<Exclude<FaseIncidente,"CERRADO">,...>` en `core/zones/contract.ts`; eso es bueno pero exige pesos con experto, que no existen |
| C5 | Dónde vive el "atrapado" | 09: dentro de `/sos` nivel 0, 100 % local; 12b: ficha de rescate en el wizard de `/solicitar` que crea un Caso | **Dos capas con una sola entrada visible.** Capa 1 (N0, siempre abierta): `/sos/atrapado` y `/sos/cerca`, herramientas locales, sin servidor. Capa 2: la ficha de rescate del wizard solo se ofrece detrás de la pantalla "Llama primero" y, si `SOS_ATENCION != ACTIVA`, dice sin rodeos "ahora mismo no hay coordinador de turno en tu zona" **antes** de pedir un dato (12b D-12b-3). Cuando exista N1 (T8.x), `/sos/atrapado` suma el botón "Avisar a Puente" | Hoy `/solicitar` ya crea Casos que nadie atiende fuera de piloto; añadir una ficha "atrapado" sin ese aviso sería el mayor riesgo de daño del proyecto (plan maestro §0) |
| C6 | ¿Se publica un consejo "LISTO" de 09 sin firma? | 09 marca consejos LISTO (fuente primaria directa); 10b exige 2 firmas humanas para todo consejo VIDA publicado | **Se aplica lo más estricto (10b)** como regla por defecto: LISTO significa "elegible para revisión", no "publicable". Excepción propuesta y **no aprobada**: "tarjeta mínima provisional" (D-13-3) | Un consejo de vida sin firma con apariencia oficial es peor que ninguno; pero negar a una persona atrapada consejos que la guía oficial colombiana sí da también es un daño: es decisión de Cristian |
| C7 | Datos de atrapado y mapa | 12b: nunca en el mapa público; 12b §8.2: `criticos`/`desactualizados` ya revelan subconjuntos bajo K | Atrapado/SOS jamás en mapa, exportes, alertas ni analítica. La corrección de K se propone como T10.27 pero **reduce lo que hoy se muestra: REGLA #6.0, 3 confirmaciones** | Hallazgo de privacidad ya desplegado (a verificar que `/mapa` sea público sin sesión: 12b no lo comprobó) |
| C8 | Quién escribe la lista de rutas y el contenido de seguridad | 10b: `src/content/guias/`; 08: `src/content/amenazas.ts`; 09 §6.8: modelo `Consejo` | **Un solo modelo de consejo** (el de 10b, ampliado con `rol` de 09 y `bloqueos`). `amenazas.ts` es el catálogo de amenazas; `guias/` contiene los consejos y firmas; el atrapado vive en `guias/` con `fase: "atrapado" | "ayudar-a-atrapado"` | Evita tres modelos de "consejo" que divergen |

---

## 1. Qué cambia en el producto

### 1.1 Principios (no cambian los del plan maestro; se concretan)

1. **El número local de emergencias va primero en toda pantalla de peligro** (plan §6 inv. 1; 08 §5.4; 09 §11.1; 12b §12.2.6).
2. **Puente no promete rescate, tiempos ni "ayuda en camino"** (plan §6 inv. 3). Tampoco cifras de supervivencia: la regla de las 72 horas **no** está confirmada en fuente primaria (08 §5.3) y los estudios de avalancha de nieve se contradicen (08 §5.3).
3. **Solo se añade** (REGLA #6.0): `/recursos`, `informacion.ts`, el wizard v1 y el formulario escrito no se tocan ni se reducen. Lo nuevo entra en rutas y módulos nuevos; los textos viejos se marcan "pendiente de revisión" solo si Cristian lo aprueba (D-13-4).
4. **El nivel anunciado es el nivel que existe**: sin firma de experto, la guía dice "pendiente de revisión por un experto" y enlaza a la autoridad (10b §7).
5. **Atrapamiento es una situación, no una amenaza**: cruza a todas las amenazas (10b §4; 08 §5). Por eso es modalidad + flujo transversal, no un `TipoIncidente`.

### 1.2 Mapa de rutas

| Ruta | Estado | Qué es | Quién la construye |
|---|---|---|---|
| `/sos` | Existe; **se añade** un bloque con 2 entradas nuevas (sin quitar nada, el primer foco sigue siendo llamar) | S1 "¿Estás en peligro ahora?" + "Estoy atrapado/a o encerrado/a" + "Hay alguien atrapado cerca" | T10.10 (un solo `import` y un slot) |
| `/sos/atrapado` | Nueva | A1: calma, llamar, mensaje con ubicación, "Haz esto ahora", selector "¿Dónde estás?" | T10.10 |
| `/sos/atrapado/ubicacion` | Nueva | A2: permiso de ubicación en contexto, Plus Code, radio, chips, SMS | T10.10 |
| `/sos/atrapado/senal` | Nueva | A3: marcapasos de golpes, pantalla negra | T10.11 |
| `/sos/atrapado/dictar` | Nueva | A4: texto grande para dictar a un operador o rescatista | T10.10 |
| `/sos/cerca` | Nueva | B0-B4: "Hay alguien atrapado cerca" | T10.12 |
| `/recursos` | Existe; **se añade** un selector "¿Qué pasa?" arriba; el contenido de sismo actual se conserva | Entrada a guías por amenaza | T10.15 |
| `/recursos/[amenaza]` | Nueva | Guía por amenaza (antes / durante / después), solo consejos `publicada`; si no hay, "pendiente de revisión" + enlace a la autoridad | T10.15 |
| `/recursos/prepara-tu-telefono` | Nueva | Lista previa + tarjeta de supervivencia en imagen | T10.13 |
| `/alertas` | Nueva (bandera `ALERTAS_EXTERNAS` apagada por defecto) | Alertas oficiales con fuente, hora y frescura | T10.19 |
| `/buscar-persona` | Nueva | Página estática de enlaces (no hay registro propio) | T10.16 |
| `/solicitar` | Existe; el wizard v2 gana un paso 0 y fichas por amenaza | "¿Qué pasó?" + fichas filtradas + ficha de rescate | T10.20, T10.21 |
| `/mapa` | Existe; sin desglose por ficha; supresión por K (condicionada) | Zonas agregadas | T10.27 |
| `/panel/sos` | Aún no existe (T8.4) | Vista "Atrapados" dentro de la cola; **no** se crea otra cola | T10.28 |

No se tocan: `/seguimiento/[token]` (más allá de lo que ya hizo T3.7), `/panel/**` salvo T10.28/T10.29, ni la API `/api/solicitudes` v0.

### 1.3 SOS nivel 0: modos "Estoy atrapado/a" y "Alguien está atrapado cerca"

Ambos modos son **herramientas locales**: no hay servidor receptor en N0 y la pantalla lo dice (09 §6; plan §0). Nada de lo que se escribe sale del teléfono salvo por un gesto de la persona (SMS o "compartir"). El estado "Enviado" **no existe** en N0: solo "Abre tu mensaje" o "Sin enviar" (09 §11.15).

**S1 `/sos` (orden de foco, de arriba abajo):**
1. Llamar al número local (primer foco, invariante DNH-A1).
2. En N0: "Compartir mi ubicación con alguien de confianza" (ya existe). Con `SOS_ATENCION=ACTIVA` (futuro): "Avisar a Puente".
3. NUEVO: "Estoy atrapado/a o encerrado/a" → `/sos/atrapado`.
4. NUEVO: "Hay alguien atrapado cerca" → `/sos/cerca`.

**A1 `/sos/atrapado` (modo atrapado/a, fondo oscuro, una columna, 320 px):**

| Zona | Contenido | Fuente / estado |
|---|---|---|
| Encabezado | "Mantén la calma. Respira despacio." | 09 C-A1; UNGRD guía de preparativos ante sismo 2024 [F1] |
| Botón 1 | LLAMAR (80 px de alto), microtexto "Si no entra la llamada, prueba un mensaje de texto" | 09 C-A10 (F1 pág. 42; F3; F4); ver contradicción C2 de 09 §9: la UNGRD pide llamar a líneas de emergencia solo si es necesario; atrapado lo es |
| Botón 2 | ENVIAR MI UBICACIÓN POR MENSAJE → A2 | 09 §6.5 |
| Botón 3 | AYUDAR A QUE ME ENCUENTREN → A3 | 09 §5.4 (propuesta); patrón "3 golpes" de la Cruz Roja Americana [F2]; el intervalo es **propuesta sin fuente** |
| "Haz esto ahora" (máx. 5 líneas, ≤12 palabras) | Cubrirte boca y nariz · no encender fuego ni interruptores · evitar gritar (silbato o golpes) · golpear tres veces cada pocos minutos · si sangras, presionar la herida | C-A2, C-A3, C-A4, C-A5, C-A8 de 09 §8.1 (F1, F2, F3, F4, F5, F6). **Se renderiza solo si cada línea está `publicada`** (ver D-13-3) |
| Selector "¿Dónde estás?" | Entre escombros · Encerrado/a sin estar atrapado/a · En un vehículo · Por el agua · Lodo, tierra o nieve | 09 §6.2. Cada chip cambia la tarjeta; **Vehículo en agua y Lodo/tierra/nieve muestran únicamente "Llama y comparte tu ubicación"** hasta que haya fuente (09 C-A13, C-A14; 10b §4.1 certeza C/D) |
| Pie fijo | "Puente no es el servicio de emergencias y no puede asegurar que alguien llegue" | Plan §6 inv. 2 |
| Toggle | "Ahorrar batería" (pantalla negra; **sin modo avión**: el SMS necesita radio) | 09 C-A17, contradicción C8 |

**A2 ubicación:** permiso de ubicación **al tocar el botón**, nunca al cargar; umbrales ya construidos en `src/lib/geoloc` (≤50 m precisa; 50-500 m aproximada con pedido de referencia; >500 m o sin dato: selects de municipio, plan T5.3). Siempre muestra el radio y la hora de la lectura. Muestra el **Plus Code** (`src/lib/pluscode.ts`) y su deletreo en español. Chips opcionales: personas, heridos (sí/no/no sé), peligros (gas, agua subiendo, humo, estructura inestable). El texto del SMS cumple ≤160 caracteres y solo GSM-7 (plantillas en 09 §6.5; test obligatorio). Si el teléfono no puede enviar SMS: "Copiar texto" y "Compartir".

**A3 marcapasos de golpes `/sos/atrapado/senal`:** recordatorio visual y sonoro cada *T* minutos ("AHORA: 3 golpes"), con silencio entre tandas para escuchar. No sustituye el silbato ni los golpes reales (09 §5.4). **El valor de T no tiene fuente** ("cada pocos minutos" es lo que dice la Cruz Roja Americana [F2]); se implementa como parámetro único en un archivo (`PARAMETROS_SENAL`), con la bandera `SENAL_GOLPES` **apagada** hasta que USAR COL / Bomberos lo fijen (09 P5-P7). Wake Lock apagado por defecto (iOS: comportamiento en web apps de pantalla de inicio solo respaldado por foros, 09 F24). Audio solo tras un gesto, nunca autoinicia (09 F16). Máximo 3 pulsos por tanda, tandas separadas por al menos 60 s (propuesta de 09 §11.9, **sin fuente**, parámetros con test).

**A4 dictar `/sos/atrapado/dictar`:** texto muy grande, línea por línea: referencia, Plus Code deletreado, precisión y antigüedad de la lectura, número de personas, heridos, peligros, teléfono si lo dio. Wake Lock solo aquí y se libera a los 3 min.

**B0-B4 `/sos/cerca` (modo "alguien atrapado cerca"):**
- **B0 primero tu seguridad.** Una pregunta de un toque: ¿hay olor a gas, agua subiendo, cables caídos, paredes o techos que se mueven, o réplicas? Si SÍ: "Aléjate. Llama desde un sitio seguro" y **no sigue**. Si NO: B1. Texto fijo "No entres a edificios dañados" (09 C-B0, C-B13; F3, F4, F6, F1).
- **B1 llama y avisa.** LLAMAR + Bomberos (el número sale del registro, nunca escrito a mano). Lista "datos que te pueden pedir" con chips.
- **B2 mientras llega el personal.** Primero y con más peso: "No intentes sacar a la persona de los escombros: puedes ponerte en peligro tú y a ella" (UNGRD F1 pág. 41; Ready.gov F7 para deslizamientos; IFRC F6). Luego: pedir silencio y escuchar [propuesta, F12 Alcaldía de Cali, USAR COL]; presión directa si sangra [F1]; dejar una tela visible y mandar a alguien a guiar al personal [F6, F7 + propuesta].
- **B3 avisa a alguien de confianza:** mismo mecanismo que A2 con otro texto.
- **B4 cuando lleguen los equipos:** quedarse fuera del perímetro, silencio, entregar los datos (F12).
- **Bloqueados hasta firma (no se renderizan):** "No la muevas salvo peligro inmediato" (BLOQUEADO-MED), "antes de darle comida o bebida pregunta..." (BLOQUEADO-MED), "díselo a los rescatistas si tiene algo pesado encima" (BLOQUEADO-MED), "si hueles gas no uses llamas... llama desde lejos" (BLOQUEADO-EXP: choca con IFRC, que prohíbe el teléfono con fuga de gas; 09 C1).
- **No se dice nunca** "habla con la persona" sin matiz: el FAQ actual de `informacion.ts` lo dice y choca con el silencio que piden los equipos (09 §10, C7); el texto viejo no se borra (D-13-4), el nuevo dice "háblale bajito solo antes de que lleguen los equipos".

**Modos de atrapamiento y qué cambia** (08 §5.1; mapeo de chips en C2): la modalidad decide quién responde (USAR solo en estructuras colapsadas; rescate acuático en `AGUA_ATRAPADO` y `VEHICULO` en agua; bomberos en `FUEGO_HUMO`; rescate con estabilización de terreno en `MOVIMIENTO_MASA_LODO`). Puente no despacha a nadie: la modalidad solo ordena la cola del coordinador y el texto que se pasa al organismo de socorro.

**Sin red, batería y límites de una PWA (09 §5):** una PWA es apoyo, no herramienta principal: no sigue la ubicación en segundo plano, iOS suspende el audio con la pantalla bloqueada, y el GPS bajo escombros no tiene cifra oficial (**NO VERIFICADO**). Si la página no estaba guardada antes y no hay datos, la persona atrapada no puede ni abrir Puente. Por eso existen "Prepara tu teléfono" (T10.13) y una **tarjeta de supervivencia en imagen** de 5 líneas (10b §4.1; 09 §6.6), lo único que conviene repartir impreso o como captura de pantalla.

### 1.4 Guías por amenaza

**Alcance de la primera entrega (recomendación de 10b D-5):** 6 guías: sismo (corregido), inundación + avenida torrencial (comparten archivo), deslizamiento, incendio forestal, tsunami (solo municipios del Pacífico, `ambito.regiones`), erupción volcánica. Segunda fase: ciclón, ola de calor, ola de frío (baja evidencia colombiana verificada, 10b §0). Tormenta severa y sequía: **sin guía en v1** (nadie las investigó con fuente primaria): se muestra la ficha de necesidades y el enlace a la autoridad.

**Estructura de cada guía:** fases `antes / durante / después` y, transversal, `atrapado` y `ayudar-a-atrapado` (máximo 5 líneas legibles sin conexión). Entre 5 y 8 consejos por amenaza y fase visible, VIDA antes que SEGURIDAD y COMODIDAD (10b §6.4 inv. 4). Todo VIDA antepone "Llama primero al {número local}" resuelto desde `src/content/emergencia/` (no se escribe a mano).

**Correspondencia guía → `TipoIncidente`:** sismo → `SISMO`; inundación → `INUNDACION` y `AVENIDA_TORRENCIAL` (misma guía, `aplicaA[]`); deslizamiento → `DESLIZAMIENTO`; incendio forestal → `INCENDIO_FORESTAL` (`INCENDIO` se conserva sin renombrar: 08 D-A2); tsunami → `TSUNAMI`; volcán → `ERUPCION_VOLCANICA`; ciclón → `CICLON_TROPICAL`; calor → `OLA_DE_CALOR`; frío → `OLA_DE_FRIO`.

**Cuatro correcciones a `informacion.ts` que 10b pide aprobar ya** (tocan texto existente, por eso son decisión, D-13-4): (1) el número de la Cruz Roja que hoy se muestra no está confirmado (el sitio oficial publica otro; 10b §2.2); (2) `RECURSOS` dice que el SGC "ayuda a entender si es seguro reingresar": es falso, el reingreso lo decide personal competente; (3) "corta la electricidad desde el tablero" sin condición choca con "no toques interruptores si hay gas"; (4) la línea del ICBF `01 8000` es administrativa y de horario de oficina, no de emergencia (solo la 141 es 24 h).

**Qué NO se publica aunque exista el texto** (contradicciones sin resolver, 10b §9, 09 §9, 08 §5): vehículo atrapado en agua en movimiento (quedarse vs abandonar), profundidad de agua que arrastra un carro (30 vs 50 cm), altura y distancia de evacuación de tsunami (30 m / 3 km vs 100 pies / 1 milla), consejo "quedarse o salir" en un sismo según tipo de construcción, y el límite de ceniza en techo. Se publica la regla ("sigue a tu autoridad local") y el enlace.

### 1.5 Fichas "¿Qué necesitas?" por amenaza

**Paso 0 nuevo del wizard v2: "¿Qué pasó?"** Una fila de fichas de amenaza **preseleccionada** con el tipo del incidente activo; "Otra / no sé" siempre; se omite si hay un solo incidente activo (12b §6.1). Requiere que `getIncidenteActivo` seleccione `tipo` (hoy no lo selecciona).

**Catálogo:** 26 fichas, cada una con un solo padre entre las 8 `CategoriaNecesidad` actuales, un clúster IASC solo como etiqueta de exportación y una urgencia mínima (12b §5.2). Las 8 heredadas conservan etiqueta y frase de `FICHA_POR_CATEGORIA`/`ATAJOS`. Máximo 8 fichas visibles por amenaza; `ATRAPADO`, `HERIDOS` y `OTRA_COSA` nunca bajan a "Ver más" (12b §5.3). La matriz de 12b es **hipótesis de diseño** (no datos de uso) y se valida con la prueba de 5 personas y un coordinador por clúster.

Fichas visibles por defecto (●) por amenaza, de la matriz 12b §5.3 (si hay más de 8 se aplica la regla de orden por urgencia):

| Amenaza (`TipoIncidente`) | Perfil | Fichas ● (códigos) |
|---|---|---|
| `SISMO` | súbito | ATRAPADO, HERIDOS, MEDICINAS, AGUA, COMIDA, REFUGIO, CASA_DANADA, COMUNICAR, BUSCO_PERSONA, OTRA_COSA |
| `DESLIZAMIENTO` | súbito | ATRAPADO, HERIDOS, REFUGIO, SALIR, AYUDA_MOVILIDAD, BUSCO_PERSONA, OTRA_COSA |
| `AVENIDA_TORRENCIAL` | súbito | ATRAPADO, HERIDOS, AGUA, REFUGIO, SALIR, BUSCO_PERSONA, OTRA_COSA |
| `INUNDACION` | anunciado/lento | ATRAPADO, HERIDOS, AGUA, COMIDA, REFUGIO, HIGIENE, SALIR, AYUDA_MOVILIDAD, ANIMALES, OTRA_COSA |
| `ERUPCION_VOLCANICA` | anunciado/compuesto | HERIDOS, ENFERMO_GRAVE, REFUGIO, MASCARILLAS, SALIR, AYUDA_MOVILIDAD, ANIMALES, OTRA_COSA (ATRAPADO en "Ver más") |
| `TSUNAMI` | súbito/anunciado | ATRAPADO, HERIDOS, REFUGIO, SALIR, AYUDA_MOVILIDAD, BUSCO_PERSONA, OTRA_COSA |
| `INCENDIO_FORESTAL` | anunciado | ATRAPADO, HERIDOS, ENFERMO_GRAVE, REFUGIO, MASCARILLAS, SALIR, AYUDA_MOVILIDAD, ANIMALES, OTRA_COSA |
| `TORMENTA_SEVERA` / `CICLON_TROPICAL` | súbito / anunciado | ATRAPADO, HERIDOS, REFUGIO, CASA_DANADA, COMUNICAR, SALIR, OTRA_COSA |
| `SEQUIA` | lento | AGUA, COMIDA, BROTE, SUSTENTO, ANIMALES, OTRA_COSA (sin ATRAPADO ni SOS de rescate) |
| `OLA_DE_CALOR` | lento | ENFERMO_GRAVE, MEDICINAS, AGUA, OTRA_COSA |
| `OLA_DE_FRIO` | lento | ENFERMO_GRAVE, MEDICINAS, SUSTENTO, REFUGIO, COBIJAS_ABRIGO, ANIMALES, OTRA_COSA |
| `AVALANCHA_NIEVE`, `OTRO` | n/d | OTRA_COSA + fichas de `SISMO` por defecto; sin UI propia de avalancha de nieve en Colombia (08 W4) |

**Terminología que puede matar la búsqueda:** en Colombia "avalancha" suele ser avenida torrencial/flujo de lodo, no avalancha de nieve (08 §0; 10b §3.2). El glosario y el triaje deben aceptarla como sinónimo de `AVENIDA_TORRENCIAL`; `AVALANCHA_NIEVE` es solo para el resto del mundo.

**Perfil temporal derivado (no se guarda):** `SUBITO` (sismo, avenida torrencial, deslizamiento rápido, tormenta severa, tsunami local), `ANUNCIADO` (ciclón, erupción con alerta, incendio forestal, inundación lenta, tsunami regional) y `LENTO` (sequía, ola de calor, ola de frío). Cambia las fichas, la pregunta "¿desde cuándo?", el vencimiento (`caducaEn`), el bono de antigüedad y los pesos del índice de zona. **Los valores de pesos del perfil LENTO no tienen fuente**: los fija un experto en gestión del riesgo con datos (12b §8.3; 08 §6.4); hasta entonces el perfil solo selecciona el set actual.

**Reglas por ficha especiales:** `NIÑO_SOLO` nunca captura datos del niño y deriva a la línea 141 del ICBF (12b); `AYUDA_MOVILIDAD` y `AYUDA_SENSORIAL` preguntan por necesidad funcional, nunca por diagnóstico; `SALIR` solo avisa que alguien necesita ayuda para salir: **la evacuación la ordena y ejecuta la autoridad**, Puente no la ordena (08 §3 P2; Ready.gov [P-03]); `BUSCO_PERSONA` redirige y no crea Caso; `LIMPIEZA` solo en fase RECUPERACION.

### 1.6 Mapa, zonas y panel

- **Mapa público:** atrapado/SOS nunca (invariante vigente). Se añadirán capas de "puntos de servicio" (albergue, acopio, agua) solo con modelo propio y tras Gate 2 (12b D-12b-4, fuera de esta propuesta).
- **K-anonimato:** hallazgo ya desplegado: `agregadoMapa` aplica `HAVING count(*)>=5` al total pero publica `criticos` y `desactualizados` por municipio (`ListaZonas.tsx:49`), de modo que un municipio con 5 casos y 1 crítico revela ese caso (12b §8.2). Propuesta: una única función de supresión aplicada a la celda más fina publicada, sin desglose por ficha en público y roll-up regional en eventos dispersos (sequía). **Reduce lo mostrado hoy: requiere 3 confirmaciones (D-13-9).**
- **Panel:** vistas nuevas dentro de lo ya planeado: **Atrapados** (cola prioritaria dentro de `/panel/sos`, no otra cola; con reloj "reportado hace", señal de vida reportada, peligros, modalidad, reportes agrupados por zona, botón "Trasladar al organismo de socorro" con registro de a quién y cuándo, **nunca** botón "ayuda en camino"), Evacuación y movilidad, Animales, Por clúster (exportación con columnas tipo HXL, cuya lista exacta es NO VERIFICADA) y Tendencia de eventos lentos. Estados: se reutilizan los 9 de `EstadoItem`; para atrapados se añade un subestado de texto cerrado (`TRASLADADO_A_SOCORRO`, `SOCORRO_CONFIRMA_EN_SITIO`, `NO_LOCALIZADO`), no un enum nuevo, porque tocar el enum de estado toca el reclamo y el matching (12b §6.3). "Trasladado" significa "se avisó", no "se rescata".
- **Caducidad:** un caso atrapado **no** se cierra por caducidad automática; solo por cierre humano con motivo (12b §4.3). "Desactualizado" no es "resuelto".
- **Deduplicación por edificio:** varios familiares reportan el mismo derrumbe; el panel agrupa por cercanía y tiempo (umbral a calibrar, **sin fuente**) para que 8 llamadas no parezcan 8 derrumbes (12b §4.5).
- **Incidentes múltiples:** hoy `getIncidenteActivo` devuelve el más reciente no cerrado, así que un sismo y una creciente simultáneos se mezclan (12b §6.4). Propuesta T10.31: resolver por zona y amenaza, con el actual como respaldo. Es T2 y va tras Gate 2.

### 1.7 Alertas

Fuente principal y construible ya: el feed CAP 1.2 oficial de IDEAM (`https://alertascap.ideam.gov.co/ospa/xml`, bilingüe, polígonos, CC BY 4.0, `Cache-Control` 300 s; leído en vivo por 11b con 13 alertas activas, actualizado 2026-12-15T20:30Z), más USGS GeoJSON y GDACS. SGC, DIMAR y UNGRD: **solo enlace** (sin feed ni API pública confirmados). No hay fuente colombiana verificada para persona atrapada, volcán, avalancha, sequía ni helada: son contenido estático y flujo SOS (11b §0).

Reglas de presentación (11b §4.2, las que importan): tarjeta fija "título / área / vigencia / [Ver fuente oficial] / obtenido a las hh:mm" y debajo "Puente no emite alertas. Consulta la fuente oficial. Si estás en peligro, llama primero al número local de emergencias"; severidad con la palabra de la fuente y sin color propio; **ausencia de datos no es ausencia de peligro** (jamás una lista vacía que parezca "sin alertas"); texto de terceros siempre como texto; no se muestran probabilidades bajas ni sismos menores de M4,5 al público. **Las alertas externas no aparecen en `/sos`, `/solicitar` ni `/seguimiento`** (11b R8): su valor es contexto para coordinadores y para quien consulta antes del evento. No hay notificaciones push de alertas.

### 1.8 Triaje

Se conserva todo (`PESO_URGENCIA`, `PESO_CATEGORIA`, bonos, "la IA clasifica y esta función prioriza"). Se **añade**: (a) `URGENCIA_MINIMA_POR_FICHA` (la urgencia nunca baja del mínimo de la ficha; ATRAPADO = CRITICO_VIDA, `ATR`-aislado = URGENTE); (b) banderas `peligroInminente` (piso CRITICO_VIDA), `dependeEquipoElectrico` (piso URGENTE) y `aislado` (piso URGENTE) con **pesos de diseño propio sin fuente** que valida un coordinador real (12b D-12b-9); (c) léxico es-CO por amenaza que **añade** a `reglas.ts` sin reemplazar: hoy "frío" cae en `REFUGIO`, incorrecto para una ola de frío (hipotermia, 08 R10), y "avalancha/creciente/ceniza/helada" no existen. Los tres necesitan un corpus de prueba etiquetado por humanos antes de activarse; la IA no valida su propio corpus (08 D-A8).

**Bug latente a corregir antes de abrir otros tipos:** `core/zones/computo.ts` usa `ZonaBase.amenaza` (amenaza sísmica NSR-10 Aa) como capa de amenaza para cualquier incidente. Un incidente `INUNDACION` hoy se puntúa con amenaza sísmica (08 §0, §2). Por eso T10.1 es lo primero.

### 1.9 Demo y vitrina

`sembrar.ts` solo siembra un sismo (08 R11). Se añaden simulacros **rotulados** (`esSimulacro: true`) de avenida torrencial e inundación/ciclón para que la vitrina muestre que Puente no es solo de terremotos. Sin datos reales de ninguna persona.

---

## 2. Cambios de schema (solo aditivos) y migración M3

### 2.1 Cola de migraciones (propuesta; la aprueba el integrador y Cristian)

Plan maestro: M1 geo (ya está), M2 consentimiento+métricas, M3 SOS. Esta propuesta intercala **M3a y M3b** antes del SOS y desplaza: SOS pasa a M4 y `alerta_externa` (11b, opcional) a M5. Alternativa si el integrador prefiere no renumerar: llamar M2b/M2c a las de aquí. **Nunca dos a la vez.** Cada una es T2 y pasa por `/sdd`.

| Migración | Contenido | Reversible | Depende de |
|---|---|---|---|
| **M3a** solo enums | `ALTER TYPE "TipoIncidente" ADD VALUE IF NOT EXISTS ...` x10: `TSUNAMI`, `AVENIDA_TORRENCIAL`, `ERUPCION_VOLCANICA`, `CICLON_TROPICAL`, `INCENDIO_FORESTAL`, `TORMENTA_SEVERA`, `SEQUIA`, `OLA_DE_CALOR`, `OLA_DE_FRIO`, `AVALANCHA_NIEVE`. `INCENDIO` y `OTRO` se conservan | **No del todo**: Postgres no quita valores de un enum. El `down` deja los valores sin uso. Excepción documentada en un ADR ("solo añadir", REGLA #6.0) | T10.2, T10.6 |
| **M3b** columnas y tablas | (1) `CREATE TYPE "ModalidadAtrapamiento"` con 8 valores (C2). (2) `ItemDeAyuda`: `modalidadAtrapamiento ModalidadAtrapamiento?`, `flagAislados Boolean @default(false)`, `flagPeligroInminente Boolean @default(false)`, `flagDependeEquipoElectrico Boolean @default(false)`, `ficha String?` (código del catálogo; validado por zod, no enum), `desdeCuando String?` (cerrado: HOY/SEMANA/MAS_2_SEMANAS, por zod). (3) `Incidente.amenazasAsociadas TipoIncidente[] @default([])`. (4) `ZonaAmenaza(codMpio, tipo TipoIncidente, valor Float 0..1, fuente, versionFuente, actualizadoEn)` con `@@id([codMpio, tipo])` y `@@index([tipo])`; `ZonaBase.amenaza` y `aaRaw` **no se tocan**. (5) Detalle de rescate sensible (referencia de edificio/piso/lado, peligros, señal de vida) como `detalleRescate` cifrado con el mecanismo que ya cifra el contacto: **verificar en `cifrado.ts` antes de decidir el tipo de columna** | Sí: `down.sql` borra columnas/tablas/tipo nuevos. `ADD COLUMN` nullable o con default constante no reescribe la tabla en PostgreSQL moderno (conocimiento general, **NO VERIFICADO aquí contra su documentación**: verificar en el RFC) | M3a |
| **M3c** opcional | `ADD VALUE 'ALERTA'` a `FaseIncidente` + `Incidente.estadoOficial`, `estadoOficialFuente`, `estadoOficialUrl`, `estadoOficialVerificadoEn` (todos nullable) | Como M3a (el valor no se quita) | D-13-7, D-A6 (ventana de caducidad) |
| M4 (antes M3) SOS | `alerta_sos`, `alerta_sos_evento`, `config_operativa`... del plan T8.2. **Reutiliza** `ModalidadAtrapamiento` de M3b, no define una propia | - | M3b, T8.x |
| M5 (antes M4, opcional) | `alerta_externa` (11b §7.5) | - | M4 |

**Sin cambio de schema:** las 26 fichas, el catálogo de amenazas, los consejos y las firmas viven en TypeScript versionado en git (10b §6.1: se verifican en compilación, caben en el precache offline y no se alteran desde un panel sin rastro). Las categorías de necesidad nuevas (08 A6) y `AjusteSistema` para apagado en caliente no entran.

### 2.2 Riesgos de migración

R1-R11 son los de 08 §6.7 (heredados, **marcados "no verificados contra la documentación"**). Se añaden los que aparecen al combinarlos:

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | `ADD VALUE` no se deshace | ADR de excepción; nunca renombrar (D-A2); `down` documentado |
| R2 | Un valor nuevo no se usa en la misma transacción que lo crea | M3a es una migración **solo** de enums; M3b es otra |
| R3 | Prisma regenera tipos: los `Record<TipoIncidente,...>` y `switch` exhaustivos dejan de compilar | Es deseable: la compilación guía. T10.7 absorbe el arreglo |
| R4 | `TipoIncidente` no tiene espejo ni fila de paridad | T10.2 va **antes** de M3a |
| R5 | Cliente PWA viejo contra servidor nuevo, y al revés | Expandir/contraer: servidor primero; el cliente toma lo desconocido como "Otro"; `/api/v1` versiona |
| R6 | Triaje con IA: el `input_schema` cambia si cambian las categorías | Con la opción A (C3) las categorías no cambian: este riesgo **desaparece** para la primera entrega |
| R7 | Organizaciones sin las categorías nuevas | Desaparece por la misma razón; las fichas heredan el padre |
| R8 | Índice por `tipo` en `ZonaAmenaza` | `@@index([tipo])` explícito |
| R12 | Un `Caso` con modalidad cuyo respondedor no existe en la zona | El panel muestra "sin organización de rescate registrada en esta zona: llama al número local" |
| R13 | Dato de salud/ubicación en `detalleRescate` | Cifrado, auditoría en cada lectura, retención ≤7 días sujeta al abogado (plan D12) |
| R14 | Colisión de numeración de migraciones con M2 (T7.4) | Aprobar la cola antes de abrir T10.7 |

---

## 3. Tareas RFC (T10.x), olas y colisiones

**Convenciones.** Heredan la DoD del plan maestro §1 (lint, typecheck, unit, integration, E2E v1 sin editar, axe 0 serious/critical en 320/390/1280 claro y oscuro, sin desborde 320-1920, sin dependencia nueva sin justificar, schema = T2 con `/sdd`). "Skills" = skills senior que la tarea invoca de verdad. **No se añade ninguna dependencia npm** (el Plus Code y la geolocalización ya existen; el test GSM-7 usa una tabla fixture escrita a mano). Cada tarea escribe su documentación en `docs/`, no en `README.md`.

### Ola 0: higiene y fundaciones (sin schema; paralelizable, archivos disjuntos)

**T10.1 Corregir la capa de amenaza del índice de zona.** Archivos: `src/core/zones/computo.ts` (cambio acotado), `src/core/zones/__tests__/computo-capa-amenaza.test.ts` (nuevo). Skills: `backend-senior`, `senior-qa-engineer`. Dep: ninguna. Aceptación: (1) para un incidente de tipo ≠ `SISMO` la función no lee `ZonaBase.amenaza` ni `aaRaw` (test que lo falla si se lee); (2) si no hay capa para ese tipo, la capa se **excluye** de `capasConocidas` y los pesos se renormalizan con suma 1 ± 1e-9 en cada fase; (3) los resultados para `SISMO` son idénticos (los tests y snapshots existentes siguen verdes sin editar). Riesgo: M (cambia el índice de zonas no sísmicas: avisar a Cristian, D-A3).

**T10.2 Espejo `TIPOS_INCIDENTE` y paridad.** Archivos: `src/core/domain/enums.ts` (solo añadir), `src/core/domain/__tests__/enums-prisma-parity.test.ts` (solo añadir una fila). Skills: `backend-senior`, `senior-qa-engineer`. Dep: ninguna. Aceptación: la fila de paridad compara `TIPOS_INCIDENTE` con `Object.keys(TipoIncidente)` de Prisma y falla si divergen; hoy pasa con 5 valores. Riesgo: B.

**T10.3 Catálogo único de amenazas.** Archivos nuevos: `src/content/amenazas.ts`, `src/content/__tests__/amenazas.test.ts`. Skills: `arquitecto-senior`, `technical-writer`. Dep: T10.2. Contenido: por tipo, `patron` (P1-P4), `perfilTemporal`, `categoriasTipicas`, `modalidadesAtrapamiento`, `fuentesOficiales[{nombre,url,pais,tipoAcceso,verificadoEn}]`, `aplicaA{CO: alta|media|no_verificado, mundo}`, `categoriaCAP`, `mensajes[{texto,fuenteUrl,fechaConsulta,origen}]` (08 §6.6). Aceptación: (1) exhaustividad contra `TIPOS_INCIDENTE` (hasta M3a: toda entrada actual existe y las 10 nuevas están presentes como entradas "propuestas"; tras T10.7 el test pasa a igualdad exacta); (2) todo mensaje tiene `fuenteUrl` y `fechaConsulta`; (3) todo tipo con `aplicaA.CO != no_verificado` tiene ≥1 fuente colombiana; (4) ningún mensaje contiene frases de la lista negra; (5) test de caducidad: fuente sin re-verificar pasado el plazo marca rojo (plazo = D-A6, sin cifra propuesta). Riesgo: B.

**T10.4 Modelo de contenido de consejos y firmas.** Archivos nuevos: `src/content/guias/{tipos,fuentes,revisiones,resolver}.ts`, `src/content/guias/__tests__/**`, `src/content/guias/CHANGELOG-GUIAS.md`. Espeja `src/content/emergencia/`. Skills: `arquitecto-senior`, `frontend-senior`, `senior-qa-engineer`. Dep: T10.2. El `Consejo` de 10b §6.2 con estas ampliaciones: `amenaza` es un id de `TIPOS_INCIDENTE` (C1); `fase` incluye `"atrapado"` y `"ayudar-a-atrapado"`; `bloqueos: ("MEDICO"|"JURIDICO"|"EXPERTO_ACUATICO")[]` (de 09 §8); `estado` incluye `"publicada_provisional"` **solo si D-13-3 la aprueba**. Aceptación (build roja): las 11 invariantes de 10b §6.4 más (a) un consejo con `bloqueos` no vacío o `estado != publicada` **no se renderiza** (test que monta el componente); (b) lista negra de 09 §8.3 en todo `texto`; (c) ninguna cifra de supervivencia ni de tiempo; (d) cero números de emergencia literales; (e) la fuente debe estar en la lista blanca de 09 §11.3. Se entregan **0 consejos publicados**. Riesgo: M.

**T10.5 Catálogo de fichas, matriz y urgencia mínima (puro, sin UI).** Archivos nuevos: `src/core/catalogo-fichas/{tipos,fichas,matriz,urgenciaMinima}.ts` y `__tests__/**`. Skills: `arquitecto-senior`, `backend-senior`, `senior-qa-engineer`. Dep: T10.2. Importa (no edita) `FICHA_POR_CATEGORIA` y `ATAJOS` de `solicitar-v2/respuestas.ts`. Aceptación: las 12 invariantes de 12b §12.2 (1-4, 10, 11 como tests; 5-9 y 12 las cubren otras tareas): padre válido o `BUSCO_PERSONA`; las 8 heredadas idénticas a v1; `motorReglas(frase)` devuelve el padre y ATRAPADO devuelve CRITICO_VIDA; el score con fichas ≥ el score del texto v1; sin campo libre de diagnóstico; cada `TipoIncidente` tiene perfil temporal y ≥1 ficha primaria (un tipo sin entrada rompe el build). Riesgo: M.

**T10.6 Especificación `/sdd` de M3a/M3b (y M3c si se aprueba).** Archivos: `openspec/**` o la carpeta de OpenSpec del repo (verificar su ruta real al empezar). Skills: `senior-project-planner`, `arquitecto-senior`, `senior-security-auditor`. Dep: D-13-1, D-13-2. Aceptación: `proposal`, `design` y `tasks` con las tablas de §2; ADR de excepción de `ADD VALUE`; plan de expandir/contraer. Riesgo: B.

### Ola 1: schema (serial, cola de migraciones; T2 con `llm-judge` obligatorio)

**T10.7 M3a: valores nuevos de `TipoIncidente`.** Archivos: `prisma/schema.prisma`, `prisma/migrations/<ts>_m3a_tipo_incidente_enums/{migration.sql,down.sql}`, y los archivos que el compilador marque tras regenerar el cliente (lista a confirmar con `tsc`, no la adivino). Skills: `arquitecto-senior`, `backend-senior`, `senior-security-auditor`, `database-design` (referencia). Dep: T10.2, T10.6, cola libre (M2 resuelta). Aceptación: migración aplica y revierte sobre una BD limpia (**requiere Docker/BD: hoy NO corre en esta máquina, ronda 1**); `TIPOS_INCIDENTE` iguala al enum; T10.3 pasa a igualdad exacta; los tests existentes siguen verdes sin editar expectativas. Riesgo: A.

**T10.8 M3b: modalidad, banderas, `ZonaAmenaza`, `amenazasAsociadas`, campos de ficha.** Archivos: `prisma/schema.prisma`, `prisma/migrations/<ts>_m3b_atrapado_y_amenaza/{migration.sql,down.sql}`, `src/core/domain/enums.ts` (solo añadir `MODALIDADES_ATRAPAMIENTO` y su paridad). Skills: `arquitecto-senior`, `backend-senior`, `senior-security-auditor`. Dep: T10.7. Aceptación: reversible; paridad enum dominio/Prisma; `detalleRescate` cifrado (test que lee la columna cruda y no ve texto claro); ninguna columna nueva en `ListaZonas`/`agregadoMapa`; consulta del mapa con `WHERE` explícito que excluye casos atrapados (test). Riesgo: A.

### Ola 2: contenido y SOS N0 (solo directorios nuevos; dep. del modelo T10.4)

**T10.9 Contenido de atrapado: modo A, modo B, tarjeta y SMS.** Archivos nuevos: `src/content/guias/consejos/CO/atrapado.ts`, `src/content/guias/consejos/CO/ayudar-a-atrapado.ts`, `src/content/atrapado/{plantillas-sms,tarjeta-5-lineas,chips}.ts`, tests. Skills: `copywriter-senior`, `technical-writer`, `ux-senior`. Dep: T10.4. Los textos son los de 09 §8 (C-A*, C-B*) con su fuente y su estado; los BLOQUEADO-* entran con `bloqueos` y no se renderizan. Aceptación: (1) **todas las plantillas de SMS ≤160 caracteres y solo GSM-7 con los datos de peor caso** (nombre de municipio más largo, Plus Code, 2 dígitos de personas, teléfono); (2) tarjeta ≤5 líneas y ≤12 palabras por línea; (3) 0 consejos `publicada` hasta que haya firmas (o `publicada_provisional` si D-13-3 lo aprueba); (4) cada consejo con `fuenteUrl` + `fechaConsulta`. Riesgo: A.

**T10.10 `/sos` con las dos entradas + `/sos/atrapado` (A1, A2, A4).** Archivos: `src/app/(public)/sos/atrapado/**`, `src/components/sos-atrapado/**` (nuevos, incluye `textos.ts` propio y `TODOS_LOS_TEXTOS_ATRAPADO`), y un cambio mínimo en `src/app/(public)/sos/page.tsx` (importar un slot `EntradasAtrapado`, sin mover el primer foco). Skills: `ux-senior`, `frontend-senior`, `ui-ux-pro-max`, `senior-security-auditor`. Dep: T10.9. Aceptación (medible): primer elemento enfocable de `/sos` y `/sos/atrapado` = enlace `tel:` (test de orden de foco, DNH-A1); a 320 px los 4 botones principales visibles sin scroll y el botón de llamar con ≥80 px de alto, el resto ≥44 px (test Playwright); cero `fetch` y cero recursos de terceros en `/sos/**` (test de red); cero apariciones de "Enviado"; axe 0 serious/critical; funciona con geolocalización denegada y con JS lento (el texto de A1 y la llamada son HTML sin JS). Riesgo: M.

**T10.11 Marcapasos de golpes (A3).** Archivos: `src/components/sos-atrapado/senal/**`, `src/app/(public)/sos/atrapado/senal/page.tsx`, `src/lib/senal-golpes.ts` (parámetros). Skills: `frontend-senior`, `performance-engineer`, `senior-qa-engineer`. Dep: T10.10, D-13-5. Aceptación: ≤3 pulsos por tanda y tandas ≥60 s (constantes con test); audio solo tras un gesto y nunca autoinicia; ninguna animación con más de 3 destellos por segundo y `prefers-reduced-motion` honrado (WCAG 2.2 criterio 2.3.1, F23); Wake Lock apagado por defecto y liberado a los 3 min en A4; bandera `SENAL_GOLPES` apagada por defecto; **medición de batería en 3 Android y 2 iPhone reales con y sin Wake Lock es trabajo humano (sección 5)**. Riesgo: M.

**T10.12 `/sos/cerca` (B0-B4).** Archivos: `src/app/(public)/sos/cerca/**`, `src/components/sos-cerca/**`. Skills: `ux-senior`, `frontend-senior`. Dep: T10.9. Aceptación: B0 con respuesta "sí" **no** muestra ningún paso de ayuda (test); ningún texto de extracción, de mover escombros ni de símbolos INSARAG ("V", "L-", "D-"); lo bloqueado no se renderiza; primer foco = llamar; 320 px. Riesgo: M.

**T10.13 "Prepara tu teléfono" y tarjeta de supervivencia.** Archivos: `src/app/(public)/recursos/prepara-tu-telefono/**`, `src/components/prepara/**`, `public/tarjeta-atrapado.*` (generada desde `tarjeta-5-lineas.ts`, no escrita aparte). Skills: `frontend-senior`, `ux-senior`. Dep: T10.9. Sin service worker (D4 sigue pendiente): la página pide guardar la página y la captura. Aceptación: la tarjeta se genera del mismo dato que `/sos/atrapado` (test de igualdad: una sola fuente); la lista no promete que "funcionará sin red" mientras no exista el SW; sin ubicación guardada (la "última posición conocida" queda fuera, D-13-8). Riesgo: B.

**T10.14 Guías v1 en borrador (6 amenazas).** Archivos nuevos: `src/content/guias/consejos/CO/{sismo,inundacion-y-avenida,deslizamiento,incendio-forestal,tsunami,volcan}.ts`, `src/content/guias/consejos/global/*.ts` (fallback IFRC rotulado). Skills: `technical-writer`, `copywriter-senior`. Dep: T10.4. Los consejos son los de 10b §3, con su certeza; los de certeza C/D **no** se escriben como publicables. Aceptación: 5-8 consejos por (amenaza, fase visible); VIDA con fuente primaria + URL + fecha; los 5 consejos que 10b marca como no publicables (vehículo en agua, cifra de profundidad, cifras de tsunami, "salir o quedarse" por construcción, cifra de ceniza) quedan con `estado: "borrador"` y su `nota_conflicto`. Riesgo: A (es seguridad vital: depende de la firma humana).

**T10.15 `/recursos` por amenaza.** Archivos: `src/app/(public)/recursos/page.tsx` (añadir selector arriba), `src/app/(public)/recursos/[amenaza]/page.tsx`, `src/components/guias/**`. Skills: `ux-senior`, `frontend-senior`, `web-design-pro-2026`. Dep: T10.4, T10.14. **Antes de empezar, leer el estado real de `recursos/page.tsx` y `informacion.ts`** (otras rondas pudieron tocarlos). Aceptación: el contenido de sismo actual sigue accesible sin cambios; amenaza sin consejos publicados muestra "Pendiente de revisión por un experto" y el enlace a la autoridad (test); consejo global muestra "no es oficial de tu país"; guía de tsunami solo en municipios con `ambito.regiones` costero del Pacífico; 0 serious/critical de axe. Riesgo: M.

**T10.16 Buscar a una persona (solo enlazar).** Archivos: `src/app/(public)/buscar-persona/page.tsx`, `src/content/buscar-persona.ts`. Skills: `ux-senior`, `copywriter-senior`. Dep: ninguna. Tres bloques en orden: Cruz Roja Colombiana/ICRC (Restoring Family Links) y Medicina Legal; mensaje predefinido (procedimiento para Colombia NO VERIFICADO); herramientas ciudadanas con "No son oficiales. Piensa qué datos dejas" (vigencia de Colombia Te Busca, Encontrados y Asocapitales: NO VERIFICADO, 12b §7). Aceptación: cero formularios, cero base de datos, cero reconocimiento facial; enlaces con atributo `rel` correcto y texto sin promesas; cada enlace con fecha de consulta en el contenido. Riesgo: B.

**T10.17 Núcleo de alertas externas.** Archivos nuevos: `src/core/alertas-externas/{contrato,registro,filtros,presentacion,http,cache,servicio}.ts` + tests; y en serie `src/lib/env.ts` (`ALERTAS_EXTERNAS`, `ALERTAS_FUENTES`; dueño por turno, ver colisiones). Skills: `backend-senior`, `senior-security-auditor`, `arquitecto-senior`. Dep: T10.2. `amenaza` de `AlertaExterna` usa los ids de `TIPOS_INCIDENTE` más `OTRO`+`subtipo` (C1). Aceptación: los 9 tests de 11b §7.7 (CAP Test/Cancel/vencida fuera; frescura; texto fijo y lista negra; URLs salientes sin coordenadas más finas que un centroide municipal; import-graph que prohíbe importar este módulo desde `/sos`, `/solicitar`, `/seguimiento`; `http.ts` rechaza hosts fuera de lista, redirecciones externas, tope de bytes y XML con DTD; con `ALERTAS_EXTERNAS=off` cero `fetch` externos; licencia y atribución obligatorias por fuente). La API de caché de Next 16.5.1 **se verifica en `node_modules/next/dist/docs/` antes de implementar** (`use cache` exige `cacheComponents`, hoy inactivo; activarlo no es aditivo, 11b §7.4). Riesgo: M.

**T10.18 Adaptadores IDEAM CAP, USGS y GDACS.** Archivos: `src/core/alertas-externas/adaptadores/{ideam-cap,usgs,gdacs}.ts` + fixtures reales con `LICENCIA`. Skills: `backend-senior`, `data-engineer`, `senior-qa-engineer`. Dep: T10.17. Aceptación: fixtures reales grabados (polígono ilegible tolerado, índice vacío, `status=Test`, `msgType=Cancel`); USGS solo M≥4,5 con `status` y `updated` visibles; GDACS solo naranja/rojo con atribución. Frescura máxima inicial IDEAM 30 min, USGS 30 min, GDACS 2 h: **cifras de partida de 11b, no de las fuentes** (se miden en T10.19). Riesgo: M.

**T10.19 `/alertas` y franja en `/recursos`.** Archivos: `src/app/(public)/alertas/page.tsx`, `src/components/alertas/**`, un slot en `recursos/page.tsx` (lo suma T10.15; este lo llena). Skills: `ux-senior`, `frontend-senior`, `senior-security-auditor`. Dep: T10.18, D-13-10. Aceptación: SSR, sin JS obligatorio; tres estados distintos (vigente / sin alertas consultado hace N min / **desconocido**) y el de error nunca parece "sin alertas"; mide y publica en el PR latencia y tamaño reales desde la región de Vercel (hoy `iad1`, 11b §7.4); bandera apagada por defecto en producción; 320-1920 px; axe 0. Riesgo: M.

### Ola 3: wizard, triaje y contrato (dependen de M3b y de las tareas de la Ola 2)

**T10.20 Wizard v2: paso 0 "¿Qué pasó?" y fichas por amenaza.** Archivos: `src/components/solicitar-v2/{PasoAmenaza.tsx,PasoNecesidad.tsx,componerTexto.ts,respuestas.ts}` (el único dueño de estos archivos en toda la ronda), `src/core/incidentes/activo.ts` (añadir `tipo` al `select`). Skills: `ux-senior`, `frontend-senior`, `ui-ux-pro-max`, `senior-qa-engineer`. Dep: T10.5, T10.7. Aceptación: con un solo incidente activo el paso 0 se omite; las 8 fichas heredadas dan el mismo texto que v1 (test de equivalencia con `ATAJOS`); `componerTexto` nunca produce un teléfono (el servidor rechazaría con 422); el score con fichas no es menor que el del texto v1; el formulario escrito v1 no cambia; ≤45 s y ≤3 pantallas efectivas para un caso simple medidos con 5 personas (humano). Riesgo: M.

**T10.21 Sub-flujo ATRAPADO en el wizard (sin API nueva).** Archivos: `src/components/solicitar-v2/atrapado/**` (nuevo), `src/core/atrapado/atencion.ts` (devuelve `SIN_TURNO` fijo hasta que T8.3 introduzca `SOS_ATENCION`; fail-safe). Skills: `ux-senior`, `frontend-senior`, `senior-security-auditor`. Dep: T10.20, T10.9. Pantalla A (llamar primero + aviso de turno) **antes** de pedir cualquier dato; ficha de rescate de 4 toques (C1 modalidad, C2 personas, C3 ¿responde?, C4 peligros) y referencias de lugar por chips; "Yo/Otra persona" con tercero como camino principal; sin CAPTCHA; confirmación "Recibimos tu aviso. Seguimos sin poder asegurar cuándo llegará ayuda. Si puedes, llama al 123" solo tras el 201. Sin API nueva, la ficha viaja en `texto` vía `componerTexto` y el triaje por reglas marca CRITICO_VIDA. Aceptación: pantalla A precede al primer campo (test de orden); ningún texto de la lista negra; ≤7 toques desde "Alguien está atrapado" hasta enviar con GPS (medido); el caso atrapado queda excluido de `agregadoMapa` (test de consulta). Riesgo: A.

**T10.22 Triaje: urgencia mínima, banderas y léxico por amenaza.** Archivos: `src/core/triage/urgencia-minima.ts` (nuevo), cambios acotados en `src/core/triage/prioridad.ts` y `reglas.ts`, `src/core/triage/__tests__/corpus-amenazas/**`. Skills: `backend-senior`, `ai-engineer`, `senior-qa-engineer`. Dep: T10.5, D-A8, y **T7.5 ya integrada** (T7.5 también toca `src/core/triage/**`). Aceptación: corpus es-CO por amenaza **etiquetado por un humano externo** con umbral de acierto fijado por Cristian (no se propone cifra); las reglas **añaden**: los tests de reglas actuales pasan sin editar; "frío" sigue → `REFUGIO` salvo que el incidente sea `OLA_DE_FRIO` y haya términos de salud (regla contextual con test); "avalancha" mapea a `AVENIDA_TORRENCIAL` en Colombia. Riesgo: A.

**T10.23 Contrato `/api/v1` con campos estructurados.** Archivos: `src/app/api/v1/solicitudes/**` (extensión), `src/lib/api/**` (esquemas), `docs/api/openapi.yaml` (solo añadir). Skills: `backend-senior`, `arquitecto-senior`, `senior-security-auditor`. Dep: T6.3, T10.8, T10.21. Campos opcionales: `amenaza`, `fichas[]`, `desdeCuando`, `atrapado{modo,responde,peligros[],referencia{tipo,piso,lado}}`, `flags` ampliados; el servidor **siempre** compone `texto` si falta; envío progresivo con `idempotencyKey` y `PATCH` (lo mínimo, modalidad + municipio, sale primero). Aceptación: los tests de las rutas viejas pasan sin editar; respuesta idéntica con o sin duplicado; sin campos PII nuevos en respuestas. Riesgo: M.

**T10.24 Simulacros demo multiamenaza.** Archivos: `src/core/demo/simulacros-amenaza.ts` (nuevo) y una línea en el sembrador (dueño: T2.7). Skills: `backend-senior`, `ux-senior`. Dep: T10.7. Aceptación: cada simulacro lleva `esSimulacro: true` y rótulo "datos de ejemplo"; nunca comparte zona+amenaza con un incidente real; `invariantes-demo.spec.ts` verde. Riesgo: B.

**T10.25 Registro de rutas (único dueño del cierre).** Archivos: `src/lib/sitio.ts`, `src/app/sitemap.ts`, `e2e/support/navegacion.ts`, `src/components/shell-v2/navegacion.ts`, `e2e/support/matriz.ts`. Skills: `frontend-senior`, `senior-qa-engineer`. Dep: T10.10, T10.12, T10.13, T10.15, T10.16, T10.19. Aceptación: `sitio.test.ts` y `paginas.test.ts` verdes; **`RUTAS_NUEVAS_R2` se incorpora a `RUTAS_PUBLICAS`** (pendiente heredado de la Ronda 2); cada ruta nueva exige aviso de demo y número de emergencia en la matriz de invariantes; el patrocinio nunca aparece en rutas de ayuda. Riesgo: B.

**T10.26 E2E v2 y proyectos móviles.** Archivos: `e2e/v2/{atrapado,cerca,recursos-amenaza,alertas,wizard-amenaza}.spec.ts`, `playwright.config.ts` (solo añadir proyectos WebKit iPhone 13 y Chromium Pixel 7: pendiente heredado de la Ronda 2). Skills: `senior-qa-engineer`. Dep: T10.10-T10.21. Aceptación: corren **contra una BD real** (hoy no hay Docker en esta máquina: debe correr en CI); 320/390/1280 px, claro y oscuro; permiso de ubicación denegado; modo avión; axe. Riesgo: M.

**T10.27 Supresión por K en el mapa (condicionada, D-13-9).** Archivos: `src/core/zones/mapa.ts`, `src/components/mapa/ListaZonas.tsx`, `src/core/zones/suprimir-k.ts` (nuevo). Skills: `backend-senior`, `senior-security-auditor`, `senior-qa-engineer`. Dep: D-13-9 (3 confirmaciones), T3.2/T3.7 integradas. Aceptación: **una sola** función de supresión, un solo literal `UMBRAL_K_ANONIMATO` (test de arquitectura que prohíbe otro literal); `criticos` y `desactualizados` se suprimen si <K; sin desglose por ficha en público; roll-up honesto "hay solicitudes en esta región, aún pocas para mostrarlas". Riesgo: M (reduce lo mostrado).

### Ola 4: con SOS N1, personas y decisiones (T2)

**T10.28 Vista "Atrapados" en la cola `/panel/sos`.** Archivos: `src/app/panel/sos/atrapados/**`, `src/core/guardia/atrapados.ts`. Skills: `backend-senior`, `frontend-senior`, `ux-senior`. Dep: T8.4, T10.23. Aceptación: no crea otra cola; sin "ayuda en camino"; subestados cerrados; reportes agrupados por zona; "Trasladar al organismo de socorro" registra a quién y cuándo; probado con 5 coordinadores simulados. Riesgo: A.

**T10.29 Vistas de evacuación, animales y clúster; exportación HXL.** Archivos: `src/app/panel/{evacuacion,animales,clusters}/**`, `src/core/exportar/columnas-hxl.ts`. Skills: `frontend-senior`, `data-engineer`. Dep: T10.28, T6.6. Aceptación: la exportación nunca contiene PII ni casos de SOS (test); la lista del diccionario HXL se verifica en la fuente antes de fijar columnas. Riesgo: M.

**T10.30 M3c: fase `ALERTA` y estado oficial (opcional).** Archivos: `prisma/**`, `src/core/zones/contract.ts` (pesos de la fase nueva), `src/components/panel/**`. Skills: `arquitecto-senior`, `backend-senior`. Dep: D-13-7, D-A6, experto en gestión del riesgo para pesos. Aceptación: solo un humano abre `ALERTA`; el estado oficial caduca y se oculta como "sin verificar"; rótulo "Aviso en curso: aún no hay impacto confirmado". Riesgo: A.

**T10.31 Resolvedor de incidente por zona y amenaza.** Archivos: `src/core/incidentes/**`, `src/core/zones/**`, `src/core/intake/**`. Skills: `arquitecto-senior`, `backend-senior`. Dep: Gate 2, `/sdd`. Aceptación: sismo y creciente simultáneos no se mezclan; `getIncidenteActivo()` actual conservado como respaldo; invariante "simulacro nunca comparte zona/amenaza con uno real" ampliada. Riesgo: A.

**T10.32 Datos de `ZonaAmenaza` y pesos por perfil.** Archivos: `scripts/amenaza/**`, `src/core/zones/pesos-perfil.ts`. Skills: `data-engineer`, `arquitecto-senior`. Dep: M3b, datos oficiales (**NO VERIFICADO** que existan abiertos por municipio), experto. Aceptación: cada fila con fuente y versión; sin datos para un tipo, la capa se excluye (T10.1); los pesos los fija un experto con datos, no esta propuesta. Riesgo: A.

**T10.33 Gate de revisión multiamenaza.** `tech-lead-senior`, `senior-security-auditor` y `senior-qa-engineer` en paralelo; luego `llm-judge`, que recibe la sección 4 como lista de invariantes y verifica el copy de Do No Harm; `gstack-qa` en navegador real. Aceptación: veredicto sin bloqueantes. Por cada ola, no solo al final.

**T10.34 Correcciones puntuales de `informacion.ts` (condicionada, D-13-4).** Archivos: `src/content/informacion.ts`. Skills: `technical-writer`, `senior-security-auditor`. Aceptación: solo las 4 correcciones de §1.4; nada se borra; diff revisado por Cristian. Riesgo: M.

### 3.1 Grafo y paralelismo

```
Ola 0:  T10.1  T10.2->T10.3  T10.2->T10.4  T10.2->T10.5   T10.6      (todo en paralelo salvo las flechas)
Ola 1:  (T10.6 + cola M2 resuelta) -> T10.7 -> T10.8                  (serie)
Ola 2:  T10.4->T10.9->{T10.10->T10.11, T10.12, T10.13}
        T10.4->T10.14->T10.15 ; T10.16 ; T10.2->T10.17->T10.18->T10.19
Ola 3:  T10.5+T10.7->T10.20->T10.21 ; T10.22 ; T6.3+T10.8+T10.21->T10.23 ; T10.7->T10.24
        T10.25 (cierra) ; T10.26 (E2E)
Ola 4:  T8.4->T10.28->T10.29 ; T10.30 ; T10.31 ; T10.32 ; T10.27 y T10.34 (condicionadas)
```

Lote paralelo seguro de la primera semana (archivos disjuntos): T10.1, T10.2, T10.4, T10.5, T10.6, T10.16. Un grupo de tareas del contenido (T10.9, T10.14) puede ir en paralelo con la Ola 1, porque no necesita el schema.

### 3.2 Colisiones potenciales con rondas anteriores y entre tareas

| Archivo / zona | Quién más lo toca | Regla de contención |
|---|---|---|
| `src/app/(public)/sos/page.tsx` y `src/components/sos/**` | T5.2/T5.4 (ya hechos), **T8.5** (slot "Avisar a Puente"), T10.10, T10.12 | Dueño por turno. T10.10 solo añade el slot `EntradasAtrapado`; T8.5 añade el suyo después. Lo nuevo vive en `src/components/sos-atrapado/` y `sos-cerca/`, **no** dentro de `src/components/sos/` |
| Textos de SOS y sus tests de promesas | `TODOS_LOS_TEXTOS_SOS` en `src/components/sos/textos.ts`, T8.8 | El módulo nuevo exporta su propia lista `TODOS_LOS_TEXTOS_ATRAPADO`; **T8.8 debe incluirla** al recorrer textos (una línea, a pedir a su dueño) |
| `src/components/solicitar-v2/**` | T3.4, T3.6, T3.7, T3.8 (hechos) | T10.20 y T10.21 son los **únicos** que editan `WizardSolicitud/PasoNecesidad/respuestas/componerTexto` en esta ronda; lo demás son archivos nuevos en subcarpetas |
| `src/app/(public)/recursos/page.tsx` | T10.15, T10.19 | T10.15 es el dueño; T10.19 solo llena el slot que T10.15 deja. **Leer el estado real del archivo antes de empezar** |
| `src/content/informacion.ts` | T10.34 (condicionada) | Ninguna otra tarea lo edita. Los consejos nuevos van a `src/content/guias/` |
| `prisma/schema.prisma` y `prisma/migrations/**` | M2 (T7.4), M3a, M3b, M3c, M4 (T8.2), M5 (alertas) | Cola serial. **Mismo `enum ModalidadAtrapamiento` para T8.2**: no se define otro |
| `src/lib/env.ts` | T1.6, T8.3 (SOS_*), T8.6, T10.17 (ALERTAS_*), futuro `SENAL_GOLPES` | Un dueño por turno; en serie; todo en `env.ts` con fail-fast |
| `src/core/domain/enums.ts` | T10.2, T10.8 | T10.2 primero; T10.8 después |
| `src/core/zones/computo.ts` y `src/core/zones/mapa.ts` | T3.2/T3.7 (pendiente conectar `agregarConRollup`), T10.1, T10.27, T10.32 | T10.1 primero (cambio acotado); T10.27 solo tras integrar T3.7 |
| `src/core/triage/**` | **T7.5** (minimización hacia Anthropic), T10.22 | **T7.5 integra primero**; T10.22 después |
| `src/core/incidentes/activo.ts` | T10.20 (añadir `tipo` al `select`), T10.31 | Cambio de una línea en T10.20; T10.31 reescribe con `/sdd` |
| `src/lib/sitio.ts`, `src/app/sitemap.ts`, `e2e/support/**`, `shell-v2/navegacion.ts` | T2.5, T5.6 (hechos), T10.25 | T10.25 es el único dueño del cierre |
| `src/core/demo/**` | T2.7 | T10.24 añade **un** archivo nuevo y una línea |
| `playwright.config.ts` | T1.6 | T10.26 solo añade proyectos |
| `package.json` | un solo carril de dependencias | **Esta propuesta no añade ninguna** |

---

## 4. Invariantes "Do No Harm" que rompen el build

Cada invariante dice dónde se prueba. Los números DNH-A se aplican a todo lo de atrapado; DNH-G a todo lo multiamenaza; DNH-T a cada amenaza.

### 4.1 Persona atrapada (DNH-A)

| ID | Invariante | Prueba |
|---|---|---|
| A1 | Primer elemento enfocable de `/sos`, `/sos/atrapado`, `/sos/cerca` y de la pantalla A del wizard = llamada al número local; la pantalla A precede al primer campo | Playwright (orden de foco) + test de componente |
| A2 | La lista negra de 09 §8.3 no aparece en `/sos/**`, `content/atrapado`, `content/guias` (roles atrapado y cerca) ni en el wizard: "ayuda en camino", "ya vienen", "te van a rescatar", "estás a salvo", "aguanta", "estarás bien", "en X horas", "tienes N horas", "no te muevas" sin matiz, "bebe", "toma agua", "torniquete", "usa el modo avión", "pinta una V", "L-", "D-" | Test de contenido |
| A3 | Ninguna cifra de supervivencia ni de tiempo (72 h, minutos de avalancha, etc.) en ninguna pantalla | Test de regex + revisión del `llm-judge` |
| A4 | Un consejo con `estado != publicada`, `bloqueos` no vacío, sin `fuenteUrl`/`fechaConsulta` o con fuente fuera de la lista blanca **no compila o no se renderiza** | Test de tipos + test de montaje |
| A5 | `/sos/**` en N0: cero `fetch` a servidores y cero recursos de terceros | Test de red en E2E |
| A6 | En N0 el estado "Enviado" no existe (solo "Abre tu mensaje" o "Sin enviar"); en el wizard "Recibimos tu aviso" aparece solo tras el 201 | Test de contenido + E2E |
| A7 | Plantillas de SMS ≤160 caracteres y solo GSM-7 con datos de peor caso; Plus Code ida y vuelta contra los vectores oficiales de OLC; el deletreo cubre los 20 símbolos | Test unitario (el set de GSM-7 se escribe como fixture; verificar la tabla contra 3GPP TS 23.038: **NO VERIFICADO aquí**) |
| A8 | Atrapado/SOS nunca aparece en `/mapa`, exportes, `/alertas` ni analítica; la consulta del mapa excluye con `WHERE` explícito, no filtrando en la UI | Test de integración |
| A9 | Un caso atrapado no caduca por tiempo; solo cierra un humano con motivo | Test del servicio de mantenimiento (verificar que `caducaEn` no se asigna) |
| A10 | `/sos/cerca`: B0 con "sí" no muestra pasos de ayuda; ningún texto instruye extraer, mover escombros ni usar símbolos INSARAG | Test de contenido + E2E |
| A11 | Ningún consejo médico (mover, dar comida o bebida, torniquete, liberar compresión) sin estado publicado **y** firma médica vigente | Test de `bloqueos` |
| A12 | Wake Lock, audio y vibración solo tras un gesto; audio nunca autoinicia; ≤3 pulsos por tanda, tandas ≥60 s; ninguna animación con más de 3 destellos por segundo; `prefers-reduced-motion` honrado | Test unitario de parámetros + axe + revisión manual |
| A13 | A 320 px los 4 botones principales visibles sin scroll; objetivos ≥44 px (llamar 80 px) | Playwright |
| A14 | Sin banner de cookies, modal ni enlaces de patrocinio o donación en `/sos/**`, en el wizard atrapado ni en `/seguimiento` | Invariante de diseño existente (T1.4), ampliado |
| A15 | Datos de salud y discapacidad **funcionales** (qué necesita), sin campo libre de diagnóstico; en N0 nada sale del dispositivo sin gesto del usuario | Test de esquema |
| A16 | `flagAislados` no activa el aviso "atrapado" ni CRITICO_VIDA; su piso es URGENTE | Test de triaje |
| A17 | Respuesta idéntica con o sin duplicado (sin oráculo de rastreo) y sin CAPTCHA en las rutas de atrapado | Test de integración |
| A18 | Con `SOS_ATENCION != ACTIVA` (incluido el valor por defecto) el aviso "no hay coordinador de turno en tu zona: llama al número local" aparece **antes** de cualquier campo | Test de componente |
| A19 | La modalidad `ENCERRADO`, `VEHICULO` en agua y `MOVIMIENTO_MASA_LODO`/`NIEVE` no muestran consejos de supervivencia propios mientras estén sin fuente: solo "llama y comparte tu ubicación" | Test del resolvedor |

### 4.2 Multiamenaza (DNH-G)

| ID | Invariante | Prueba |
|---|---|---|
| G1 | Ausencia de datos no es ausencia de peligro: un fallo de fuente nunca se muestra como "sin alertas" | Test con fuente simulada caída |
| G2 | Puente no emite ni reemite alertas como propias; texto fijo "Puente no emite alertas..." en cada tarjeta | Test de componente |
| G3 | `alertas-externas` no se importa desde `/sos`, `/solicitar` ni `/seguimiento` | Test de grafo de imports |
| G4 | Cada estado oficial guarda fuente, hora y caducidad; vencido se oculta ("sin verificar"); ningún color de IDEAM, SGC o DIMAR se traduce a una acción | Test con reloj simulado |
| G5 | Todo `TipoIncidente` tiene entrada en el catálogo, perfil temporal, ≥1 ficha primaria y guía publicada **o** enlace a la autoridad | Test de exhaustividad (build roja si se añade un tipo sin entrada) |
| G6 | Consejo de autoridad extranjera lleva rótulo "Fuente: ... Si tu autoridad local dice otra cosa, sigue a tu autoridad" | Test de `origen` |
| G7 | Cero números de emergencia literales en textos: solo `{NUMERO_EMERGENCIA}` desde el registro | Test de regex |
| G8 | Una guía sin firma nunca se muestra con aspecto oficial: dice "Pendiente de revisión por un experto" | Test de montaje |
| G9 | Un incidente no sísmico nunca lee `ZonaBase.amenaza`/`aaRaw`; los pesos de cada fase suman 1 | T10.1 |
| G10 | Una sola función de supresión por K y un solo `UMBRAL_K_ANONIMATO`; sin desglose público por ficha bajo K | T10.27 |
| G11 | `esSimulacro: true` nunca comparte zona/amenaza con un incidente real | Invariante vigente, ampliada |
| G12 | Puente nunca ordena evacuar ni promete transporte; la ficha `SALIR` solo avisa; los textos de evacuación remiten a la autoridad | Test de contenido |
| G13 | Cifras contradictorias entre fuentes (profundidad que arrastra un carro, altura/distancia de tsunami, ceniza en techo) no se publican | Test: cada consejo con cifra exige certeza A y una fuente por cada autoridad consultada |
| G14 | Paridad dominio-Prisma de `TipoIncidente`; `ADD VALUE` en migración propia | Test de paridad + revisión de la migración |
| G15 | Las 8 fichas heredadas son idénticas a `FICHA_POR_CATEGORIA`/`ATAJOS`; ninguna ficha tiene padre inexistente | T10.5 |
| G16 | El cliente tolera valores de enum desconocidos y los muestra como "Otro" (expandir/contraer) | Test de componente |
| G17 | La IA no decide sola; las reglas nuevas añaden y no reemplazan; corpus por amenaza antes de activar | T10.22 |
| G18 | Un incidente con `tipo` nuevo no pierde su guía por ser "fuera de temporada" (un huracán fuera de temporada existe) | Test de resolvedor |

### 4.3 Por amenaza (DNH-T)

| Amenaza | Lo específico que no puede fallar | Fuente (informe -> primaria) |
|---|---|---|
| **Sismo** | No correr mientras se mueve; el marco de la puerta no es un lugar seguro; no ascensor; en costa, si no te podías mantener de pie, sube a zona alta **sin esperar aviso**; el consejo "salir o quedarse" según construcción **no se publica** sin ingeniero estructural | 10b §3.1 -> SGC [P-12], IDIGER/Bomberos de Bogotá [P-13], DIMAR [P-14], SGC tsunamis [P-15] |
| **Tsunami** | "Alerta personal": evacuar sin esperar orden ante señal natural; **no es una sola ola**; los estados oficiales (INFORMATIVO, VIGILANCIA, ADVERTENCIA, ALERTA, CANCELACIÓN) no son consecutivos; la guía solo se muestra en municipios del Pacífico; Puente enlaza y no reemite boletines técnicos (el mensaje público lo da la UNGRD); cifras de altura y distancia sin publicar | 10b §3.6, 08 §4.2 -> DIMAR Protocolo v3 2022 [P-14] |
| **Inundación** | No caminar, nadar ni conducir por agua en movimiento; no encerrarse en un ático; la cifra de profundidad para vehículos **sin publicar**; vehículo atrapado en agua sin publicar | 10b §3.2 -> Ready.gov [P-02], IFRC PAPE [P-10] |
| **Avenida torrencial** | "Avalancha" en el habla colombiana mapea aquí; sin aviso previo: el consejo es "aléjate del cauce hacia terreno alto" y el sistema no promete tiempos | 10b §3.2 -> IFRC [P-11], CDC [P-19] |
| **Deslizamiento** | No entrar a la zona del deslizamiento si alguien está atrapado: indicar la ubicación a los rescatistas; no publicar umbral de lluvia (no calibrado a Colombia); atrapado bajo lodo = sin fuente, certeza D, texto honesto | 10b §3.3, §4.1 -> Ready.gov [P-09], CDC [P-19] |
| **Incendio forestal** | Evacuar cuando lo ordene la autoridad; la respuesta puede demorar o ser imposible (decirlo sin asustar); no publicar la cifra de despeje de 9 m (de EE. UU.); el consejo de último recurso (cubrirse con tierra) es certeza C: **no se publica** | 10b §3.4 -> Ready.gov [P-03], IFRC [P-10] |
| **Erupción volcánica** | Usar "estados de alerta" (verde, amarillo, naranja, rojo), no "niveles"; **no escribir nombres de volcanes ni su estado actual** (no verificado; enlazar al SGC); lahar: no se cruza; sin cifra de ceniza en techo | 10b §3.5 -> SGC [P-16], Ready.gov [P-05], IFRC [P-10] |
| **Ciclón tropical** | Evacuar si lo ordena la autoridad; no extrapolar la estadística de marejada de EE. UU.; no publicar niveles de la Gobernación de San Andrés (no verificado); monóxido: generadores solo afuera | 10b §3.7 -> Ready.gov [P-06], CDC [P-20] |
| **Tormenta severa** | Sin guía en v1 (rayo y granizo: NO VERIFICADO); solo fichas y enlace a la autoridad | 08 §4.12; 08 NV |
| **Sequía** | Sin SOS de rescate ni ficha ATRAPADO; no mostrar cifras de agua de Sphere (mezcla de ediciones); las señales de brote solo agregadas con K | 12b §5.2 |
| **Ola de calor** | Golpe de calor = llamar al número local; **no** copiar "centros de enfriamiento" (no existen como política colombiana verificada); la definición oficial colombiana de ola de calor: NO VERIFICADO | 10b §3.8 -> Ready.gov [P-07], CDC [P-18] |
| **Ola de frío** | Fase 2; la regla actual "frío" -> `REFUGIO` es incorrecta para hipotermia; no hay guía colombiana verificada para población | 10b §3.9, 08 R10 |
| **Avalancha de nieve** | Sin UI propia en Colombia; ninguna cifra de supervivencia (los estudios discrepan); en la primera hora la plataforma no aporta nada | 08 §5.3, 08 W4 |

---

## 5. Lo que NO se puede resolver con código

Se suma a la tabla del plan maestro §9 (que sigue vigente).

| Qué | Por qué bloquea | Dueño | Plan B honesto |
|---|---|---|---|
| **Revisor médico** (urgencias o Cruz Roja Colombiana) | Sin firma no salen: mover a un herido, dar comida o bebida, síndrome de aplastamiento, torniquete, "muévete despacio" vs "no te muevas", niños y embarazadas, hipotermia/calor bajo escombros (09 §12.1, M1-M10) | Cristian | Solo "llama y comparte tu ubicación" + presión directa si sangra (F1) |
| **Experto en rescate USAR/Bomberos** | Conflicto gas vs teléfono (IFRC vs Ready.gov/UNGRD, 09 C1); patrón y *T* del marcapasos; silencio total; símbolos INSARAG | Cristian | `SENAL_GOLPES` apagada; sin consejo de gas |
| **Experto en rescate acuático** | Vehículo en agua: quedarse vs abandonar (10b §9, 09 C6) | Cristian | Texto "llama y comparte tu ubicación" |
| **Ingeniero estructural** | "Salir o quedarse" en un sismo según tipo de construcción (10b D-2) | Cristian | "Protégete y sal cuando pare" |
| **Abogado colombiano** | Base legal para tratar ubicación y salud de una persona atrapada y de **terceros** (Ley 1581 art. 6 b, 09 J1); menores; "última posición conocida"; responsabilidad por el consejo; uso de nombres/logos de UNGRD/SGC/Cruz Roja; falsa alarma | Cristian | Operar solo N0 local |
| **Texto oficial colombiano** de cada consejo (UNGRD, Cruz Roja Colombiana, SGC, DIMAR) | La mayor brecha de seguridad vital: casi todo lo verificado de inundación, incendio y vehículo es de EE. UU. (12b D-12b-6) | Cristian | Rótulo "Fuente: EE. UU." + "sigue a tu autoridad local" |
| **Permisos de reproducción** | Licencia de Ready.gov, CDC e IFRC no verificada (10b D-10); SGC, DIMAR, UNGRD | Cristian / abogado | Paráfrasis con atribución |
| **Operadores del 123** | Si aceptan Plus Codes y si existe SMS al 123 en Colombia: NO VERIFICADO (09) | Cristian | El SMS va a un contacto de confianza, no al 123 |
| **Pruebas en dispositivos reales** | GPS bajo escombros, `sms:`/`tel:`, Wake Lock en iOS, vibración, volumen del pitido, batería (3 Android + 2 iPhone) (09 T-ATR-8) | Cristian | Declarar los límites en la UI |
| **Prueba de comprensión bajo estrés simulado** | 5 personas, tarjeta 20 s, "¿qué haces primero?" (≥4/5; 10b §7 etapa 4) | Cristian | Heurística experta marcada "no probada" |
| **Quién valida el corpus es-CO** del triaje por amenaza | La IA no valida su propio corpus (08 D-A8) | Cristian | Reglas actuales intactas; amenazas nuevas sin IA |
| **Organizaciones aliadas por amenaza** | Sin rescatistas que atiendan, la modalidad solo ordena una cola (R12) | Cristian | N0 solamente |
| **Coordinador real que fije pesos** | `peligroInminente`, bono de antigüedad, pesos del perfil lento, umbral de agrupación de reportes: todo diseño propio sin fuente (12b D-12b-9) | Cristian | Pesos neutros (sin cambio) |
| **Mapas de amenaza abiertos por municipio** (SGC/IDEAM/DIMAR) | NO VERIFICADO que existan; sin ellos `ZonaAmenaza` queda vacía | Cristian (cartas formales) | La capa se excluye; el índice sigue siendo reactivo |
| **Cuentas, llaves y cartas** | `MAP_KEY` de FIRMS, carta a IDEAM sobre `UngrdApi`, permiso a GDACS por licencia contradictoria (11b D3, D5) | Cristian | Fuentes no usadas |
| **Traducciones de seguridad vital** | Texto en inglés/portugués solo con hablante nativo + retrotraducción (10b D-6) | Cristian | Solo es-CO al inicio |
| **Que ocurra un evento real durante el lanzamiento** | No se lanza en emergencia real sin N1 | Cristian | Posponer |

---

## 6. Decisiones que son de Cristian

Las marcadas **(3C)** reducen o reemplazan algo existente y exigen tres confirmaciones en intercambios distintos (REGLA #6.0). **Ninguna de las tareas T10.x quita funcionalidad por sí misma;** las dos que la reducen están separadas y condicionadas (T10.27, T10.34).

| ID | Decisión | Opciones | Recomendación | Por qué es suya |
|---|---|---|---|---|
| **D-13-1** | Aprobar la resolución de contradicciones de §0 (C1-C8) | Aprobar / pedir otra | Aprobar | Fija nombres y modelo; cambiar después es una migración |
| **D-13-2** | Ampliar `TipoIncidente` con 10 valores + `amenazasAsociadas` en M3a/M3b, y la cola de migraciones propuesta (M3a, M3b antes del SOS, que pasa a M4) | Sí / mantener `OTRO` + subtipo | Sí. `INCENDIO` se conserva (08 D-A2); aceptar la excepción de `ADD VALUE` irreversible | Migración sobre tabla central y renumerar la cola del plan |
| **D-13-3** | **Tarjeta mínima provisional del atrapado.** Publicar las líneas con fuente primaria colombiana (UNGRD 2024: cubrirse boca y nariz, silbato o golpes en vez de gritar, texto antes que llamada) con rótulo "Resumen de la guía UNGRD; aún sin revisión de un experto", antes de tener firmas | Publicar provisional / esperar firmas | **Publicar provisional solo esas líneas** (C-A2, C-A4, C-A5, C-A10 de 09; certeza A, fuente primaria colombiana), nada de lo bloqueado. Negar a quien está atrapado lo que la guía oficial sí dice también es un daño | Es una excepción a la regla de 2 firmas (10b inv. 2) y puede dar apariencia oficial: lo decide el dueño con el abogado |
| **D-13-4** | Qué hacer con `informacion.ts` y las 4 correcciones | (a) Añadir la guía nueva al lado, marcar la vieja "pendiente de revisión" y aprobar las 4 correcciones; (b) solo añadir; (c) no tocar | (a) | **(3C) si marcar la guía vieja reduce su visibilidad.** Las correcciones de errores (número de Cruz Roja, reingreso, tablero eléctrico, ICBF) no reducen alcance pero tocan texto existente |
| **D-13-5** | Marcapasos de golpes en la v1 y pitido electrónico como apoyo | Construir con `SENAL_GOLPES` apagada / posponer | Construir apagada; **ninguna fuente oficial avala sonar el celular** (09 P6); *T* lo fija USAR COL/Bomberos | Es una señal de vida: un mal intervalo o un falso sentido de seguridad cuestan vidas |
| **D-13-6** | Categorías de necesidad: ¿opción A (fichas, sin tocar el enum) o ampliar `CategoriaNecesidad`? | A / ampliar (08 A6) | A en la primera entrega; ampliar solo con datos reales (revisar en I9) | Toca el enum central y el matching |
| **D-13-7** | Fase `ALERTA` y estado oficial con caducidad (M3c) | Sí / perfil derivado solamente | Perfil derivado ahora; `ALERTA` cuando haya un experto para los pesos y D-A6 decida la ventana | Cambia el modelo de fases y el contrato de zonas |
| **D-13-8** | "Última posición conocida" guardada en el dispositivo | Incluir / posponer | Posponer a v2 y al abogado (09 P8, J3) | Dato de ubicación sensible; riesgo de mostrar una ubicación vieja como actual |
| **D-13-9** | **(3C)** Corregir la supresión por K en el mapa público (`criticos` y `desactualizados`) y roll-up regional | Sí / no | Sí, pero verificando primero que `/mapa` sea público sin sesión | Reduce lo que hoy se muestra; es el único hallazgo de privacidad ya desplegado |
| **D-13-10** | Abrir `/alertas` y la franja de `/recursos` (IDEAM CAP, USGS, GDACS) | Bandera apagada hasta aprobar el copy / sin alertas | Construir con la bandera apagada; encender tras revisión del copy por un experto | Es política de comunicación pública y licencias (CC BY 4.0, CC BY-SA; 11b D6) |
| **D-13-11** | Alcance de las guías v1: 6 amenazas (recomendado) o más | 6 / 9 | 6; fase 2 para ciclón, calor y frío | Tiempo del revisor humano |
| **D-13-12** | Nivel de revisión de idioma para consejos de vida (A nativo + retrotraducción) | A / C (máquina) | A para VIDA y "atrapado"; solo es-CO al inicio | Costo |
| **D-13-13** | Tuteo ("tú") en seguridad | Tú / usted | Tú, coherente con el sitio y el SOS (10b D-7) | Tono de marca |
| **D-13-14** | ¿Incluir emergencias no naturales (químicas, tecnológicas, epidemias)? | Fuera / `OTRO` sin guía | Fuera (08 W5, D-A9) | Misión y responsabilidad legal |
| **D-13-15** | Fuentes extranjeras (Ready.gov) con rótulo mientras no haya el texto colombiano | Con rótulo / esperar | **Esperar** para vehículo en agua y atrapado bajo escombros; rótulo para el resto (08 D-A4) | Un consejo de vida equivocado causa daño |
| **D-13-16** | Quién revisa: médico, rescatista, ingeniero estructural, abogado | Nombres | Cruz Roja Colombiana (miembro de IFRC) como aliado natural (10b D-3); sin nombres no se publica ningún VIDA | Solo él puede conseguirlos |

---

## 7. No verificado

Heredo todo lo que cada informe dejó marcado. Lo que afecta directamente a esta propuesta:

1. **Texto oficial colombiano** (UNGRD, Cruz Roja Colombiana, SGC, DIMAR) de casi todo consejo de inundación, incendio, vehículo, volcán, frío y calor: lo verificado es de Ready.gov, IFRC, CDC o resúmenes (12b, 10b).
2. **Persona atrapada por lodo, lahar, nieve o en vehículo en agua:** sin guía oficial abierta; certeza D o C (09 §2, 10b §4.1).
3. **Eficacia del altavoz del teléfono a través de escombros, y precisión del GPS bajo escombros:** sin fuente (09).
4. **Valor de *T*** del marcapasos, "tandas ≥60 s", "máx. 3 pulsos", umbrales de GPS, agrupación de reportes, retraso de publicación, pesos de triaje y de índice, frescuras máximas de alertas: **diseño propio sin fuente**.
5. **Si los operadores del 123 aceptan Plus Codes**, y si existe SMS al 123.
6. **La regla de las 72 horas** y todas las cifras de supervivencia (avalancha de nieve: estudios discrepantes): sin fuente primaria.
7. **Síndrome de aplastamiento para el ciudadano**, dar de beber o comer, mover al herido, torniquete: sin regla ciudadana (la nota INSARAG es para equipos USAR).
8. **Estado actual de los volcanes y su lista**, definiciones de colores de alerta del IDEAM, estados de huracán del NHC, mapeo exacto de umbrales del protocolo de tsunami.
9. **Aplicabilidad real y definición oficial** de ola de calor y helada en Colombia; si "tormenta severa" tiene guía oficial.
10. **Mapas de amenaza abiertos por municipio** (SGC/IDEAM/DIMAR); `UngrdApi` sin licencia declarada.
11. **Riesgos de migración R1-R11:** conocimiento general de PostgreSQL/Prisma, **no contrastado con su documentación** (08 §6.7). Que `ADD COLUMN` nullable no reescriba la tabla: verificar en el RFC.
12. **Tabla GSM-7**: se usa como fixture; verificar contra la especificación.
13. **Estado real de `recursos/page.tsx`, `informacion.ts` y `solicitar-v2/**`** al momento de empezar cada tarea: otras rondas pudieron cambiarlos; esta síntesis no los releyó línea por línea.
14. **Nada se ejecutó:** ni tests, ni migraciones, ni E2E. Docker no arranca en esta máquina (ronda 1), por lo que ninguna tarea de BD ni de E2E puede darse por verificada hasta correr en CI.
15. **Que `/mapa` sea público sin sesión** (12b revisó el componente, no la ruta).

---

## 8. Valoración honesta y oportunidades de mejora

**Qué tan bueno es esto hoy.** El diseño es coherente y accionable: resuelve ocho contradicciones, mantiene lo existente, no añade dependencias y deja 34 tareas con archivos exactos. Pero **el cuello de botella no es el código**: es conseguir un médico, un experto en rescate, un abogado y los textos oficiales colombianos. Sin ellos, la "guía completa" que se pidió se queda en rutas y fichas con la guía marcada "pendiente de revisión", y el modo atrapado en "llama y comparte tu ubicación" más, si se aprueba D-13-3, una tarjeta mínima de la guía UNGRD. Eso es honesto y es lo correcto; lo que no puede hacerse es llenar el vacío con consejos de prensa o de EE. UU. sin rótulo. Cuánto mejora de aquí en adelante depende casi por completo de D-13-16.

1. **Ejecutar ya las dos tareas de menor riesgo y mayor valor: T10.1 (el índice usa amenaza sísmica en todo incidente) y T10.2.** Son verificables sin Docker en cuanto a unit tests, y evitan que una inundación se priorice con la amenaza equivocada.
2. **Pedir el texto oficial a la UNGRD y a la Cruz Roja Colombiana esta semana** (D-13-16), con el borrador de T10.14 en la mano: es lo que desbloquea toda la seguridad vital.
3. **Una sesión con USAR COL/Bomberos y un médico de urgencias** antes de fijar T10.11 y los consejos BLOQUEADO: una hora de ellos vale más que cualquier cantidad de investigación mía.
4. **Evitar el riesgo de la primera ola de contenido:** no publicar consejos de vida con apariencia oficial sin firma; si no hay revisor en 6 semanas, el plan B es el modo N0 con "llama y comparte" y enlaces a la autoridad, y es suficiente para la vitrina.
5. **Medir antes de optimizar:** batería, GPS y SMS en dispositivos reales (09 T-ATR-8) pueden obligar a rediseñar A3/A4.

---

## Apéndice A. Fuentes primarias citadas (consultadas por los informes el 2026-12-15; esta síntesis no las reabrió)

| ID | Fuente | URL |
|---|---|---|
| F1 | UNGRD, Guía de preparativos ante sismo, nov-2024 (págs. 40-43) | http://repositorio.gestiondelriesgo.gov.co/bitstream/handle/20.500.11762/41025/Guia-sismos-digital-f%20(5).pdf?sequence=4&isAllowed=y |
| F2 | Cruz Roja Americana, Earthquake Preparedness Checklist | https://www.redcross.org/content/dam/redcross/get-help/pdfs/earthquake/EN_Earthquake-Preparedness-Checklist.pdf |
| F3 | Ready.gov, Earthquakes | https://www.ready.gov/earthquakes |
| F4 | CDC, Stay safe after an earthquake | https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html |
| F5 | CT Prepares, Earthquakes ("Trapped under debris") | https://portal.ct.gov/ctprepares/types-of-emergencies/earthquakes |
| F6 | IFRC/Save the Children, mensajes clave caps. 13 y 14 | https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf · https://www.ifrc.org/sites/default/files/2021-06/14-LANDSLIDE-HR.pdf |
| F7 | Ready.gov, Landslides and Debris Flow | https://www.ready.gov/landslides-debris-flow |
| F8 | Ready.gov, Floods | https://www.ready.gov/floods |
| F9 | INSARAG MWG, crush syndrome v1.3 (para equipos USAR, no para público) | https://www.insarag.org/wp-content/uploads/2023/03/Attachment-C-MWG-The-Medical-Management-of-the-Entrapped-Patient-with-Crush-Syndrome-final-draft-March-2023.pdf |
| F11 | IFRC, International first aid guidelines 2020 | https://www.ifrc.org/sites/default/files/2022-02/EN_GFARC_GUIDELINES_2020.pdf |
| F12 | Alcaldía de Cali, llamado al silencio en zonas de rescate (12-ago-2026) | https://www.cali.gov.co/publicaciones/193632/organismos-de-socorro-y-autoridades-hacen-un-llamado-a-mantener-el-silencio-y-despejar-las-zonas-de-rescate/ |
| F20 | Open Location Code (especificación) | https://github.com/google/open-location-code/blob/main/Documentation/Specification/specification.md |
| F23 | WCAG 2.2, criterio 2.3.1 | https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html |
| P-02..P-09 | Ready.gov: floods, wildfires, tsunamis, volcanoes, hurricanes, heat, winter-weather, landslides | https://www.ready.gov/floods · /wildfires · /tsunamis · /volcanoes · /hurricanes · /heat · /winter-weather · /landslides-debris-flow |
| P-10 | IFRC PAPE 2.0 (ES / EN) | https://www.ifrc.org/sites/default/files/2021-08/PAPE-2.0-Spanish_lowres.pdf · https://www.ifrc.org/sites/default/files/PAPE-2.0-English.pdf |
| P-12 | SGC, preparativos ante un sismo | https://www2.sgc.gov.co/Noticias/Paginas/Informaci%C3%B3n-de-preparativos-ante-un-Sismo.aspx |
| P-13 | IDIGER + Bomberos de Bogotá (bogota.gov.co, 2026-11-03) | https://bogota.gov.co/mi-ciudad/seguridad/2026-11/recomendaciones-y-que-hacer-en-caso-de-un-sismo-o-terremoto-en-bogota |
| P-14 | DIMAR, Protocolo Nacional de Detección y Alerta de Tsunami v3 (2022) | https://www.dimar.mil.co/sites/default/files/noticias/PROTOCOLO%20DETECCIO%C3%ACN%20Y%20ALERTA%20POR%20TSUNAMI_%20FIRMADO_11-02-2022.pdf |
| P-15 | SGC, Colombia es un país en riesgo de tsunamis | https://www2.sgc.gov.co/Noticias/Paginas/Colombia-es-un-pais-en-riesgo-de-tsunamis.aspx |
| P-16 | SGC, estados de alerta por actividad volcánica | https://www2.sgc.gov.co/Paginas/estados-de-alerta-volcanes.aspx |
| P-18..P-20 | CDC: calor y salud, deslizamientos (es), monóxido de carbono | https://www.cdc.gov/heat-health/about/index.html · https://www.cdc.gov/es/disasters/landslides.html · https://www.cdc.gov/carbon-monoxide/about/index.html |
| 11b | IDEAM, feed CAP 1.2 (CC BY 4.0) | https://alertascap.ideam.gov.co/ospa/xml |
| 12b | ICBF, línea 141 | https://www.icbf.gov.co/linea-141 |

Cada URL fue leída por el informe indicado el 2026-12-15; donde un informe marcó "solo resumen de buscador" (UNGRD Circular 085, Plan Nacional de Ciclones, procedimiento IDEAM, MinSalud), esta síntesis no las usa como base de ningún consejo.

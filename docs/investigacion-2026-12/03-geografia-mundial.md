# 03 — Geografía mundial para selects en cascada (País → Región → Municipio)

Fecha de consulta de TODAS las fuentes: **2026-12-15**. Fase solo lectura: no se tocó código ni `.env`.
Skills aplicadas: `data-engineer` (ETL + gate de calidad de 7 dimensiones), `arquitecto-senior` (opciones, ADR, compatibilidad).
Etiquetas: **[V]** verificado en la fuente hoy · **[E]** estimación mía (con método) · **NO VERIFICADO** · **DECISIÓN PENDIENTE** (REGLA #6.0).

---

## 0. Resumen ejecutivo (lo que cambia decisiones)

1. **Columna vertebral = GeoNames (CC BY 4.0, uso comercial permitido, diario)** para país/ADM1/ADM2 + nombres alternos multilingües. Único candidato global con licencia limpia, jerarquía con ids estables (`geonameId`) y actualización diaria [V].
2. **Colombia NO se resuelve con GeoNames: se queda con DANE DIVIPOLA** (dataset `gdxc-w37w`, licencia CC BY-SA 4.0 [V]). Es la fuente de `codMpio` ya usada; se conserva intacta. Oficiales nacionales (DANE, Census/FIPS, IBGE) mandan sobre GeoNames donde existan.
3. **Evitar toda fuente ODbL/GPL/no-comercial en el JSON que servimos**: OSM/Nominatim/Photon-datos, Overture `divisions`, dr5hn (base de `country-state-city`) son ODbL (share-alike); GADM prohíbe uso comercial y redistribución; el repo `country-state-city` figura GPL-3.0 y no trae ADM2. Eurostat LAU: términos contradictorios para uso comercial → no usar sin aclararlo.
4. **geoBoundaries: la licencia es POR PAÍS** (India=ODbL, EE. UU.=Dominio público, Brasil=CC BY 3.0 IGO, Colombia=CC BY 4.0). Útil después para polígonos (DEUDA.md ya lo cita), no para los selects. Nunca asumir "CC BY" global.
5. **Nominatim prohíbe autocompletar** y limita a 1 req/s; el demo de Photon "para búsquedas muy ocasionales". Los selects deben salir de **datos locales**, nunca de una API externa en runtime. Y, por privacidad del botón de pánico, **no enviar coordenadas exactas a terceros** para "adivinar" el municipio.
6. **Tamaños: caben holgados en JSON estático** (Colombia ≈ 28 KB crudo, EE. UU. ≈ 87 KB, Brasil ≈ 150 KB [E]); con sharding por ADM1 el mayor shard ≈ 23 KB crudo. Mundo ADM2 ≈ 2,3 MB de `admin2Codes.txt` [V] → ~46 mil unidades [E].
7. **Compatibilidad:** tabla nueva `geo_unit` + mapeo 1:1 a `Municipio.codDane` (aditivo). `Caso.codMpio` es `Char(5) NOT NULL` con FK: casos de otros países **no caben** sin tocarlo → requiere ADR y es **DECISIÓN PENDIENTE** (ver §7).
8. **Lo que NO se puede afirmar hoy:** cuántos países tienen ADM2 utilizable en GeoNames y con qué calidad. El ETL debe producir esa matriz de cobertura antes de prometer "todo el mundo".

---

## 1. Fuentes evaluadas (licencia verificada)

| Fuente | Licencia (verificada) | Niveles útiles | Veredicto | URL |
|---|---|---|---|---|
| **GeoNames** | CC BY (atribución; "commercial use is allowed" según su página); actualización diaria | País, ADM1, ADM2 (ADM3/4 parcial); `alternateNamesV2` con idioma y `isPreferredName` | **ADOPTAR** (base global) | https://www.geonames.org/export/ · https://download.geonames.org/export/dump/readme.txt |
| **DANE DIVIPOLA** (datos.gov.co `gdxc-w37w`) | CC BY-SA 4.0, atribución DANE; actualizado 2025-01-25 | Depto, municipio, isla, área no municipalizada, lat/lng | **ADOPTAR para CO** (ya en `scripts/seed-geografia.ts`) | https://www.datos.gov.co/api/views/gdxc-w37w |
| **geoBoundaries** (gbOpen) | "compatibles con CC-BY 4.0 u ODbL", **por país** | ADM0–ADM5 con polígonos | Solo polígonos futuros; revisar licencia país a país | https://www.geoboundaries.org/ |
| **Natural Earth** | Dominio público (página de términos) | ADM0/ADM1 aprox.; ADM2 **NO VERIFICADO** | Opcional: fronteras de referencia; no sirve para ADM2 | https://www.naturalearthdata.com/about/terms-of-use/ |
| **Who's On First** | Mixta: CC0 en parte, "other" en GitHub; crédito y enlace a la licencia requeridos; descargas oficiales "en pausa" (las patrocina Geocode Earth) | county ≈ 47 431 (conteo 2023) | Alternativa de contraste; riesgo de licencia por registro | https://whosonfirst.org/docs/licenses/ · https://whosonfirst.org/download |
| **Overture Maps `divisions`** | **ODbL** (incluye datos OSM); 12 subtipos; mensual; cobertura sub-condado "irregular" | country→microhood | **Evitar** en el artefacto servido (share-alike) | https://docs.overturemaps.org/guides/divisions/ |
| **OSM / Nominatim** | Datos ODbL; API: máx. 1 req/s, **autocompletar prohibido**, producción comercial sin garantía | — | **No usar en runtime**; solo geocodificación inversa puntual y propia | https://operations.osmfoundation.org/policies/nominatim/ |
| **Photon** | Software Apache-2.0; demo "solo búsquedas muy ocasionales", sin garantías; soporta search-as-you-type; datos OSM (ODbL, no confirmado en la página) | — | Solo si se autoalojara; no necesario para selects | https://github.com/komoot/photon |
| **GADM** | "Uso académico y no comercial"; **comercial y redistribución NO sin permiso** (Austria CC BY-SA 2.0) | ADM0–5 | **PROHIBIDO** para Puente | https://gadm.org/license.html |
| **dr5hn/countries-states-cities-database** (base de `country-state-city`) | **ODbL 1.0** (share-alike); 250 países, 5 327 estados, 172 355 ciudades; actualizado 2026-12-07 | País, estado, ciudad (sin ADM2 formal) | **Evitar** (ODbL) | https://github.com/dr5hn/countries-states-cities-database |
| **npm `country-state-city`** | Repo GitHub `harpreetkhalsagtbit/country-state-city` muestra **GPL-3.0**; la licencia del paquete npm **NO VERIFICADO** (npmjs bloqueó el acceso, 403); sin ADM2 | país/estado/ciudad | **No usar** (GPL + sin nivel 3 + fuente ODbL) | https://github.com/harpreetkhalsagtbit/country-state-city |
| **US Census** (condados/FIPS) | TIGER/Line "not copyrighted" (ficha data.gov; no usa la frase "dominio público"); 3 143 condados + ~100 equivalentes en territorios | Estado, condado | **Usable**; geoBoundaries también lista EE. UU. como Public Domain | https://catalog.data.gov/dataset/tiger-line-shapefile-2023-nation-u-s-county-and-equivalent-entities · https://www.census.gov/geographies/reference-files.All.html |
| **Eurostat GISCO NUTS/LAU** | **Contradictorio**: aviso "© EuroGeographics"; una página dice contactar para uso comercial, otra prohíbe uso comercial | NUTS, LAU | **No usar** hasta aclarar con EuroGeographics (UE cubierta por GeoNames) | https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units |
| **ISO 3166-2** | Texto oficial de ISO no libre; sin declaración clara de uso comercial gratuito para -2. Copia abierta vía CLDR bajo Unicode License v3 (según datahub) | Códigos de subdivisión | **No depender de ISO**: usar ids de fuente + código ISO-3166-1 alpha-2 para país (el alpha-2 lo da GeoNames `countryInfo.txt`: 252 filas [V]) | https://datahub.io/core/iso-3166-2 |
| **CLDR** | Unicode License v3 (inferido del dataset anterior; la página CLDR **NO VERIFICADO** hoy) | Nombres de países localizados (territorios); **sin** nombres de municipios | Nombres de país: usar `Intl.DisplayNames` del navegador (estándar ECMA-402, **no consultado hoy**) | https://cldr.unicode.org/translation/displaynames/countryregion-territory-names |

Observación sobre geoBoundaries (licencia por país, consultado vía API):
India ADM2 ODbL, 736 unidades (año 2021) · EE. UU. ADM2 Public Domain, 3 233 · Brasil ADM2 CC BY 3.0 IGO, 5 570 · Colombia ADM2 CC BY 4.0, 1 122.
URLs: `https://www.geoboundaries.org/api/current/gbOpen/{IND|USA|BRA|COL}/ADM2/`.

**Cuidado ODbL (para la decisión legal, no es asesoría jurídica):** si servimos un JSON derivado de una base ODbL, el "derivative database" debe compartirse bajo ODbL. Por eso la regla de la tubería es **ingerir solo CC BY / CC BY-SA / dominio público** y mantener `licencia` + `atribucion` por fila. Qué implica exactamente CC BY-SA 4.0 (DANE) para un JSON derivado combinado con GeoNames: **NO VERIFICADO — pregunta para abogado** (06-legal-privacidad.md).

---

## 2. Tamaños y filas (números)

Verificados [V]: GeoNames hoy (`download.geonames.org/export/dump/`): `admin1CodesASCII.txt` 148 KB · `admin2Codes.txt` 2,3 MB · `countryInfo.txt` 31 KB (252 países/territorios) · `allCountries.zip` 403 MB · `alternateNamesV2.zip` 196 MB · `IN.zip` 15 MB · `US.zip` 68 MB · `BR.zip` 6,8 MB · `CO.zip` 2,1 MB · `hierarchy.zip` 2,0 MB (relaciones padre-hijo). Estos zips son insumo de build, **nunca se sirven al usuario**.

Estimaciones [E] (método: fila compacta `["<id>","<nombre>"],` = 8 B + id + nombre; nombre medio ≈ 11-14 B; gzip ≈ 35-45 % del crudo; sin alt-names ni coordenadas):

| País | Unidades nivel-2 (fuente) | Nivel-1 | JSON crudo | gzip aprox. | Estrategia |
|---|---|---|---|---|---|
| Colombia | 1 122 (geoBoundaries) / 1 103 municipios DANE + 18 ANM + 8 distritos especiales (reporte secundario, **verificar en DANE**) | 33 | ≈ 28 KB | ≈ 11 KB | 1 archivo |
| India | 736 (gb, año 2021; el real actual **NO VERIFICADO**, ~780) | 36 | ≈ 20 KB | ≈ 8 KB | 1 archivo |
| EE. UU. | 3 143 (Census) / 3 233 (gb, con territorios) | 51-56 | ≈ 87 KB | ≈ 33 KB | **shard por estado** (51 archivos; Texas, 254 condados, ≈ 7 KB) |
| Brasil | 5 570 (IBGE vía gb) | 27 | ≈ 150 KB | ≈ 58 KB | **shard por UF** (Minas Gerais, 853 municipios, ≈ 23 KB) |
| Todo el mundo ADM1 | ≈ 4-5 mil (admin1CodesASCII 148 KB; dr5hn cuenta 5 327) | — | ≈ 150 KB | ≈ 50 KB | 1 archivo por país |
| Todo el mundo ADM2 | ≈ 46 mil [E: 2,3 MB / ~50 B por línea; consistente con WOF "county" 47 431] | — | ≈ 1,3 MB | ≈ 450 KB | por país/ADM1 |

Con nombres alternos (es/en/pt/fr + idioma local) sumar ≈ +40 % [E]. Con centroides `lat/lng` ≈ +17 B/fila [E]: **no enviar al cliente en el JSON de selects**; viven en un archivo aparte o solo en SQL.
SQL (Neon): ≈ 51 mil `geo_unit` + ≈ 150 mil nombres filtrados por idioma [E]: decenas de MB, trivial. El límite del plan de Neon **NO VERIFICADO** (no se consultó).
Referencia GeoNames de volumen total (https://www.geonames.org/statistics/): India 660 068 features, EE. UU. 2 241 505, Brasil 235 530, Colombia 82 096 (mundo 13 477 902) — sirve para dimensionar el insumo, no el catálogo.

---

## 3. Tubería de datos (ETL reproducible)

`scripts/geo/` (TypeScript, mismo estilo que `scripts/seed-geografia.ts`: zod, idempotente, falla claro). Pasos:

1. **Pin de snapshot**: URL + fecha + SHA-256 de `countryInfo.txt`, `admin1CodesASCII.txt`, `admin2Codes.txt`, `hierarchy.txt`, y de los `{CC}.zip` (para lat/lng y feature code) + `alternateNamesV2` filtrado. Se guarda en `geo_source_release`.
2. **Extract**: GeoNames (global) + DANE (CO) + opcional Census/IBGE como override oficial. Descarga solo en CI/local con aprobación explícita (son archivos de hasta 403 MB).
3. **Transform**:
   - Filtrar feature codes `PCLI/PCLD/…` (país), `ADM1`, `ADM2` (ADM3 solo si pasa el gate de §9).
   - Resolver padre con `hierarchy.txt` (tipo `ADM`), no por concatenación de códigos (los `admin1` de GeoNames son mayormente FIPS, no ISO; ISO solo para US, CH, BE, ME según el readme [V]).
   - Nombres: `name` (UTF-8 oficial/local) + `alternateNamesV2` filtrado a idiomas permitidos con `isPreferredName`; descartar `isHistoric`.
   - Normalizar NFC; generar `search_key` = minúsculas + NFD sin diacríticos + sin puntuación (para buscar "bogota" → Bogotá).
   - **Colombia**: DANE manda; cruce DANE↔GeoNames por nombre normalizado + distancia de centroide **solo** para colgar nombres alternos (no para el id). Los códigos de GeoNames para CO no son DIVIPOLA (los admin1 son mayormente FIPS) — supuesto a validar en el ETL.
4. **Load**: upsert idempotente a Postgres + emisión de JSON versionado.
5. **Gate de calidad (data-engineer, 7 dimensiones)**: completitud (todo ADM2 con padre ADM1 y nombre), unicidad (`(source, source_id)`), rango (lat∈[-90,90], lng∈[-180,180]), referencial (padres existen), **volumen** (alerta si un país cambia >5 % filas frente a la versión previa), freshness (snapshot < 35 días), lineage (`geo_source_release`).
6. **Matriz de cobertura** por país (nº ADM1, nº ADM2, % con centroide, % con nombre en es/en): sale del ETL y decide qué países se publican con 3 selects. **Hoy no existe: es la primera entrega del ETL.**
7. **Nunca borrar ni reutilizar ids**: una unidad que desaparece del origen se marca `valid_to` + `replaced_by`; los `Caso` históricos apuntan a ella (REGLA #6.0, y Colombia crea municipios nuevos con cierta frecuencia).

Cadencia: re-ejecución mensual por cron (GitHub Action) abriendo PR con el diff (no deploy automático).

---

## 4. Esquema de tablas (propuesta; aditiva, no toca `departamento`/`municipio`)

```sql
CREATE TABLE IF NOT EXISTS geo_source_release (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fuente        text NOT NULL,              -- 'geonames' | 'dane-divipola' | ...
  version_ref   text NOT NULL,              -- fecha/tag del snapshot
  licencia      text NOT NULL,              -- 'CC-BY-4.0' | 'CC-BY-SA-4.0' ...
  atribucion    text NOT NULL,
  sha256        text NOT NULL,
  cargado_en    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fuente, version_ref)
);

CREATE TABLE IF NOT EXISTS geo_unit (
  id             text PRIMARY KEY,          -- estable y legible: 'CO:dane:17001', 'US:gn:4736286', 'BR:ibge:3550308'
  pais           char(2) NOT NULL,          -- ISO 3166-1 alpha-2
  nivel          smallint NOT NULL CHECK (nivel BETWEEN 0 AND 3),  -- 0 país, 1 región, 2 municipio/condado
  parent_id      text REFERENCES geo_unit(id) ON DELETE RESTRICT,
  fuente         text NOT NULL,
  fuente_id      text NOT NULL,             -- geonameId o código oficial
  nombre         text NOT NULL,             -- nombre oficial/local
  search_key     text NOT NULL,             -- sin tildes, minúsculas
  lat            double precision, lng double precision,   -- centroide (mapa; NO se envía al select)
  etiqueta_nivel text,                      -- 'Departamento' | 'Estado' | 'Condado' | 'Distrito' (para la UI)
  legacy_cod_dane char(5) UNIQUE,           -- puente a Municipio.codDane (solo CO)
  valid_from     date, valid_to date, replaced_by text REFERENCES geo_unit(id),
  release_id     uuid NOT NULL REFERENCES geo_source_release(id),
  UNIQUE (fuente, fuente_id)
);
CREATE INDEX IF NOT EXISTS idx_geo_unit_parent ON geo_unit(parent_id);
CREATE INDEX IF NOT EXISTS idx_geo_unit_pais_nivel ON geo_unit(pais, nivel);
CREATE INDEX IF NOT EXISTS idx_geo_unit_search ON geo_unit USING gin (search_key gin_trgm_ops); -- requiere pg_trgm

CREATE TABLE IF NOT EXISTS geo_unit_nombre (
  unit_id text NOT NULL REFERENCES geo_unit(id) ON DELETE CASCADE,
  idioma  text NOT NULL,                    -- BCP-47 corto: es, en, pt, fr, hi...
  nombre  text NOT NULL,
  preferido boolean NOT NULL DEFAULT false,
  PRIMARY KEY (unit_id, idioma, nombre)
);
```
Reversible: `DROP TABLE` en orden inverso; ninguna tabla existente se altera en esta fase. Los tests existentes y `/api/municipios` no cambian.

Las etiquetas de nivel (Departamento/Estado/Condado/Distrito/…) **vienen de datos** (`etiqueta_nivel`), no de código: así la UI dice "Selecciona tu condado" o "tu distrito" sin ifs por país.

---

## 5. Cómo servirlo

- **Estático versionado (cliente):**
  `/geo/v{AAAAMMDD}/paises.json` (~252 filas, ~8 KB [E]) → `/geo/v…/{CC}/n1.json` → `/geo/v…/{CC}/{n1Id}.json` (shard solo cuando un país supera ~1 500 filas de nivel 2: EE. UU., Brasil, México, Indonesia, etc.). Cabecera `immutable` + URL con versión (mismo patrón que `CACHE_MUNICIPIOS` actual, que ya hace `max-age`/`s-maxage`/`immutable`). Nombres de país del cliente con `Intl.DisplayNames` (cero bytes).
- **SQL en Neon (servidor):** fuente de verdad y **validación**: la API rechaza ids que no existan o cuyo `parent_id` no coincida. El JSON del cliente es solo UX.
- **`/api/municipios` se mantiene tal cual** (contrato existente) y sigue sirviendo CO; el nuevo selector lo reemplaza visualmente, no el endpoint.
- **Offline (desastre):** los JSON estáticos son cacheables por service worker (coordinar con 05-web-app-offline.md). Un select que depende de una API viva falla justo cuando hay mala señal.

---

## 6. UX de los selects (sin que la gente escriba)

- **Patrón:** `<select>` nativo cuando hay ≤ ~50 opciones (países en móvil también funciona bien, el SO ofrece búsqueda por letra); **combobox accesible con filtro** (patrón WAI-ARIA combobox/listbox, **no consultado hoy**) cuando hay más (municipios). Filtro sobre `search_key`: "medellin" encuentra "Medellín". Escribir ahí es *filtrar*, no capturar texto libre: el valor guardado siempre es un `id`.
- **Prefill por ubicación:** botón "Usar mi ubicación" rellena país→región→municipio **resolviendo en nuestro servidor/localmente** (nearest-centroid contra `geo_unit`; aproximado en fronteras, **[E]**), nunca con un geocodificador de terceros que reciba coordenadas exactas.
- **Salida de emergencia (obligatoria):** opción "No encuentro mi lugar" → solo país + coordenadas/GPS + descripción corta. Un municipio nuevo, renombrado o inexistente en la fuente no puede bloquear una solicitud de ayuda.
- **Países con menos niveles:** el árbol dicta cuántos selects se muestran; sin ADM2 → 2 selects; sin ADM1 → solo país + salida de emergencia. Se decide por la matriz de cobertura (§3.6), no por listas a mano.
- **Idioma:** mostrar el nombre en el idioma de la UI si existe `preferido`, si no el local; buscar por **todos** los nombres. Tildes y "ñ" en NFC.
- Responsive/320 px: lista virtualizada innecesaria (máx. ~850 opciones por shard).

---

## 7. Compatibilidad con `codMpio` DANE y k-anonimato

**Estado real (leído):** `Municipio.codDane Char(5) @id`; `Caso.codMpio Char(5)` NOT NULL con FK a `Municipio`; `ZonaVulnerabilidad` y `ZonaBase` también por `codMpio`; `Organizacion.zonaCoberturaCodMpio String[]`; `OfertaAyuda.zonaCodMpio String[]`; `UMBRAL_K_ANONIMATO` en `src/core/zones/contract.ts`; `/api/municipios` solo `tipo = MUNICIPIO`. DEUDA.md ya anota: centroides nulos → subconteo silencioso; `zonaCobertura` vacío = todo el país.

**Self-consistency (3 enfoques):**

| | A. `geo_unit` aditivo + `geoUnitId` nullable en `Caso` | B. Reemplazar `Municipio` por `geo_unit` | C. Meter otros países en `Municipio` con códigos sintéticos de 5 chars |
|---|---|---|---|
| Riesgo | Bajo; convive con 1 149 + 146 + 242 tests | Alto: toca todos los contratos | Medio: dato basura, colisiones |
| Reversible | Sí | No | Difícil |
| Mantenible | Sí (doble clave temporal) | Sí a largo plazo | No |

**Recomendación: A.** `geo_unit.legacy_cod_dane` enlaza 1:1 con `Municipio.codDane` (backfill CO). Para casos fuera de Colombia hay que relajar `Caso.codMpio` a nullable con `CHECK (codMpio IS NOT NULL OR geo_unit_id IS NOT NULL)`. Eso **modifica una restricción existente** → **DECISIÓN PENDIENTE de Cristian (requiere 3 confirmaciones)**; no se propone borrar nada, solo ampliar. Alternativa si él prefiere no tocarla: Puente se mantiene Colombia-only en `Caso` y el selector mundial solo alimenta el **botón de pánico/SOS** (que vive en otra tabla nueva).

**k-anonimato mundial (problema nuevo):** K=5 por unidad no es comparable entre un condado de 10 M de habitantes y un distrito rural de cientos. Propuesta: **roll-up jerárquico** — si una unidad nivel-2 tiene < K casos, el mapa público la agrega a su padre nivel-1 (`parent_id`); el panel interno sigue viendo nivel 2. Requiere centroides para todos los niveles (hoy faltan en parte de CO: DEUDA.md). Implementación y K exacto: a validar con `senior-security-auditor`; **no inferir el valor de K por país**.

---

## 8. Cuántos países y niveles son realistas HOY

- **Verificado:** 252 filas en `countryInfo.txt` (incluye territorios); Colombia con 3 niveles oficiales (DANE); EE. UU. 2 niveles oficiales (Census); Brasil con 5 570 municipios (IBGE vía geoBoundaries CC BY 3.0 IGO); India con distritos en geoBoundaries (ODbL — solo para polígonos).
- **NO VERIFICADO:** cuántos países tienen ADM2 completo en GeoNames, y la calidad de nombres locales. No hay afirmación honesta sin correr el ETL.
- **Despliegue por olas:**
  1. Ola 1 (ya viable): CO (DANE, 3 niveles) + selector de país mundial (252) + "No encuentro mi lugar".
  2. Ola 2: ADM1 mundial desde GeoNames (≈ 4-5 mil filas) y ADM2 para LatAm/Caribe, EE. UU., Brasil, México, India, Filipinas, Indonesia (zonas de desastre) pasando el gate.
  3. Ola 3: resto, solo donde el gate de §3 dé cobertura ≥ umbral (umbral a fijar con datos reales).

---

## 9. Riesgos y vacíos

- GeoNames es colaborativo: errores/ausencias por país; sin SLA. Mitigación: oficiales mandan; salida de emergencia siempre.
- Disputas territoriales/nombres sensibles: mostrar nombre de GeoNames sin tomar partido es una decisión de producto → revisar con asesor; **no resuelto aquí**.
- CC BY-SA (DANE) vs CC BY (GeoNames) combinados: compatibilidad de licencia en el artefacto final **NO VERIFICADO** (pregunta para abogado).
- Ubicación exacta del SOS: sensible (Ley 1581 y equivalentes). Esta investigación solo cubre geografía administrativa; la retención y el consentimiento de coordenadas van en 06-legal-privacidad.md.
- Pendiente de verificar con fuentes primarias: cifra oficial DANE de municipios (1 103 vs 1 122); licencia del paquete npm; términos EuroGeographics; texto actual de CLDR/ISO.

## 10. Siguiente paso concreto (si Cristian aprueba)

1. ETL spike (1 día): bajar `countryInfo`, `admin1CodesASCII`, `admin2Codes`, `hierarchy` y generar la **matriz de cobertura** + JSON de `paises.json`, `CO`, `US`, `BR`, `IN` para medir tamaños reales y reemplazar los [E] de esta nota.
2. ADR "Geografía mundial" con la opción A y la decisión pendiente de `Caso.codMpio`.
3. Componente `<SelectorLugar>` (select/combobox) con tests de tildes, teclado y 320 px, y contrato de `/api/municipios` intacto.

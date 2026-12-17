# Carga de la geografía (qué existe, cómo se carga, cómo se verificó)

Verificado el 2026-12-16 en una base local aislada (`puente_geo_check`, ya eliminada). Este documento
dice **solo lo medido**; lo que falta está marcado como tal.

## 1. Qué existe de verdad (leer primero)

Hay **tres piezas distintas** y no hacen lo mismo:

| Pieza | Qué hace | Alcance real |
|---|---|---|
| `npm run seed:geo` (`scripts/seed-geografia.ts`) | Llena `departamento` y `municipio` desde DANE DIVIPOLA | **Solo Colombia**: 33 departamentos, 1.122 municipios |
| `npx tsx scripts/seed-geo-mundial.ts` | Llena `geo_unidad` (migración M1) desde esas tablas | **Solo Colombia** (1 país + 33 + 1.122 = 1.156 filas) |
| `npm run geo:matriz` (`scripts/geo/`) | Baja GeoNames + DANE y **mide** la cobertura (matriz, tamaños, gate de calidad) | Mide 252 países/territorios (189 con 3 niveles, 39 con 2, 24 solo país). **No escribe en la base ni publica nada** |

Y la app **no lee los selects desde la base**: lee JSON estáticos de `public/geo/` por `/api/geo`
(`src/core/geo/lectura`). Hoy `public/geo/manifiesto.json` publica **solo CO**
(`scripts/geo/publicar-colombia.ts`).

Consecuencias, dichas sin adornos:

1. **No existe ningún script que cargue en la base ni publique en `public/geo/` otro país que no sea Colombia.**
   El ETL mundial termina en un informe. Cargar el mundo exige código nuevo, y el README del ETL exige
   además revisión humana país por país antes de publicar (el nivel sugerido es provisional: en Filipinas
   GeoNames trae 87 provincias, no sus ~1.600 municipios).
2. En `/solicitar` el asistente solo pide departamento y municipio **si el país es Colombia**
   (`PAIS_ATENDIDO`, `PasoLugar.tsx`); para otro país muestra la pantalla "fuera de Colombia" con 112/911.
   Es decisión de producto vigente, no un fallo: no hay selects vacíos que arreglar ahí.

## 2. Comando exacto (Colombia, base local o Neon)

Variables (solo en la línea de comando o en el entorno de la sesión, nunca en un archivo versionado):

- `DATABASE_URL`: la base destino. `DIRECT_URL`: la conexión **directa** (sin `-pooler`) a la misma base.
  `prisma migrate deploy` y los seeds deben usar la directa.

```bash
export DATABASE_URL="postgresql://USUARIO:CLAVE@HOST:PUERTO/BASE"
export DIRECT_URL="$DATABASE_URL"            # en Neon: la URL SIN -pooler
npx prisma migrate deploy                    # esquema (incluye M1, aditiva)
npm run seed:geo                             # departamento + municipio (DANE, necesita red)
npx tsx scripts/seed-geo-mundial.ts          # geo_unidad + invariante; --sin-casos para no enlazar casos
```

Ambos seeds son idempotentes (upsert) y no borran. `seed-geo-mundial` termina con código 1 si se rompe el
invariante Municipio ↔ GeoUnidad; la salida esperada acaba en `Invariante Municipio <-> GeoUnidad: OK.`

Para republicar el JSON que sirve la app (no toca la base):

```bash
npx tsx scripts/geo/publicar-colombia.ts     # reescribe public/geo/ y lo commitea una persona
npm run geo:matriz                           # (opcional) re-mide cobertura mundial -> scripts/geo/salida/
```

### Medido en la corrida local (Postgres 16 en Docker, red doméstica)

| Paso | Tiempo | Resultado |
|---|---|---|
| `prisma migrate deploy` | ~2,5 s | todas las migraciones aplicadas |
| `npm run seed:geo` | ~3,4 s | 33 departamentos, 1.122 municipios |
| `seed-geo-mundial.ts` | ~2,7 s | 1 + 33 + 1.122 filas en `geo_unidad`, 0 retiradas, invariante OK |
| `geo:matriz --reusar-cache` | ~3 s | gate de calidad OK (con descarga: ~2,5 MB) |

Tamaño: `geo_unidad` ocupa 536 kB con Colombia. Descarga del ETL: ~2,5 MB (countryInfo 32 KB, admin1 152 KB,
admin2 2,4 MB, DIVIPOLA 173 KB). Los zips por país de GeoNames (hasta 403 MB) **no** se bajan.

## 3. Licencias y atribución

La fuente de verdad es `scripts/geo/fuentes.ts` (se re-verifica la licencia en cada corrida del ETL).

- **Colombia: DANE DIVIPOLA** vía datos.gov.co (conjunto `gdxc-w37w`), **CC BY-SA 4.0**. Atribución:
  "Departamento Administrativo Nacional de Estadística (DANE)". *Share-alike*: una base derivada que se
  redistribuya debe quedar bajo la misma licencia.
- **Resto del mundo: GeoNames**, **CC BY 4.0**. Atribución: "Datos: GeoNames (https://www.geonames.org)".
- El manifiesto de `public/geo/` ya lleva fuente, licencia y atribución por país; cualquier país nuevo debe
  entrar con la suya y mostrarse en la interfaz.

## 4. Cargarla en una base Neon (NO ejecutado aquí)

No se tocó Neon ni Vercel. Receta para quien la ejecute, desde una máquina local, nunca desde el build de Vercel:

1. Tomar la URL **directa** (sin `-pooler`) de la rama/base de Neon destino y exportarla como `DATABASE_URL` y
   `DIRECT_URL` solo en esa terminal.
2. Confirmar a qué base apunta (`select current_database(), inet_server_addr();`) **antes** de escribir.
3. `npx prisma migrate deploy` → `npm run seed:geo` → `npx tsx scripts/seed-geo-mundial.ts` (sección 2).
4. Comprobar: `select "paisIso2", nivel, count(*) from geo_unidad group by 1,2 order by 1,2;` → CO: 1 / 33 / 1.122.
5. Cerrar la terminal (las variables no deben quedar en ningún archivo).

Como la app sirve los selects desde `public/geo/`, cargar la base **no cambia lo que ven las personas**; lo que
cambia es el commit de `public/geo/` (hoy solo CO).

## 5. Qué se verificó con el navegador y la API (producción local en :3919, modo demo, base aislada)

Para probar más de un país se generó un snapshot **temporal** con `construirSnapshotGeo` a partir de los
archivos reales de GeoNames en la caché del ETL, en una copia del repo; **`public/geo/` del repo no se tocó**.

- `GET /api/geo/CO`: 33 departamentos, un archivo (27 KB); `MEDELLÍN` está en Antioquia (125 municipios).
- Países de GeoNames cargados en el snapshot de prueba: **BR** (27 ADM1, 5.570 ADM2, particionado),
  **MX** (32 / 2.471, particionado), **US** (51 / 3.143, particionado), **JP** (47 / 1.190, un archivo).
  Cada uno respondió país → región (`/api/geo/XX`) → municipios del primer ADM1 (`/api/geo/XX/<adm1>`) desde el
  navegador (p. ej. BR/01 → 22 filas, MX/01 → 11, US/AK → 30, JP/01 → 45). `ZZ` y `AR` (no publicados) → 404.
- UI móvil (Edge, 412×915, `isMobile`): en `/solicitar`, Colombia → ANTIOQUIA → buscar "Medel" ofrece
  "MEDELLÍN — ANTIOQUIA" y "No encuentro mi lugar". Al elegir México aparece la pantalla "fuera de Colombia" (sin
  selects de departamento) y los enlaces `tel:` globales pasan a 112 y 911, sin 123.

## 6. Hallazgos y huecos (no se inventó nada)

- **Hueco de cobertura:** ningún país distinto de Colombia está publicado ni tiene cargador. Falta un publicador
  de GeoNames (con `--paises` explícito) y la revisión humana del nivel por país. No se escribió aquí porque
  publicar un país es decisión de producto (ver README de `scripts/geo`).
- **Calidad de ADM2 de GeoNames:** no siempre son municipios. En Japón, por ejemplo, mezcla ciudades (`-shi`) con
  distritos (`-gun`). Un país no debería publicarse con 3 selects sin revisar su lista.
- **Presupuesto de bytes:** Japón (1.190 filas, bajo el umbral de partición de 1.500) pesa ~33,5 KB crudos, por encima
  de los ~30 KB (`PRESUPUESTO_BYTES_ARCHIVO`), que hoy solo se comprueba con Colombia en `construir.test.ts`.
  Conviene bajar el umbral de partición o comprobar el presupuesto por país antes de publicar.
- **Centroides y nombres es/en fuera de Colombia:** no medidos (exigen los zips por país y `alternateNamesV2`, 196 MB).
- **Guardia de producción:** con `NODE_ENV=production` el entorno rechaza una `DATABASE_URL` en `localhost`/`127.0.0.1`
  (`src/lib/env.ts`). Para una prueba local de producción se usó el host `host.docker.internal` con `?pgbouncer=true`.
  Es correcto como guardia; se anota para no perder tiempo.
- **Arreglado:** `seed-geo-mundial.ts` imprimía `Fuente: Fuente: …` (la atribución ya empieza por "Fuente:").

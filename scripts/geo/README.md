# scripts/geo — ETL geográfico (T3.1)

Mide **qué cobertura geográfica existe de verdad** antes de prometerla. No toca la base de datos ni
el código de la app: baja un snapshot, genera la matriz de cobertura, mide los tamaños reales del
JSON que se serviría y aplica el gate de calidad de 7 dimensiones.

## Uso

```bash
npx tsx scripts/geo/generar-matriz-cobertura.ts [--cache <dir>] [--reusar-cache] [--salida <dir>] [--previa <matriz.json>]
npx vitest run --config scripts/geo/vitest.config.ts      # tests
```

Descarga ~2,5 MB (3 archivos de GeoNames + el JSON de DANE). Los zips por país de GeoNames
(hasta 403 MB) **no** se bajan. Salida: `salida/matriz-cobertura.json` (datos) y
`salida/matriz-cobertura.md` (informe). Ambos son generados: no se editan a mano.

## Decisiones que importan

- **Colombia sale de DANE DIVIPOLA** (CC BY-SA 4.0), no de GeoNames. El conteo de GeoNames queda
  como `contrasteGeonames` en su fila. Solo se añade, nunca se reemplaza `scripts/seed-geografia.ts`.
- **Licencia y atribución por fila**; la fuente de verdad es `fuentes.ts`. En cada corrida se
  re-verifica en la página de la fuente que la licencia siga siendo la asumida; si no se puede
  verificar, el gate falla (`lineage`).
- **"Snapshot fijado"**: GeoNames no publica versiones inmutables. Lo que se fija es el SHA-256,
  la URL y el `Last-Modified` de cada archivo (`snapshot` en el JSON). Reproducir exacto requiere
  conservar los archivos de la caché.
- **El nivel sugerido es PROVISIONAL** (`UMBRAL_PROVISIONAL_PADRE_VALIDO`). Que un país tenga filas
  ADM2 no significa que sean *municipios*: en Filipinas GeoNames trae 87 unidades ADM2 (provincias),
  no sus ~1.600 municipios. Cualquier país que se publique con 3 selects necesita revisión humana.
- **Gate**: `no_medido` es un estado honesto. Hoy no se miden centroides fuera de Colombia (exigen los
  zips por país) ni nombres es/en (exigen `alternateNamesV2`, 196 MB).
- DANE se actualiza cuando hay municipios nuevos, no a diario: su edad se informa, no se exige.

## Si DANE cambia sus campos

`parsear-dane.ts` duplica el contrato de `scripts/seed-geografia.ts` (ese archivo instancia
PrismaClient al importarse). Cambia ambos o extrae un módulo común cuando T3.2 toque el seed.

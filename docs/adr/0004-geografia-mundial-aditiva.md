# ADR-0004 — Geografía mundial aditiva (`geo_unidad`) conviviendo con DANE

Estado: **Propuesto** · Fecha: 2026-12-15 · Origen: informe 11 §1 y §10; informe 03 (fuentes)

## Contexto
El modelo está soldado a DIVIPOLA: `Municipio` y `Caso.codMpio Char(5)` (NOT NULL, FK Restrict). Se
necesitan selectores país → ADM1 → ADM2 mundiales para la demo y el SOS. Las fuentes disponibles
(GeoNames, geoBoundaries, etc.) tienen licencias distintas (ODbL, GPL, no comercial) y calidad
desigual; DANE es la fuente oficial para Colombia. Restricción dura: no reducir lo existente
(REGLA #6.0), y K=5 de ADR-0002 debe seguir valiendo.

## Opciones
- **A. Tablas nuevas y `Caso.geoUnidadId` nullable**, conviviendo con `Municipio`.
- **B. Sustituir `Municipio` por un modelo mundial.** Rompe `/api/municipios`, `ZonaBase`, el índice de
  zona y casi todos los tests de integración; irreversible en la práctica.
- **C. Servicio externo de geocodificación.** Dependencia crítica sin SLA, envía ubicaciones a terceros.

## Decisión
**A.**
- `geo_unidad` jerárquica con id estable, procedencia y licencia por release (`geo_fuente_release`),
  nombres por idioma, `validoHasta` en vez de borrar, y `legacyCodDane` 1:1 para Colombia (**DANE manda**;
  GeoNames solo aporta países sin cobertura oficial).
- Se conservan `Municipio`, `ZonaBase`, `/api/municipios` y los `Float lat/lng`.
- Las fuentes con licencia incompatible quedan **fuera del artefacto servido**.
- Roll-up al padre para aplicar el K=5 de ADR-0002 en unidades pequeñas.
- Invariante probado: todo municipio DANE existe en `geo_unidad` y la relación es 1:1.

**Pendiente, requiere 3 confirmaciones de Cristian:** relajar `Caso.codMpio` (informe 11 §1.4). Se
recomienda **no** relajarla en el piloto: `Caso` sigue siendo solo-Colombia y el selector mundial
alimenta `AlertaSOS` y la demo.

## Consecuencias
- (+) Cero ruptura de contratos; licencias trazables; reversible (migración aditiva con `down`).
- (−) La cobertura real es desconocida hasta correr el ETL; GeoNames es colaborativo y sin SLA.
- (−) K=5 no es comparable entre unidades de distinto tamaño.
- (−) Dos fuentes de verdad potenciales para Colombia: se mitiga con la regla "DANE manda" y el test 1:1.

## Disparador de revisión
La matriz de cobertura queda bajo el umbral en un país objetivo; o el dueño decide relajar `codMpio`
(nueva decisión, nuevo ADR).

# ADR-0001 — Decisiones núcleo de Puente

Estado: Aceptado · Fecha: 2026-09-03

## Contexto
Plataforma de coordinación de ayuda ante desastres en Colombia. Datos sensibles (PII de
víctimas), posible despliegue en emergencia real, zonas de baja conectividad. Ver PLAN.md.

## Decisiones

### D1 — PII segregada del caso público (irreversible-difícil)
`Caso` es público-safe; el contacto vive en `CasoContacto` (1:1) y el texto libre crudo también.
Ninguna ruta pública puede serializar PII. **Consecuencia:** toda lectura de contacto pasa por
`core/privacy` (reveal-gating server-side + auditoría). Nunca se lee `caso_contacto` directo.

### D2 — IDs no enumerables (uuid) para agregados con PII
`Caso`/`ItemDeAyuda`/`Reclamo` usan uuid, no autoincremental → nadie recorre `/caso/1, /caso/2`.
La geografía (Departamento/Municipio) sí usa el código DIVIPOLA como PK natural (estable, público).

### D3 — Reclamo online-only + 1 activo por item (irreversible-difícil)
El intake es offline-first; el **reclamo/asignación es online-only** contra el servidor
autoritativo, con índice único parcial `WHERE estado='ACTIVO'` → imposible el doble despacho.
**Consecuencia:** dos coordinadores offline no pueden reclamar el mismo item; el conflicto se
resuelve en el servidor, no en el cliente.

### D4 — Dos vías de intake con base de licitud distinta (Ley 1581)
`AUTO_REPORTE` → base CONSENTIMIENTO (con ciclo de vida: otorgar/revocar/expirar).
`TERCERO` → base INTERES_VITAL (sin consentimiento previo, riesgo de vida, minimización estricta).
Rescate/médico se aceptan sin OTP (marca de menor confianza → cola de verificación).

### D5 — Índice de zona fase-consciente, sin PII
Pesos por fase (AGUDA: impacto del evento domina; RECUPERACION: sube IPM). Solo señales
agregadas de fuentes públicas oficiales. Supresión small-cell. Pesos auditables y testeados.

### D6 — Geografía: centroides en F0, PostGIS/polígonos en F3
Arrancamos con lat/lng (API DANE) → F0 corre en Postgres plano. PostGIS + polígonos
(geoBoundaries/MGN) se añaden por migración SQL en F3 (mapa). Evita acoplar F0 a PostGIS.

### D7 — Prisma 6 (ORM estable), NO Prisma 8-rc
`prisma@latest` resolvía a `8.0.0-rc.12` (plataforma nueva que arrastra alchemy/cloudflare/AWS).
Fijado a `prisma@6` por estabilidad y mantenibilidad. Disparador de revisión: cuando Prisma 7/8
sea estable y su footprint de deps sea razonable.

## Invariantes frágiles → tests (REGLA #9)
1. `Caso` público nunca expone PII (serializador sin telefono/nombre/direccion/textoOriginal).
2. 1 solo `Reclamo` ACTIVO por item (índice único parcial + test de doble reclamo).
3. Revelación de contacto solo con reclamo activo + nivel adecuado; cada una auditada.
4. Triage fallback: API caída → reglas producen el mismo esquema, `fuente=REGLAS`, nunca pierde la solicitud.
5. Prioridad determinista (START × categoría × flags × personas) — función pura.
6. Índice de zona fase-consciente: en AGUDA el impacto del evento domina (test ya escrito).
7. Reporte de TERCERO → base INTERES_VITAL, sin OTP, a cola de verificación.
8. Geo pública siempre coarse (snapping), nunca pin exacto.
9. TTL de PII: al vencer `caducaPiiAt`, la purga anonimiza (barrido programado).
10. Paridad enums dominio ↔ Prisma (test de assignability).

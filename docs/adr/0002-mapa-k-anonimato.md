# ADR-0002 — Mapa público: k-anonimato y modelo de amenaza

Estado: Aceptado · Fecha: 2026-09-03

## Contexto
El mapa público (`/mapa`, `/api/mapa`) muestra necesidades agregadas por municipio. Sin un piso,
una zona con `total=1` publicaría que existe **una** persona con una necesidad crítica y su
ubicación aproximada — re-identificación de un individuo vulnerable, justo lo que el sistema jura
evitar (Ley 1581; base INTERES_VITAL para reportes de terceros en riesgo de vida).

## Decisión
- **Piso de k-anonimato `K_ANONIMATO = 5`**: el agregado público SOLO incluye municipios con
  `count(*) >= 5` (impuesto con `HAVING` en la DB, no en la app). Las celdas por debajo se **suprimen**.
- El **panel autenticado** (coordinadores) sí ve casos individuales — el gate es la autenticación,
  no la agregación. El público nunca.
- Geo pública = **centroide del municipio**, jamás el pin exacto (que vive en `CasoContacto`, PII).
- Un **test de invariante** falla si `agregadoMapa` devuelve alguna celda con `total < K` (REGLA #9).

## Consecuencias
- Municipios pequeños con pocas solicitudes **no aparecen** en el mapa público hasta acumular ≥5.
  Es una pérdida de utilidad ACEPTADA a cambio de no re-identificar. Los coordinadores igual los ven.
- No bajar `K` "para que se vea mejor": es una política de privacidad, no un tweak estético.

## Residual conocido — diferenciación temporal
k-anonimato protege una FOTO, no la serie temporal: vigilar el conteo de una zona en el tiempo
(4→5 al cruzar el umbral) puede revelar que apareció una persona nueva. El rate-limit en `/api/mapa`
lo mitiga (encarece el scraping) pero no lo elimina. Defensa completa = privacidad diferencial / no
publicar deltas finos — sobre-ingeniería para v1. Se acepta el residual y se documenta aquí.

## Disparador de revisión
Si se necesita señal de zonas pequeñas en público, bucketizar (`"<5"`, `"5–20"`) en vez de bajar K.

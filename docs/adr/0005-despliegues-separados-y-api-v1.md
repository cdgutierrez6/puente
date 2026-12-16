# ADR-0005 — Despliegues demo y real separados, con marca de despliegue y API v1 aditiva

Estado: **Propuesto** · Fecha: 2026-12-15 · Origen: informe 11 §4, §6.4, §8 y §10

## Contexto
`PUENTE_MODO` es solo una variable: una `DATABASE_URL` equivocada no se detecta y la demo podría
escribir en una base real (o al revés). La demo es la vitrina para patrocinadores y empresas; el modo
real maneja datos de terceros. Además, el Plan Hobby de Vercel es de uso no comercial y sin acuerdo de
tratamiento de datos (`DEUDA.md`). Se necesita también un contrato público estable para una app y
terceros, sin tocar las rutas actuales.

## Opciones
- **A. Un solo despliegue con `PUENTE_MODO`.** Barato, pero el cruce por configuración es posible.
- **B. Dos proyectos Vercel y dos proyectos Neon, con marca verificada al arrancar.**
- **C. Solo demo local / sin demo pública.** Elimina el riesgo, pero pierde la vitrina.
- API: **(i)** versionar renombrando rutas (rompe), **(ii)** `/api/v1` como alias aditivo de las rutas actuales.

## Decisión
**B + (ii).**
- Secretos distintos por entorno; tabla `despliegue_marca` verificada al arrancar: si no coincide con
  `PUENTE_MODO`, **no hay escrituras**. `db:reset:demo` queda condicionado a la marca.
- `/api/v1` en OpenAPI 3.1 como alias de las rutas actuales (que **no se tocan**), cambios aditivos
  dentro de `v1`, errores `problem+json` (RFC 9457), `Idempotency-Key` obligatoria en escrituras.
  La compatibilidad de `zod-to-openapi` con zod 3.25 **no está verificada**; alternativa: OpenAPI a mano
  con test que lo compare con los esquemas.
- Plan de Vercel: Pro para el despliegue real; el de la demo se decide tras verificar los Términos.

## Consecuencias
- (+) El cruce demo/real por error de configuración deja de ser posible en silencio.
- (+) La demo se puede romper y reiniciar sin riesgo para datos reales.
- (+) Contrato público versionado sin romper a nadie.
- (−) Doble costo y doble configuración; la regla de dos merges para migraciones aplica a ambos.
- (−) Más superficie documentada que mantener (OpenAPI al día, test de contrato en CI).

## Disparador de revisión
Cambian los límites o términos del plan de Vercel; aparece un tercer entorno (sandbox para
empresas); o se necesita una `v2` que no pueda ser aditiva.

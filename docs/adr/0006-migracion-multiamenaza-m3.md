# ADR-0006 — Migración multiamenaza M3a/M3b y excepción de `ALTER TYPE ... ADD VALUE` (irreversible)

Estado: **Propuesto** (lo aprueba Cristian; ver D-13-2) · Fecha: 2026-12-15 · Origen: `docs/investigacion-2026-12/13-propuesta-multiamenaza-y-atrapado.md` §2 y 08 §6.7 (R1); juez en 14.
Especificación completa (proposal, design, tasks): `docs/migraciones/M3-multiamenaza.md`.

## Contexto
Puente debe cubrir cualquier desastre natural y a la persona atrapada. Hoy `TipoIncidente` tiene 5 valores
(`SISMO`, `INUNDACION`, `DESLIZAMIENTO`, `INCENDIO`, `OTRO`). Se necesitan 10 más. En PostgreSQL
`ALTER TYPE ... ADD VALUE` **no se puede deshacer**: no existe `DROP VALUE`. Quitar un valor exige recrear
el tipo y reescribir toda columna que lo use, y `Incidente` es una tabla central (y `amenazasAsociadas`
será un arreglo de ese enum). Esto choca con la regla "migraciones idempotentes y reversibles"
(`arquitecto-senior`). Ninguna migración existente del repo usa `ADD VALUE`: no hay precedente.

(Nota de verificación: lo que sigue sobre el comportamiento de PostgreSQL y de Prisma es conocimiento
general, **NO VERIFICADO aquí contra la documentación ni ejecutado**; se verifica en Docker/CI antes de Neon.)

## Opciones
- **A. `ADD VALUE` en migración propia (M3a), solo añadir.** Simple, de bajo bloqueo, no reescribe la tabla.
  Irreversible en la práctica: el `down` deja los valores sin uso.
- **B. Mantener `OTRO` y mover el tipo a una columna `subtipo` de texto/tabla de catálogo.** Totalmente
  reversible, sin tocar el enum. Pierde el tipado fuerte, el espejo `TIPOS_INCIDENTE` con test de paridad y
  que el compilador marque los `switch` incompletos (R3 es deseable). Mezcla dos fuentes de verdad (`OTRO` + subtipo).
- **C. Recrear el enum (renombrar, crear nuevo, `ALTER COLUMN ... USING` cast).** Permite quitar valores, pero
  bloquea la tabla con `ACCESS EXCLUSIVE`, reescribe `incidente`, y cada arreglo `TipoIncidente[]` complica el cast.
  Riesgo alto para ganar una reversibilidad que no necesitamos.

## Decisión
**Opción A**, como excepción documentada a "reversible":
1. M3a es una migración **solo de enums** (10 `ADD VALUE IF NOT EXISTS`). Nada más. Razón: un valor nuevo no
   puede usarse en la misma transacción que lo crea (R2), y así M3b nunca la mezcla.
2. **Orden fijo: M3a antes que M3b.** M3b referencia `TipoIncidente` (`amenazasAsociadas`, `ZonaAmenaza.tipo`).
3. **Se añade, nunca se renombra ni se quita** un valor (08 D-A2). `INCENDIO` y `OTRO` se conservan
   (REGLA #6.0: solo añadir). Los nombres definitivos se fijan antes de aplicar: un error de ortografía en un
   valor ya aplicado se queda para siempre.
4. El `down.sql` de M3a **no quita valores**: es un archivo con comentario y sin sentencias destructivas,
   que documenta que los valores quedan sin uso. La reversibilidad real de M3a es **de uso**: la app deja de
   escribirlos (bandera apagada / código anterior) y los valores huérfanos son inofensivos.
5. Expandir/contraer: ver el plan en el documento de especificación. "Contraer" para M3a significa
   "dejar de usar", no "quitar".
6. **Puerta de aplicación:** M3a y M3b DEBEN probarse en Docker (BD limpia y BD con datos semilla) y en CI
   **antes** de aplicarse a Neon (demo o real). Hoy Docker no está disponible en la máquina de desarrollo:
   hasta entonces la migración está **especificada y NO verificada**. No se aplica a ninguna BD remota sin
   esa evidencia ni sin respaldo previo.
7. Regla de dos merges (`docs/DEPLOY.md`, `docs/OPERACION.md`): migración aditiva primero; el código que
   usa los valores nuevos, en un merge posterior.

## Consecuencias
- (+) Cambio mínimo y de bajo bloqueo; conserva el tipado fuerte y la paridad dominio-Prisma (T10.2).
- (+) El compilador guía el trabajo pendiente (R3), en vez de un subtipo de texto sin control.
- (+) Compatible con "solo añadir".
- (−) **Irreversible:** si un valor se arrepiente, queda en el tipo para siempre. Mitigación: revisión de
  nombres por Cristian antes de aplicar; ningún valor se activa en la UI hasta que su ficha/guía exista.
- (−) Primera migración del repo con `ADD VALUE`: no hay precedente interno ni runbook probado.
- (−) Un cliente PWA/servidor viejo debe tolerar valores desconocidos (el cliente los trata como "Otro").
- (−) Riesgo de seguridad menor a vigilar: los valores nuevos aparecen en `Record<TipoIncidente, ...>`;
  una entrada faltante en un mapa de severidad/consejos podría degradar silenciosamente. Mitigación: tests
  de exhaustividad (T10.3, T10.5) que rompen el build.

## Disparador de revisión
Prisma o PostgreSQL permiten quitar valores de enum; un valor aplicado resulta mal nombrado y el costo de
dejarlo supera el de recrear el tipo; o se decide pasar a catálogo en tabla (opción B) por tener muchos más
tipos de amenaza.

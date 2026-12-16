# M3 — Multiamenaza y persona atrapada: especificación de migraciones M3a / M3b (y M3c opcional)

Tarea T10.6 · Estado: **ESPECIFICACIÓN. Nada de esto está aplicado ni verificado contra una BD.**
OpenSpec no está inicializado en el repo (no hay carpeta `openspec/`); este documento reúne
`proposal`, `design` y `tasks` del flujo `/sdd` y se migra a OpenSpec cuando se inicialice.
Decisión de fondo y excepción de `ADD VALUE`: `docs/adr/0006-migracion-multiamenaza-m3.md`.
Fuente: `docs/investigacion-2026-12/13-propuesta-multiamenaza-y-atrapado.md` §2 y 14 (juez).

> No se toca `prisma/schema.prisma` ni `prisma/migrations/` en esta ronda. Docker no está disponible:
> todo lo marcado **NO VERIFICADO** se comprueba en Docker/CI antes de cualquier BD remota.

---

## 1. Proposal

### 1.1 Por qué
Puente solo modela 5 tipos de incidente y trata a la persona atrapada como una bandera booleana
(`flagAtrapados`). La decisión de Cristian es cubrir cualquier desastre natural y la situación de
atrapamiento. Eso exige (a) más valores de `TipoIncidente`, (b) una modalidad de atrapamiento y banderas de
riesgo por ítem, (c) capa de amenaza por municipio y tipo (hoy el índice de zona usa amenaza sísmica para
cualquier incidente: bug latente, T10.1), y (d) un lugar cifrado para el detalle de rescate.

### 1.2 Qué cambia (solo aditivo, REGLA #6.0)
- **M3a:** 10 valores nuevos en `TipoIncidente`: `TSUNAMI`, `AVENIDA_TORRENCIAL`, `ERUPCION_VOLCANICA`,
  `CICLON_TROPICAL`, `INCENDIO_FORESTAL`, `TORMENTA_SEVERA`, `SEQUIA`, `OLA_DE_CALOR`, `OLA_DE_FRIO`,
  `AVALANCHA_NIEVE`. `INCENDIO` y `OTRO` se conservan.
- **M3b:** enum `ModalidadAtrapamiento`; columnas nuevas en `item_de_ayuda` y `incidente`; tabla `zona_amenaza`;
  `detalleRescate` cifrado.
- **M3c (opcional, decisión D-13-7):** `ADD VALUE 'ALERTA'` a `FaseIncidente` + 4 columnas `estadoOficial*`.
  Solo si se aprueba; se rige por el mismo ADR.

### 1.3 Qué NO cambia
Ninguna columna, tabla, valor de enum, ruta ni contrato existente se borra, renombra o estrecha.
`ZonaBase.amenaza` y `aaRaw` no se tocan. Las 26 fichas, el catálogo de amenazas y los consejos viven en
TypeScript versionado, no en BD. No se añaden dependencias npm. Las categorías de necesidad nuevas y
`AjusteSistema` quedan fuera.

### 1.4 Orden y cola (propuesta; la aprueba Cristian)
`M2 (T7.4)` → **`M3a`** → **`M3b`** → (M3c si se aprueba) → `M4` SOS (T8.2, reutiliza `ModalidadAtrapamiento`,
no define otra) → `M5` `alerta_externa` (opcional). **Nunca dos migraciones a la vez** (R14: colisión de
numeración con M2). Aprobar la cola antes de abrir T10.7. Cada migración es T2: `/sdd` + `llm-judge`.

### 1.5 Riesgo y decisiones pendientes
Riesgo A (tabla central, irreversible en M3a). Decisiones de Cristian: D-13-2 (ampliar el enum), D-13-7 (M3c),
aceptar la excepción de `ADD VALUE` (ADR-0006). Ver también la sección 6.

---

## 2. Design

### 2.1 M3a — solo enums (migración propia, sin nada más)

| Elemento | Detalle |
|---|---|
| Sentencias | 10 × `ALTER TYPE "TipoIncidente" ADD VALUE IF NOT EXISTS '<VALOR>';` |
| Por qué sola | Un valor de enum recién añadido no se puede usar en la misma transacción que lo crea (R2, **NO VERIFICADO** aquí); mezclarla con M3b rompería si M3b referencia un valor nuevo. |
| Bloqueo | `ADD VALUE` no reescribe la tabla (conocimiento general, **NO VERIFICADO**: confirmar en Docker). |
| `down.sql` | **Sin sentencias destructivas.** Solo comentario que explica que Postgres no quita valores; los valores quedan sin uso. Es la excepción del ADR-0006. |
| Compatibilidad hacia atrás | Código y datos actuales siguen válidos: no cambia ninguna fila ni columna. |
| Efecto en TypeScript | Prisma regenera `TipoIncidente`; los `Record<TipoIncidente, …>` y `switch` exhaustivos dejan de compilar. Es deseable (R3); T10.7 absorbe el arreglo. |
| Prerrequisitos | T10.2 (espejo `TIPOS_INCIDENTE` y test de paridad **antes** de M3a, R4) y esta especificación. |

Cuidado con los nombres: un valor aplicado no se renombra jamás (08 D-A2). Revisión final de los 10 nombres
por Cristian antes de generar el SQL.

### 2.2 M3b — columnas, tabla y tipo nuevos (reversible)

| # | Cambio | Detalle |
|---|---|---|
| 1 | `CREATE TYPE "ModalidadAtrapamiento"` | 8 valores (lista cerrada en 12b/13 C2; se fija en T10.8 con su espejo `MODALIDADES_ATRAPAMIENTO` y test de paridad). |
| 2 | `item_de_ayuda.modalidadAtrapamiento` | `ModalidadAtrapamiento?` nullable. |
| 3 | `item_de_ayuda.flagAislados`, `flagPeligroInminente`, `flagDependeEquipoElectrico` | `Boolean NOT NULL DEFAULT false` (default constante). |
| 4 | `item_de_ayuda.ficha` | `String?`: código del catálogo, validado por zod, **no** enum. Ver 6.1 (una ficha vs varias). |
| 5 | `item_de_ayuda.desdeCuando` | `String?` cerrado por zod (`HOY`/`SEMANA`/`MAS_2_SEMANAS`). |
| 6 | `incidente.amenazasAsociadas` | `TipoIncidente[] @default([])`. Requiere M3a aplicada. |
| 7 | Tabla `zona_amenaza` | `codMpio`, `tipo TipoIncidente`, `valor Float` (CHECK 0..1), `fuente`, `versionFuente`, `actualizadoEn`; `@@id([codMpio, tipo])`, `@@index([tipo])` (R8). Sin dato de fuente, no hay fila: la capa se excluye (T10.1). |
| 8 | `detalleRescate` | Referencia de edificio/piso/lado, peligros, señal de vida. **Cifrado con el mecanismo que ya cifra el contacto.** El tipo de columna (probablemente `Bytes`/`String` del texto cifrado) se decide **tras leer `cifrado.ts`** (no verificado aquí). Nunca texto claro. |

Reglas de datos y seguridad (R12, R13, `senior-security-auditor`):
- **Minimización:** `detalleRescate` es dato de salud/ubicación: cifrado en reposo, lectura auditada (cada
  lectura deja registro), retención ≤7 días **sujeta al abogado** (plan D12; sin cifra validada).
- **Sin exposición pública:** ninguna columna nueva entra en `ListaZonas` ni `agregadoMapa`; la consulta del
  mapa lleva `WHERE` explícito que excluye casos atrapados (test en T10.8; k-anonimato, ADR-0002).
- **Ninguna columna nueva sin default o nullable:** garantiza que el código anterior que no las conoce
  siga insertando filas.
- **Sin PII en logs ni mensajes de error** de la migración.
- **Autorización:** el acceso a `detalleRescate` y a las banderas se resuelve en la capa de aplicación
  (rol + ownership/organización); la migración no concede permisos nuevos.
- **Idempotencia:** `IF NOT EXISTS` donde Postgres lo admite (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`,
  `CREATE INDEX IF NOT EXISTS`); `CREATE TYPE` no admite `IF NOT EXISTS`: se envuelve en bloque `DO` que
  consulta `pg_type` (patrón a verificar, **NO VERIFICADO**).
- **`down.sql` (convención de M1):** archivo aparte (Prisma no lo ejecuta), idempotente, orden inverso a la
  migración, con cabecera que dice qué datos se pierden (solo lo añadido por M3b) y el `DELETE FROM
  "_prisma_migrations"` posterior. Borra `zona_amenaza`, las columnas nuevas de `item_de_ayuda` e `incidente`
  y por último `DROP TYPE IF EXISTS "ModalidadAtrapamiento"`. **No** toca los valores de M3a.
- **Orden dentro del archivo:** crear tipo → columnas → tabla → índices. Primero lo que no depende de nada.

### 2.3 M3c (solo si se aprueba)
`ALTER TYPE "FaseIncidente" ADD VALUE IF NOT EXISTS 'ALERTA'` en migración propia (mismo ADR, misma
irreversibilidad), y en otra migración `incidente.estadoOficial`, `estadoOficialFuente`, `estadoOficialUrl`,
`estadoOficialVerificadoEn` (todas nullable). Depende de D-13-7 y D-A6 (ventana de caducidad, **sin cifra**).

### 2.4 Plan expandir / contraer
Principio: la BD acepta lo nuevo **antes** de que algún código lo use; el código viejo y el nuevo conviven.

| Paso | Qué ocurre | Cómo se revierte |
|---|---|---|
| 0. Preparar | T10.2 (paridad) y T10.1 (capa de amenaza) ya en `develop`. Respaldo de Neon y copia de BD de prueba. | n/a |
| 1. Expandir BD (M3a) | Merge 1: solo la migración de enums. Sin código que use los valores. | No se quitan valores: se **deja de usar** (los valores quedan huérfanos). |
| 2. Expandir BD (M3b) | Merge 2: migración M3b aditiva. El código anterior sigue funcionando (todo nullable/default). | Ejecutar `down.sql` de M3b a mano (reversible). |
| 3. Servidor primero | Merge 3: código que lee/escribe lo nuevo, **tras bandera apagada** (`PUENTE_UI`/banderas de T10.x). El servidor tolera valores desconocidos. | Apagar la bandera; no hace falta tocar la BD. |
| 4. Cliente | La PWA toma un tipo desconocido como "Otro" (R5). `/api/v1` versiona el contrato. Un cliente viejo contra servidor nuevo y al revés se prueban. | Revertir el despliegue del cliente. |
| 5. Activar | Se enciende la bandera por amenaza solo cuando su ficha/guía existe (sin consejo publicado y firmado, no se renderiza). | Apagar bandera. |
| 6. Contraer | "Contraer" aquí es **no escribir más** lo obsoleto. No se borra ninguna columna ni valor (REGLA #6.0). Cualquier retiro real (p. ej. `flagAtrapados` frente a `modalidadAtrapamiento`) es **DECISIÓN PENDIENTE** con 3 confirmaciones de Cristian. | n/a |

Regla de dos merges de `docs/DEPLOY.md` / `docs/OPERACION.md`: la migración aditiva se despliega y se
confirma antes del código que la usa. Un push a la rama de producción que contenga ambas cosas a la vez
queda prohibido.

---

## 3. Tasks

| Id | Tarea | Depende de | Riesgo | Estado |
|---|---|---|---|---|
| T10.2 | Espejo `TIPOS_INCIDENTE` + fila de paridad (hoy 5 valores) | - | B | pendiente |
| T10.1 | Corregir capa de amenaza del índice de zona (no leer amenaza sísmica fuera de `SISMO`) | - | M | pendiente |
| T10.6 | Esta especificación + ADR-0006 | D-13-1, D-13-2 | B | **este documento** |
| T10.7 | M3a: `schema.prisma`, `migration.sql`, `down.sql` (sin destructivas), arreglos de compilación | T10.2, T10.6, cola libre | A | pendiente |
| T10.8 | M3b: schema, `migration.sql`, `down.sql`, `MODALIDADES_ATRAPAMIENTO` + paridad | T10.7 | A | pendiente |
| M3c | Solo si D-13-7 | M3b | A | opcional |

Subtareas de T10.7 / T10.8 (cada una con su comando de verificación):
1. Cerrar los 10 nombres de M3a con Cristian. Verificación: revisión manual.
2. Generar la migración con Prisma en Docker y revisar el SQL a mano. **No ejecutable hoy.**
3. Escribir `down.sql` idempotente (convención M1). Verificación: aplicarlo dos veces en BD de prueba.
4. Aplicar M3a → M3b sobre BD limpia y sobre BD con datos semilla; revertir M3b; reaplicar. **Docker/CI.**
5. Test de paridad `TIPOS_INCIDENTE` ↔ `Object.keys(TipoIncidente)` y de `MODALIDADES_ATRAPAMIENTO`. `npx vitest run`.
6. Test de que `detalleRescate` cifrado no deja texto claro (lectura de la columna cruda). Requiere BD.
7. Test de que el mapa excluye casos atrapados con `WHERE` explícito y que no hay columnas nuevas en `ListaZonas`/`agregadoMapa`.
8. Test de que `/solicitar` real y `/sos` en `PUENTE_MODO=demo` siguen sin persistir nada (invariante del juez: no regresionar).
9. Tests existentes verdes **sin editar expectativas**; E2E v1 sin cambios.
10. Revisión: `tech-lead-senior` + `senior-security-auditor` + `senior-qa-engineer` en paralelo → `llm-judge` (obligatorio, T2).

### 3.1 Puerta antes de Neon (obligatoria)
No se aplica ninguna de estas migraciones a Neon (demo o real) sin: (a) evidencia de aplicación y reversa en
Docker/CI; (b) respaldo reciente; (c) tiempo medido del `ALTER` en una copia con volumen parecido
(**NO VERIFICADO**); (d) aprobación explícita de Cristian; (e) despliegue en dos merges.

---

## 4. Riesgos (heredados de 13 §2.2 y 08 §6.7, **NO verificados contra documentación**)

| # | Riesgo | Mitigación |
|---|---|---|
| R1 | `ADD VALUE` no se deshace | ADR-0006; nunca renombrar; `down` documentado |
| R2 | Valor nuevo no usable en la misma transacción | M3a solo enums, M3b aparte |
| R3 | Tipos regenerados rompen `Record`/`switch` | Deseable; T10.7 lo absorbe |
| R4 | `TipoIncidente` sin espejo | T10.2 antes de M3a |
| R5 | Cliente viejo vs servidor nuevo | Expandir/contraer; desconocido = "Otro"; `/api/v1` |
| R8 | Índice por `tipo` | `@@index([tipo])` |
| R12 | `Caso` con modalidad sin respondedor en la zona | Panel: "sin organización de rescate registrada: llama al número local" |
| R13 | Dato de salud/ubicación | Cifrado, auditoría de lectura, retención ≤7 días sujeta al abogado |
| R14 | Colisión de numeración con M2 | Aprobar la cola antes de T10.7 |
| Seg-1 | Una migración remota fallida a medias en Neon | Respaldo previo; M3a y M3b separadas; `IF NOT EXISTS` |
| Seg-2 | `detalleRescate` guardado en claro por error de columna | Test sobre columna cruda; revisión `senior-security-auditor` |

---

## 5. No verificado en esta ronda
Todo el comportamiento de PostgreSQL/Prisma (transacciones con `ADD VALUE`, bloqueo, `DO` para `CREATE TYPE`,
`ADD COLUMN` sin reescritura); el tipo de columna de `detalleRescate` (falta leer `cifrado.ts`); las 8 modalidades
exactas; tiempos de ejecución; cualquier ejecución de migración (Docker no disponible).

## 6. Decisiones pendientes (no se resuelven aquí)
1. **`ficha String?` (una) vs `fichas[]` en T10.23** (juez 14, (c)2): definir antes de T10.8 si varias fichas
   crean varios `ItemDeAyuda` o se guarda una. Hasta decidirlo, M3b no se genera.
2. **D-13-2** (ampliar el enum) y la **cola** M2 → M3a → M3b → M4 → M5 (renumeración): Cristian.
3. **D-13-7** (M3c) y la ventana de caducidad D-A6.
4. **Retiro futuro** de `flagAtrapados` o de `INCENDIO`: **DECISIÓN PENDIENTE** (REGLA #6.0), no se propone quitar nada.
5. **Retención** de `detalleRescate` (≤7 días): validar con abogado.

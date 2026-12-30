# Despliegue de Puente en Vercel + Neon

Guía operativa (how-to). Para el *porqué* de cada decisión ver `docs/PLAN.md` y `docs/adr/`;
para lo que falta antes de recibir casos reales ver `docs/DEUDA.md`.

> **Estado de verificación.** Esta guía describe el diseño y lo que el repo ya impone con tests
> (`src/__tests__/vercel-config.test.ts`, `src/lib/__tests__/env.test.ts`). Los pasos que ocurren
> en las consolas de Vercel, Neon y GitHub **no se han ejecutado todavía**: la primera vez, siga
> la lista y corrija este documento con lo que encuentre.

## 1. Piezas y quién hace qué

| Pieza | Responsabilidad | Configuración en el repo |
|---|---|---|
| **Vercel** | Construye y sirve la app; agenda el cron | `vercel.json`, `package.json#vercel-build` |
| **Neon (Postgres)** | Base de datos, con conexión *pooled* para la app y *directa* para migrar | `prisma/schema.prisma` (`url` + `directUrl`) |
| **GitHub Actions** | CI (calidad, auditoría, E2E) y **migraciones de producción** | `.github/workflows/ci.yml`, `deploy-db.yml` |

Flujo de ramas (GitFlow): `feat/*` → `develop` → CI verde → `master`. Producción se despliega
**solo desde `master`**; el resto de ramas generan *previews*.

Decisiones que condicionan todo lo demás:

- Las migraciones **no** corren en el build de Vercel. Un preview que migrara tocaría la base de
  producción. Corren en `deploy-db.yml`, una vez, con aprobación.
- `vercel.json` fija la región `iad1` (Washington D. C.). **Debe coincidir con la región del proyecto
  Neon** (`aws-us-east-1`): una lambda en otra región paga cientos de milisegundos por consulta.
  Si crea Neon en otra región, cambie `regions` en `vercel.json` (el test exige una sola).
- Plan de Vercel: el cron diario cabe en **Hobby**, pero Hobby es para uso no comercial y no
  ofrece un acuerdo de tratamiento de datos. Antes de recibir datos de personas reales,
  decida el plan con criterio legal (ver el checklist de §7).

## 2. Variables de entorno

Fuente de verdad del esquema y de las reglas: `src/lib/env.ts` (se valida al arrancar; un valor
inválido impide el arranque y el mensaje nombra la variable, nunca el valor). Plantilla
comentada: `.env.example`. Una variable vacía (`""`) cuenta como ausente.

Leyenda: **S** = márquela *Sensitive* en Vercel (no se puede volver a leer desde el panel; solo
disponible en Production y Preview). **—** = no definir en ese entorno.

| Variable | Production | Preview | Development | S | Notas |
|---|---|---|---|---|---|
| `PUENTE_MODO` | `demo` → luego `piloto` / `produccion` | `demo` (siempre) | `demo` | no | Un preview **nunca** debe recibir datos reales. |
| `DATABASE_URL` | Neon **pooled** de la rama de producción | Neon **pooled** de una **rama aparte** | local | sí | Host con `-pooler`; ver §3. No puede ser localhost en producción. |
| `DIRECT_URL` | Neon **directa** (sin `-pooler`) | directa de la rama de preview | local | sí | Obligatoria en piloto/producción. La usa `prisma migrate`. |
| `AUTH_SECRET` | 32+ caracteres, **propio** | otro distinto | opcional | sí | `openssl rand -base64 32`. Nunca el mismo en dos entornos: un preview comprometido no debe poder firmar sesiones de producción. |
| `AUTH_URL` | `https://<dominio>` (si hay dominio propio) | — | — | no | En Vercel no hace falta; la URL se deduce de `VERCEL_PROJECT_PRODUCTION_URL`. |
| `CRON_SECRET` | 32+ caracteres | — | — | sí | `openssl rand -hex 32`. Vercel Cron lo envía como `Authorization: Bearer`. Solo corren crons en producción. Obligatoria en piloto/producción; sin ella el endpoint responde 500 sin ejecutar. |
| `PUENTE_SOLICITUDES_FICTICIAS` | `1` o vacía | — | opcional | no aplica | Solo Production. Activa el envío de solicitudes ficticias en el sitio sin datos reales (ADR-0010). Exige además `CRON_SECRET` y `DEMO_COORD_PASSWORD`. |
| `PII_ENC_KEYS` | JSON `{"<kid>":"<base64 de 32 bytes>"}` | — | — | sí | Obligatoria en piloto/producción. **Claves reales solo en Production.** |
| `PII_ENC_ACTIVE_KID` | kid con el que se cifra lo nuevo | — | — | no | Obligatoria si hay `PII_ENC_KEYS`. |
| `TRIAGE_IA_AUTORIZADA` | `true` o `false` explícito | `false` | `false` | no | Obligatoria declarada en piloto/producción. `true` exige DPA con Anthropic firmado. |
| `ANTHROPIC_API_KEY` | solo si `TRIAGE_IA_AUTORIZADA=true` | **—** | — | sí | Aunque exista, en modo `demo` la IA nunca corre. En preview no se define. |
| `ANTHROPIC_TRIAGE_MODEL` | opcional | — | — | no | Tiene valor por defecto. |
| `RELAY_WHATSAPP_ENABLED` | `false` | `false` | `false` | no | No encender sin adaptador real, número CO y DPA (ver `DEUDA.md`). |
| `DEMO_COORD_PASSWORD` | solo si va a sembrar el demo | solo si va a sembrar el demo | local | sí | 12+ caracteres. Sin valor por defecto en el repo. |
| `SEED_DEMO` | `1` **solo** durante el seed manual | — | — | no | Guarda de `prisma/seed-demo.ts`; retírela después. |

Reglas de higiene:

- **Preview aparte, sin claves reales.** Cree una *rama* de Neon (`preview`) a partir de
  producción **vacía de datos reales** (o de un esquema sin datos) y apunte allí las variables de
  Preview. En Vercel puede acotar una variable de Preview a una rama de Git concreta.
- `AUTH_TRUST_HOST` no hace falta en Vercel; solo detrás de otro proxy.
- No suba `.env*` a git: `.gitignore` los ignora salvo `.env.example` (lo verifica un test).
- Cada variable nueva se añade a `src/lib/env.ts`, a `.env.example` y a esta tabla en el mismo cambio.

## 3. Base de datos: pooling

La app usa dos conexiones distintas a propósito:

- `DATABASE_URL` → **pooled** (PgBouncer de Neon, host `ep-...-pooler...`) con
  `?sslmode=require&pgbouncer=true`. Cada lambda abre pocas conexiones y el pooler las reparte;
  sin él, un pico de tráfico agota los límites de Postgres.
- `DIRECT_URL` → **directa** (host sin `-pooler`). `prisma migrate` usa *locks* de sesión que
  PgBouncer en modo transacción no soporta.

Copie ambas cadenas desde el panel de Neon (*Connection details*; el interruptor *Connection
pooling* alterna entre las dos). Confirme los parámetros exactos en la documentación vigente de
Neon y Prisma: no se han verificado contra una instancia real.

## 4. Migraciones

Quién migra: **solo** `.github/workflows/deploy-db.yml`, al hacer *push* a `master` que toque
`prisma/migrations/**` o `prisma/schema.prisma` (o por `workflow_dispatch` desde `master`).

Configuración única en GitHub (*Settings → Environments → `production`*):

1. Reviewers requeridos (aprobación humana antes de tocar la base).
2. Restricción de despliegue a la rama `master`.
3. Secreto `DIRECT_URL` (la conexión directa de producción).

Reglas para no romper producción:

- **Expandir primero, usar después.** Una migración se despliega y se aplica *antes* del código
  que la necesita. Hoy no hay forma de que Vercel espere al job de migración: ambos arrancan con
  el mismo *push*. Por eso, un cambio de esquema se entrega en **dos merges**: (1) la migración
  aditiva, (2) el código que la usa. Así el código nunca corre sobre un esquema que aún no existe.
- Las migraciones son **aditivas** (columnas nullable, tablas nuevas, índices). Una migración que
  borra o renombra algo es una decisión de producto (regla del repo: nunca se reduce lo existente
  sin confirmación explícita del dueño) y va en tres pasos: añadir, migrar datos, retirar.
- CI comprueba que `schema.prisma` coincide con las migraciones (`prisma migrate diff
  --exit-code`). Nunca edite una migración ya aplicada: cree otra.

Primer despliegue sobre una base vacía:

1. Lance *Deploy DB* a mano (`workflow_dispatch`, rama `master`) y apruebe.
2. Siembre la geografía una sola vez desde su equipo, con la conexión **directa** de producción
   en `DATABASE_URL` (no la guarde en ningún archivo): `npm run seed:geo` y luego
   `npm run seed:zonas`. `seed:geo` descarga DIVIPOLA de Datos Abiertos; es idempotente.
3. Solo en un despliegue **demo**: sembrar el demo (§7). Nunca en piloto/producción.

Rama de preview: tras añadir migraciones, aplíquelas a su rama de Neon con
`DATABASE_URL=<directa-preview> DIRECT_URL=<directa-preview> npx prisma migrate deploy`
(o recree la rama desde su padre).

Rollback:

- **Código:** en Vercel, *Instant Rollback* al despliegue anterior. Es seguro porque las
  migraciones son aditivas: el código viejo ignora lo que no conoce.
- **Datos:** restauración a un punto en el tiempo de Neon (la ventana de retención depende del
  plan: confírmela antes de depender de ella). Es el último recurso; piense primero en una
  migración correctiva hacia adelante.

## 5. Cron de purga (retención de datos, Ley 1581)

`vercel.json` agenda `GET /api/cron/purga` **una vez al día** (`0 7 * * *` UTC = 02:00 en
Colombia). Barre PII vencida, claves de idempotencia, sesiones de relay, límites de tasa y
anonimiza IPs de revelación antiguas (`src/core/mantenimiento`).

- Es el máximo que admite Hobby (1 ejecución/día, con precisión de ±1 h). En Pro puede subirse la
  frecuencia **y** debe cambiarse a la vez el test de `vercel-config.test.ts`; decídalo con el
  dueño. Los lotes son reanudables: si queda trabajo, el log dice `restantes` y la siguiente
  corrida continúa.
- Vercel envía `Authorization: Bearer $CRON_SECRET` solo si la variable existe en el entorno de
  Production. Cambiarla exige **redesplegar**.
- `maxDuration` = 60 s está en la ruta y en `vercel.json`; un test exige que coincidan y que el
  presupuesto interno (`PRESUPUESTO_MS`) quede por debajo. Si su plan permite menos, baje ambos.
- Prueba manual (el secreto no debe quedar en el historial del shell; léalo de una variable):

  ```bash
  curl -sS -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/purga
  ```

  Sin cabecera correcta responde 401; sin `CRON_SECRET` configurado, 500 (a propósito: un
  despliegue mal configurado se nota). También puede usar *Settings → Cron Jobs → Run* en Vercel.
- **Alerte sobre el 500 del cron.** Un caso cuya purga falle siempre bloquea el lote en cada
  corrida (ver `DEUDA.md`); el 500 es la única señal.

## 6. Rotación de secretos

| Secreto | Cómo rotar | Efecto |
|---|---|---|
| `CRON_SECRET` | Nuevo valor en Vercel (Production) → redesplegar | Ninguno para usuarios. |
| `AUTH_SECRET` | Nuevo valor → redesplegar | Cierra **todas** las sesiones activas; los usuarios vuelven a entrar. |
| Contraseña de BD | Reiniciar la contraseña del rol en Neon → actualizar `DATABASE_URL` y `DIRECT_URL` en Vercel **y** el secreto `DIRECT_URL` del Environment `production` → redesplegar | Hasta redesplegar, la app pierde la BD: hágalo en una ventana tranquila. |
| `ANTHROPIC_API_KEY` | Crear la nueva, actualizar en Vercel, redesplegar, revocar la vieja | El triaje cae a reglas durante el cambio (nunca se pierde una solicitud). |
| `PII_ENC_KEYS` | **Añadir** un kid nuevo conservando los anteriores, poner `PII_ENC_ACTIVE_KID` al nuevo, redesplegar | Lo nuevo se cifra con la clave nueva; lo viejo sigue descifrándose con la suya. |

**Nunca elimine un kid de `PII_ENC_KEYS` mientras existan filas cifradas con él**: esos datos
quedarían irrecuperables. Retirar una clave exige antes re-cifrar todo con la activa y
comprobarlo; no existe todavía una herramienta para eso (ver *Oportunidades* en `DEUDA.md`).
Guarde una copia de las claves de producción en un gestor de secretos **fuera** de Vercel: los
valores *Sensitive* no se pueden leer de vuelta.

## 7. Demo vs. piloto

`PUENTE_MODO=demo` (valor por defecto) es un despliegue honesto: datos de ejemplo, sin PII real,
sin IA, banner persistente, `noindex` por meta etiqueta. Para sembrarlo (una vez, desde su equipo, contra la
conexión directa; el seed es idempotente y se bloquea solo en piloto/producción):

```bash
SEED_DEMO=1 DEMO_COORD_PASSWORD=<12+ caracteres> npx tsx prisma/seed-demo.ts
```

`--reset` borra lo que dejaron los visitantes y resiembra.

### Checklist de promoción demo → piloto

No promueva una base que haya tenido el demo: cree una **base/rama de Neon nueva** para el piloto
(los casos "[Ejemplo]" y el incidente simulacro no deben convivir con casos reales).

- [ ] Cifrado de PII en reposo implementado y verificado sobre filas reales (`docs/DEUDA.md`).
- [ ] `PII_ENC_KEYS` + `PII_ENC_ACTIVE_KID` válidos, con copia fuera de Vercel.
- [ ] `CRON_SECRET` definido; el cron de purga ejecutado a mano con éxito y alerta sobre su 500.
- [ ] `DIRECT_URL` definida; `DATABASE_URL` pooled y no local.
- [ ] `TRIAGE_IA_AUTORIZADA` declarada. Si es `true`: DPA con Anthropic firmado y minimización de PII.
- [ ] Plan de Vercel y de Neon adecuados a datos personales (acuerdo de tratamiento de datos,
      retención de copias de seguridad); revisión jurídica de transferencia internacional.
- [ ] Environment `production` de GitHub con reviewers y restricción a `master`; `deploy-db`
      ejecutado sobre la base nueva.
- [ ] Dominio propio con HTTPS y `AUTH_URL`; revisar robots/indexación para el nuevo modo
      (`src/lib/sitio.ts`).
- [ ] Sin incidente `esSimulacro` activo en un despliegue no-demo (el panel alerta en rojo si
      el modo y el incidente no concuerdan).
- [ ] Operación humana: hay coordinadores reales que atiendan los casos (`docs/PLAN.md` §10.bis).
- [ ] `RELAY_WHATSAPP_ENABLED` sigue en `false` salvo que el adaptador, el número y el DPA existan.

El arranque lo hace cumplir: con `PUENTE_MODO=piloto|produccion`, faltar `PII_ENC_KEYS`,
`CRON_SECRET`, `DIRECT_URL` o `TRIAGE_IA_AUTORIZADA` impide que el proceso levante.

## 8. Verificación tras desplegar

1. `GET /api/salud` → `200` con `{"db":"ok","modo":"<el esperado>","version":"<sha>"}`. Un `503`
   significa BD inalcanzable (revise `DATABASE_URL` y la región).
2. La portada muestra el banner del modo (demo) y el aviso del 123.
3. Cron: ejecútelo a mano (§5) y compruebe `200` en los logs de Vercel.
4. Registro y *login* de una cuenta de prueba en Preview; no en producción real.

## 9. Problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| El build falla con "DATABASE_URL no puede apuntar a localhost" | Variable de Production/Preview apunta a una BD local. El build de CI usa un host `.invalid` por esto. |
| La app no arranca: "X es obligatoria cuando PUENTE_MODO=piloto" | Falta una variable de §2. El mensaje nombra cuál. |
| El cron responde 500 | `CRON_SECRET` ausente o de menos de 32 caracteres, o una purga falla (ver logs). |
| El cron no aparece en Vercel | Solo se agenda en despliegues de Production; revise *Settings → Cron Jobs*. |
| `prisma migrate` se cuelga | Está usando la URL *pooled*; use `DIRECT_URL`. |
| Cada consulta es lenta | Región de Vercel distinta de la de Neon (§1). |

## 10. Despliegue en un clic y límites del plan Hobby

Para evaluar Puente en una cuenta propia, en modo demo, hay una guía corta con el botón *Deploy
with Vercel*: `docs/DEPLOY-EN-UN-CLIC.md`. Recordatorios que valen para esta guía completa:

- **Vercel Hobby es solo para uso no comercial** y no ofrece acuerdo de tratamiento de datos:
  úselo únicamente con `PUENTE_MODO=demo`. Si las donaciones de GitHub Sponsors cuentan como uso
  comercial **no está verificado** (decisión D5 del plan maestro); lea los Términos vigentes de
  Vercel antes de depender de Hobby para una vitrina pública con patrocinio.
- Las variables que pide el botón son un subconjunto de §2 (`PUENTE_MODO`, `DATABASE_URL`,
  `DIRECT_URL`, `AUTH_SECRET`); el contrato sigue siendo `src/lib/env.ts` y su plantilla
  `.env.example`, que un test mantiene sincronizadas.

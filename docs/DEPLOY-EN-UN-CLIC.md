# Desplegar Puente en un clic (Vercel + Neon)

Guía **how-to** para quien quiere ver Puente funcionando en su propia cuenta en unos 15 minutos,
en **modo demo** (datos de ejemplo, sin datos reales, sin IA). Para operar un despliegue serio
(migraciones, cron, rotación de secretos, promoción a piloto) use `docs/DEPLOY.md`.

> **Estado de verificación.** El botón y los pasos de las consolas de Vercel y Neon **no se han
> ejecutado todavía de punta a punta**. La primera persona que los siga debe corregir este
> documento con lo que encuentre. Lo que sí impone el repo con tests: que `.env.example` liste
> exactamente las variables de `src/lib/env.ts` (`src/test/invariantes/configuracion.test.ts`).

## Límites: léalos antes de empezar

- **Vercel Hobby es solo para uso no comercial.** Sirve para evaluar o mostrar la demo. Si su
  empresa va a probar Puente en un entorno de trabajo, o si habrá ingresos asociados al sitio, lea
  los Términos de Vercel vigentes y considere el plan Pro. Si las donaciones de GitHub Sponsors
  cuentan como uso comercial **no está verificado** (decisión D5 del plan maestro): no lo asuma.
- **Hobby no incluye un acuerdo de tratamiento de datos.** Por eso esta guía solo cubre el modo
  `demo`. **No cargue casos ni datos personales reales** en un despliegue Hobby.
- **Cron en Hobby:** una ejecución al día, con precisión de ±1 hora (`vercel.json` ya lo respeta).
- **Región:** `vercel.json` fija `iad1` (Washington D. C.). Cree la base de Neon en
  `aws-us-east-1` para que coincidan; si no, cada consulta paga latencia de más.
- **Emergencias:** un despliegue propio de Puente no es un servicio de emergencias. Ante un
  peligro inmediato se llama a la línea local (en Colombia, 123).

## Antes de empezar

1. Cuenta de [Vercel](https://vercel.com) y de [Neon](https://neon.tech) (ambas tienen plan gratis).
2. Una copia (*fork*) del repositorio en su cuenta de GitHub.
3. Una terminal con Node 24 y `git` (para el paso de la base de datos, §3).

## 1. Cree la base de datos en Neon

1. Cree un proyecto en Neon, región **AWS US East 1 (N. Virginia)**.
2. En *Connection details* copie **dos** cadenas, alternando el interruptor *Connection pooling*:
   - **Pooled** (host con `-pooler`) → será `DATABASE_URL`. Debe terminar en
     `?sslmode=require&pgbouncer=true`; si Neon no añade `pgbouncer=true`, agréguelo.
   - **Directa** (host sin `-pooler`) → será `DIRECT_URL`.
3. Péguelas solo en el panel de Vercel (§2), nunca en un archivo del repositorio.

Por qué dos: la app usa el pooler para no agotar conexiones en serverless; `prisma migrate` necesita
la directa porque PgBouncer no soporta sus *locks* (detalle en `docs/DEPLOY.md` §3).

## 2. Despliegue con el botón

> El botón solo funciona si el repositorio es **público**; con uno privado, use *Add New →
> Project → Import* en Vercel y cargue las mismas variables a mano.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcdgutierrez6%2Fpuente&env=PUENTE_MODO,DATABASE_URL,DIRECT_URL,AUTH_SECRET&envDescription=Modo%20demo%3A%20PUENTE_MODO%3Ddemo%2C%20las%20dos%20cadenas%20de%20Neon%20y%20un%20AUTH_SECRET%20de%2032%2B%20caracteres&envLink=https%3A%2F%2Fgithub.com%2Fcdgutierrez6%2Fpuente%2Fblob%2Fmaster%2Fdocs%2FDEPLOY-EN-UN-CLIC.md&project-name=puente)

Si abre el enlace desde un *fork*, cambie `cdgutierrez6/puente` por el suyo en la URL.

Vercel le pedirá estas cuatro variables (nombres exactos de `.env.example`):

| Variable | Valor en demo | Cómo se obtiene |
|---|---|---|
| `PUENTE_MODO` | `demo` | Escríbalo. **Obligatoria**: en producción el build falla si falta (no hay "demo" silencioso). |
| `DATABASE_URL` | cadena **pooled** de Neon | §1. En producción no puede ser localhost ni una conexión sin pooler. |
| `DIRECT_URL` | cadena **directa** de Neon | §1. Sin `-pooler` ni `pgbouncer=true`. |
| `AUTH_SECRET` | 32+ caracteres | `openssl rand -base64 32`. Márquela *Sensitive*. |

Las demás variables son opcionales en demo y están descritas en `.env.example` y en
`docs/DEPLOY.md` §2. **No defina** `ANTHROPIC_API_KEY` (en demo la IA nunca corre) ni
`RELAY_WHATSAPP_ENABLED` (apagado por defecto).

## 3. Cree las tablas y los datos de ejemplo

El build de Vercel **no migra** a propósito (un preview no debe tocar la base de producción). Desde
su equipo, con la conexión **directa** de Neon puesta solo en el entorno de esa terminal:

```bash
git clone https://github.com/<su-usuario>/puente.git && cd puente
npm ci
export DATABASE_URL="<cadena directa de Neon>"   # no la guarde en ningún archivo
export DIRECT_URL="$DATABASE_URL"
npx prisma migrate deploy
npm run seed:geo && npm run seed:zonas           # geografía (idempotente)
SEED_DEMO=1 DEMO_COORD_PASSWORD="<12+ caracteres>" npx tsx prisma/seed-demo.ts
```

Después, en Vercel, vuelva a desplegar (*Deployments → Redeploy*) si el primer build ya había
terminado. Las migraciones posteriores siguen el procedimiento de `docs/DEPLOY.md` §4.

## 4. Compruebe que funciona

1. `https://<su-proyecto>.vercel.app/api/salud` responde `200` con `"db":"ok"` y `"modo":"demo"`.
2. La portada muestra el banner de demo y el aviso del número de emergencias.
3. Si algo falla al arrancar, el mensaje de Vercel nombra la variable y la regla (nunca el valor):
   corríjala en *Settings → Environment Variables* y redespliegue.

## Problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| El build dice que `PUENTE_MODO` es obligatoria | No se cargó la variable; añádala y redespliegue. |
| "DATABASE_URL debe ser la conexión POOLED" | Pegó la cadena directa en `DATABASE_URL`; use la del interruptor *pooling* activado. |
| La app arranca pero las páginas fallan con error de base de datos | Falta el paso §3 (`migrate deploy`). |
| Cada consulta es lenta | Región de Neon distinta de `iad1`. |

## De demo a datos reales

No se hace desde esta guía. Exige cifrado de PII verificado, `CRON_SECRET`, un plan con acuerdo de
tratamiento de datos, revisión jurídica y operación humana: siga el checklist de
`docs/DEPLOY.md` §7 sobre una base **nueva**.

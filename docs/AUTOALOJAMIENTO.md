# Autoalojamiento con Docker Compose

Levanta Puente (app + Postgres) en una máquina propia con un solo comando. Pensado para que una
organización lo **evalúe** o lo corra en un servidor suyo.

> **Estado honesto.** Esta guía y los archivos `Dockerfile` y `docker-compose.prod.yml` se
> escribieron y se validaron como configuración (`docker compose config`), pero **la construcción
> de la imagen y el arranque completo aún no se han probado de punta a punta** (el motor de Docker
> no estuvo disponible al escribirlos). Hasta que alguien corra los pasos de "Verificación" y lo
> registre, trátalos como no verificados.

## Antes de usarlo con personas reales

Por defecto arranca en `PUENTE_MODO=demo`: datos de ejemplo, sin datos personales reales, sin IA.
Que esté en un contenedor **no** lo hace apto para recibir casos de personas reales. Para
`piloto` o `produccion` hacen falta, como mínimo: cifrado de datos personales
(`PII_ENC_KEYS`), `CRON_SECRET`, decisión sobre IA (`TRIAGE_IA_AUTORIZADA`), HTTPS, copias de
seguridad probadas y los pasos legales de `docs/DEUDA.md` (Ley 1581). Puente no reemplaza la
línea de emergencias y no garantiza respuesta.

## Requisitos

- Docker Engine 24+ con el plugin Compose v2.
- Un dominio con HTTPS delante de la app (proxy inverso: Caddy, Traefik o nginx). La app publica
  el puerto solo en `127.0.0.1` a propósito.
- ~2 GB de RAM libres para construir la imagen.

## Pasos

1. Crea `.env.produccion` en la raíz (queda fuera de git: `.gitignore` ignora `.env*`):

   ```bash
   POSTGRES_PASSWORD=<openssl rand -hex 24>
   AUTH_SECRET=<openssl rand -base64 32>
   AUTH_URL=https://tu-dominio
   PUENTE_MODO=demo
   # Solo para sembrar los datos de ejemplo (12+ caracteres):
   DEMO_COORD_PASSWORD=<elige una>
   ```

   Variables opcionales (`CRON_SECRET`, `PII_ENC_KEYS`, `PII_ENC_ACTIVE_KID`,
   `TRIAGE_IA_AUTORIZADA`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_TILES_URL`, `PUENTE_BIND`,
   `PUENTE_PUERTO`): su significado está en `.env.example`; la fuente de verdad de las reglas es
   `src/lib/env.ts`.

2. Construye y levanta:

   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.produccion up -d --build
   ```

   Orden: `db` sano → `migrar` aplica las migraciones y termina → `app` arranca.

3. (Solo demo) siembra los datos de ejemplo:

   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.produccion --profile demo run --rm sembrar-demo
   ```

4. Pon tu proxy con TLS apuntando a `127.0.0.1:3000`.

## Verificación (lo que falta registrar)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.produccion ps      # app: healthy
curl -s http://127.0.0.1:3000/api/salud                                    # {"db":"ok","modo":"demo",...}
docker compose -f docker-compose.prod.yml --env-file .env.produccion exec app id   # uid=1000(node)
docker history puente-app:local --no-trunc | grep -iE "secret|password|key"        # sin resultados
```

## Decisiones de diseño (el porqué)

- **`output: "standalone"`**: lo documenta Next (`node_modules/next/dist/docs/app/api-reference/config/next-config-js/output.md`).
  Se activa solo con `PUENTE_OUTPUT=standalone` (lo fija el Dockerfile) para no alterar el build de
  Vercel ni `next start`.
- **Sin secretos en la imagen**: el Dockerfile no declara variables sensibles; `.dockerignore`
  excluye todo `.env*`; los secretos entran en ejecución por `docker-compose.prod.yml`. Lo único
  que se pasa al build es `NEXT_PUBLIC_TILES_*`, que es público por naturaleza.
- **Usuario no-root**: `USER node` (uid 1000); `cap_drop: ALL`, `no-new-privileges` y sistema de
  archivos de solo lectura en la app (con `tmpfs` para `/tmp` y la caché de Next).
- **Base Debian y no Alpine**: el motor de Prisma y `@node-rs/argon2` traen binarios glibc.
- **`npm ci --ignore-scripts`**: ninguna dependencia ejecuta código al instalarse; el cliente
  Prisma se genera de forma explícita.
- **`pgbouncer=true` en `DATABASE_URL`**: en producción el entorno exige una URL "pooled". Contra
  Postgres plano solo desactiva los prepared statements. `DIRECT_URL` (migraciones) va sin esa marca.
- **Postgres sin puerto publicado**: solo alcanzable desde la red interna de Compose.

## Límites conocidos

- Las imágenes base se fijan por etiqueta (`node:24-bookworm-slim`, `postgis/postgis:16-3.4`), no
  por digest: fijar por digest y escanear la imagen (Trivy) queda para el flujo de release (T4.2).
- No incluye copias de seguridad ni rotación de logs: son responsabilidad de quien aloja.
- Una sola réplica: reiniciar la app implica unos segundos de corte.

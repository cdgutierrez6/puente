# syntax=docker/dockerfile:1.7
#
# Imagen de producción de Puente (autoalojamiento). Guía: docs/AUTOALOJAMIENTO.md
#
# Etapas:
#   deps     instala dependencias desde el lockfile (sin scripts de ciclo de vida)
#   build    genera el cliente Prisma y compila Next con salida `standalone`
#   migrator (target opcional) imagen con CLI de Prisma y tsx: migraciones y seed demo
#   runner   (target por defecto) solo lo que hace falta para servir, sin root
#
# SIN SECRETOS EN LA IMAGEN: ninguna variable sensible se declara aquí (ni ARG ni ENV). Se inyectan
# en tiempo de ejecución desde docker-compose.prod.yml. `.dockerignore` deja fuera todo `.env*`.
#
# Base Debian (glibc) y no Alpine: el motor de Prisma y @node-rs/argon2 traen binarios para glibc,
# y el schema ya declara el target debian/rhel openssl-3.0.x.
ARG NODE_VERSION=24
ARG NODE_IMAGE=node:${NODE_VERSION}-bookworm-slim

# ───────────────────────── deps ─────────────────────────
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: ningún paquete ejecuta código arbitrario al instalarse (cadena de suministro).
# El cliente Prisma se genera explícitamente en la etapa build. Cache de npm: solo velocidad.
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts

# ───────────────────────── build ─────────────────────────
FROM ${NODE_IMAGE} AS build
WORKDIR /app
# El motor de Prisma necesita openssl y ca-certificates (descarga de motores y TLS a Postgres).
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Interruptor de next.config.ts: activa output "standalone" solo en esta imagen; Vercel no lo usa.
ENV PUENTE_OUTPUT=standalone \
    NEXT_TELEMETRY_DISABLED=1
# Única variable de build: se incrusta en el JS del navegador (NEXT_PUBLIC_), por tanto es PÚBLICA.
# Nunca pasar aquí una clave privada. Ver .env.example.
ARG NEXT_PUBLIC_TILES_URL=""
ARG NEXT_PUBLIC_TILES_ATTRIBUTION=""
ENV NEXT_PUBLIC_TILES_URL=${NEXT_PUBLIC_TILES_URL} \
    NEXT_PUBLIC_TILES_ATTRIBUTION=${NEXT_PUBLIC_TILES_ATTRIBUTION}
RUN npx prisma generate && npm run build
RUN chown -R node:node /app

# ───────────────────────── migrator (opcional) ─────────────────────────
# Reutiliza la etapa build (node_modules completo, prisma/, src/). Solo corre migraciones o el
# seed demo; nunca sirve tráfico. Sin HEALTHCHECK: es un trabajo de una sola ejecución.
FROM build AS migrator
ENV NODE_ENV=production
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# ───────────────────────── runner ─────────────────────────
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# `node` (uid 1000) ya existe en la imagen oficial: usuario sin privilegios, sin shell de login útil.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Next escribe su caché de ejecución aquí; compose monta un tmpfs encima si el FS es de solo lectura.
RUN mkdir -p /app/.next/cache && chown node:node /app/.next/cache
USER node
EXPOSE 3000
# /api/salud comprueba la BD (responde 503 si no hay). Sin curl en la imagen: se usa fetch de Node.
# start-period generoso: el arranque valida el entorno (fail-fast) antes de escuchar.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]

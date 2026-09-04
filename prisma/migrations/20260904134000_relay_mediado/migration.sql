-- CreateEnum
CREATE TYPE "RelayEstado" AS ENUM ('ABIERTA', 'CERRADA', 'EXPIRADA');

-- CreateEnum
CREATE TYPE "RelayEmisor" AS ENUM ('ORG', 'VICTIMA', 'SISTEMA');

-- CreateEnum
CREATE TYPE "RelayEntrega" AS ENUM ('PENDIENTE', 'ENTREGADO', 'FALLIDO');

-- AlterTable
ALTER TABLE "caso" ADD COLUMN     "seguimientoTokenHash" TEXT;

-- CreateTable
CREATE TABLE "relay_session" (
    "id" UUID NOT NULL,
    "reclamoId" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "organizacionId" UUID,
    "canal" "CanalReporte" NOT NULL DEFAULT 'WEB',
    "estado" "RelayEstado" NOT NULL DEFAULT 'ABIERTA',
    "esSimulacro" BOOLEAN NOT NULL DEFAULT false,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cerradaEn" TIMESTAMP(3),
    "motivoCierre" TEXT,

    CONSTRAINT "relay_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relay_message" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "emisor" "RelayEmisor" NOT NULL,
    "emisorUsuarioId" UUID,
    "cuerpo" TEXT NOT NULL,
    "estadoEntrega" "RelayEntrega" NOT NULL DEFAULT 'ENTREGADO',
    "externalId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "relay_message_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "relay_session_reclamoId_idx" ON "relay_session"("reclamoId");

-- CreateIndex
CREATE INDEX "relay_session_casoId_idx" ON "relay_session"("casoId");

-- CreateIndex
CREATE INDEX "relay_session_organizacionId_idx" ON "relay_session"("organizacionId");

-- CreateIndex
CREATE INDEX "relay_session_expiraEn_idx" ON "relay_session"("expiraEn");

-- CreateIndex
CREATE INDEX "relay_message_sessionId_creadoEn_idx" ON "relay_message"("sessionId", "creadoEn");

-- CreateIndex
CREATE INDEX "relay_message_externalId_idx" ON "relay_message"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "caso_seguimientoTokenHash_key" ON "caso"("seguimientoTokenHash");

-- AddForeignKey
ALTER TABLE "relay_session" ADD CONSTRAINT "relay_session_reclamoId_fkey" FOREIGN KEY ("reclamoId") REFERENCES "reclamo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relay_session" ADD CONSTRAINT "relay_session_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "caso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relay_session" ADD CONSTRAINT "relay_session_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relay_message" ADD CONSTRAINT "relay_message_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "relay_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relay_message" ADD CONSTRAINT "relay_message_emisorUsuarioId_fkey" FOREIGN KEY ("emisorUsuarioId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- INVARIANTE DURA: como máximo 1 sesión de relay ABIERTA por reclamo (espeja uniq_reclamo_activo).
-- Índice único PARCIAL — Prisma no lo expresa en el schema, va como SQL crudo.
CREATE UNIQUE INDEX IF NOT EXISTS "uniq_relay_abierta"
  ON "relay_session" ("reclamoId")
  WHERE "estado" = 'ABIERTA';

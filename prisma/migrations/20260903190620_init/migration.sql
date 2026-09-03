-- CreateEnum
CREATE TYPE "TipoMunicipio" AS ENUM ('MUNICIPIO', 'AREA_NO_MUNICIPALIZADA', 'ISLA');

-- CreateEnum
CREATE TYPE "TipoIncidente" AS ENUM ('SISMO', 'INUNDACION', 'DESLIZAMIENTO', 'INCENDIO', 'OTRO');

-- CreateEnum
CREATE TYPE "FaseIncidente" AS ENUM ('AGUDA', 'RECUPERACION', 'CERRADO');

-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('PUBLICO', 'VOLUNTARIO', 'COORDINADOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "NivelVerificacionOrg" AS ENUM ('NO_VERIFICADA', 'BASICA', 'VERIFICADA_ALTA');

-- CreateEnum
CREATE TYPE "ViaIntake" AS ENUM ('AUTO_REPORTE', 'TERCERO');

-- CreateEnum
CREATE TYPE "BaseLicitud" AS ENUM ('CONSENTIMIENTO', 'INTERES_VITAL');

-- CreateEnum
CREATE TYPE "CanalReporte" AS ENUM ('WEB', 'WHATSAPP', 'SMS');

-- CreateEnum
CREATE TYPE "EstadoVerificacion" AS ENUM ('NO_VERIFICADO', 'VERIFICADO', 'DISPUTADO');

-- CreateEnum
CREATE TYPE "NivelPrioridad" AS ENUM ('CRITICO', 'ALTO', 'MEDIO', 'INFORMATIVO');

-- CreateEnum
CREATE TYPE "CategoriaNecesidad" AS ENUM ('RESCATE_BUSQUEDA', 'MEDICO', 'AGUA_POTABLE', 'ALIMENTOS', 'REFUGIO', 'HIGIENE', 'COMUNICACION', 'OTROS');

-- CreateEnum
CREATE TYPE "EstadoItem" AS ENUM ('NUEVO', 'ASIGNADO', 'EN_PROGRESO', 'RESUELTO', 'DUPLICADO', 'FUERA_ALCANCE', 'HECHO_POR_OTROS', 'NO_COMPLETADO', 'YA_NO_NECESARIO');

-- CreateEnum
CREATE TYPE "NivelUrgencia" AS ENUM ('CRITICO_VIDA', 'URGENTE', 'MODERADO', 'INFORMATIVO');

-- CreateEnum
CREATE TYPE "FuenteTriage" AS ENUM ('IA', 'REGLAS');

-- CreateEnum
CREATE TYPE "ConfianzaTriage" AS ENUM ('BAJA', 'MEDIA', 'ALTA');

-- CreateEnum
CREATE TYPE "ReclamantePor" AS ENUM ('ORGANIZACION', 'VOLUNTARIO');

-- CreateEnum
CREATE TYPE "EstadoReclamo" AS ENUM ('ACTIVO', 'LIBERADO', 'COMPLETADO');

-- CreateEnum
CREATE TYPE "TipoRevelacion" AS ENUM ('MEDIADO', 'DIRECTO');

-- CreateTable
CREATE TABLE "departamento" (
    "codDane" CHAR(2) NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "departamento_pkey" PRIMARY KEY ("codDane")
);

-- CreateTable
CREATE TABLE "municipio" (
    "codDane" CHAR(5) NOT NULL,
    "codDepto" CHAR(2) NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoMunicipio" NOT NULL DEFAULT 'MUNICIPIO',
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,

    CONSTRAINT "municipio_pkey" PRIMARY KEY ("codDane")
);

-- CreateTable
CREATE TABLE "incidente" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoIncidente" NOT NULL,
    "fase" "FaseIncidente" NOT NULL DEFAULT 'AGUDA',
    "descripcion" TEXT,
    "iniciadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cerradoEn" TIMESTAMP(3),

    CONSTRAINT "incidente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "nombre" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "passwordHash" TEXT,
    "rol" "Rol" NOT NULL DEFAULT 'PUBLICO',
    "telefono" TEXT,
    "telefonoVerificadoEn" TIMESTAMP(3),
    "organizacionId" UUID,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" UUID NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_token" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "organizacion" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivelVerificacion" "NivelVerificacionOrg" NOT NULL DEFAULT 'NO_VERIFICADA',
    "acuerdoDatosAceptadoEn" TIMESTAMP(3),
    "contactoEmail" TEXT,
    "zonaCoberturaCodMpio" TEXT[],
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oferta_ayuda" (
    "id" UUID NOT NULL,
    "organizacionId" UUID,
    "categorias" "CategoriaNecesidad"[],
    "descripcion" TEXT NOT NULL,
    "zonaCodMpio" TEXT[],
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "creadaEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oferta_ayuda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "caso" (
    "id" UUID NOT NULL,
    "incidenteId" UUID NOT NULL,
    "codMpio" CHAR(5) NOT NULL,
    "geoCoarse" TEXT,
    "viaIntake" "ViaIntake" NOT NULL,
    "baseLicitud" "BaseLicitud" NOT NULL,
    "canal" "CanalReporte" NOT NULL DEFAULT 'WEB',
    "estadoVerificacion" "EstadoVerificacion" NOT NULL DEFAULT 'NO_VERIFICADO',
    "prioridad" INTEGER NOT NULL DEFAULT 0,
    "prioridadNivel" "NivelPrioridad" NOT NULL DEFAULT 'INFORMATIVO',
    "resumenPublico" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3),
    "caducaEn" TIMESTAMP(3),
    "caducaPiiAt" TIMESTAMP(3),
    "piiPurgadoEn" TIMESTAMP(3),
    "verificadoPorId" UUID,

    CONSTRAINT "caso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "caso_contacto" (
    "casoId" UUID NOT NULL,
    "nombre" TEXT,
    "telefono" TEXT,
    "direccionExacta" TEXT,
    "latExacta" DOUBLE PRECISION,
    "lngExacta" DOUBLE PRECISION,
    "textoOriginal" TEXT,
    "notasPrivadas" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "caso_contacto_pkey" PRIMARY KEY ("casoId")
);

-- CreateTable
CREATE TABLE "consentimiento" (
    "casoId" UUID NOT NULL,
    "finalidad" TEXT NOT NULL,
    "politicaVersion" TEXT NOT NULL,
    "otorgadoEn" TIMESTAMP(3),
    "revocadoEn" TIMESTAMP(3),
    "expiraEn" TIMESTAMP(3),

    CONSTRAINT "consentimiento_pkey" PRIMARY KEY ("casoId")
);

-- CreateTable
CREATE TABLE "item_de_ayuda" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "categoria" "CategoriaNecesidad" NOT NULL,
    "categoriasSecundarias" "CategoriaNecesidad"[],
    "estado" "EstadoItem" NOT NULL DEFAULT 'NUEVO',
    "urgencia" "NivelUrgencia" NOT NULL DEFAULT 'MODERADO',
    "numeroPersonas" INTEGER,
    "descripcion" TEXT,
    "fuenteTriage" "FuenteTriage" NOT NULL DEFAULT 'IA',
    "confianzaTriage" "ConfianzaTriage" NOT NULL DEFAULT 'MEDIA',
    "flagNinos" BOOLEAN NOT NULL DEFAULT false,
    "flagAdultosMayores" BOOLEAN NOT NULL DEFAULT false,
    "flagDiscapacidad" BOOLEAN NOT NULL DEFAULT false,
    "flagEmbarazadas" BOOLEAN NOT NULL DEFAULT false,
    "flagHeridos" BOOLEAN NOT NULL DEFAULT false,
    "flagAtrapados" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3),
    "caducaEn" TIMESTAMP(3),

    CONSTRAINT "item_de_ayuda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reclamo" (
    "id" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "reclamantePor" "ReclamantePor" NOT NULL,
    "organizacionId" UUID,
    "usuarioId" UUID,
    "estado" "EstadoReclamo" NOT NULL DEFAULT 'ACTIVO',
    "revelaPii" BOOLEAN NOT NULL DEFAULT false,
    "reclamadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "liberadoEn" TIMESTAMP(3),
    "notasLiberacion" TEXT,
    "completadoEn" TIMESTAMP(3),

    CONSTRAINT "reclamo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revelacion_contacto" (
    "id" UUID NOT NULL,
    "casoId" UUID NOT NULL,
    "reclamoId" UUID,
    "usuarioId" UUID NOT NULL,
    "organizacionId" UUID,
    "tipoRevelacion" "TipoRevelacion" NOT NULL,
    "ip" TEXT,
    "reveladoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "revelacion_contacto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "zona_vulnerabilidad" (
    "id" UUID NOT NULL,
    "incidenteId" UUID NOT NULL,
    "codMpio" CHAR(5) NOT NULL,
    "faseCalculo" "FaseIncidente" NOT NULL,
    "indice" DOUBLE PRECISION NOT NULL,
    "capas" JSONB NOT NULL,
    "pesos" JSONB NOT NULL,
    "calculadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "zona_vulnerabilidad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_key" (
    "key" TEXT NOT NULL,
    "response" JSONB,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_key_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "municipio_codDepto_idx" ON "municipio"("codDepto");

-- CreateIndex
CREATE INDEX "municipio_nombre_idx" ON "municipio"("nombre");

-- CreateIndex
CREATE INDEX "incidente_fase_idx" ON "incidente"("fase");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE INDEX "usuario_organizacionId_idx" ON "usuario"("organizacionId");

-- CreateIndex
CREATE INDEX "usuario_rol_idx" ON "usuario"("rol");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "account_provider_providerAccountId_key" ON "account"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "session_sessionToken_key" ON "session"("sessionToken");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "verification_token_token_key" ON "verification_token"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_token_identifier_token_key" ON "verification_token"("identifier", "token");

-- CreateIndex
CREATE INDEX "organizacion_nivelVerificacion_idx" ON "organizacion"("nivelVerificacion");

-- CreateIndex
CREATE INDEX "oferta_ayuda_organizacionId_idx" ON "oferta_ayuda"("organizacionId");

-- CreateIndex
CREATE INDEX "caso_incidenteId_idx" ON "caso"("incidenteId");

-- CreateIndex
CREATE INDEX "caso_codMpio_idx" ON "caso"("codMpio");

-- CreateIndex
CREATE INDEX "caso_estadoVerificacion_idx" ON "caso"("estadoVerificacion");

-- CreateIndex
CREATE INDEX "caso_incidenteId_prioridad_idx" ON "caso"("incidenteId", "prioridad" DESC);

-- CreateIndex
CREATE INDEX "caso_caducaPiiAt_idx" ON "caso"("caducaPiiAt");

-- CreateIndex
CREATE INDEX "item_de_ayuda_casoId_idx" ON "item_de_ayuda"("casoId");

-- CreateIndex
CREATE INDEX "item_de_ayuda_estado_idx" ON "item_de_ayuda"("estado");

-- CreateIndex
CREATE INDEX "item_de_ayuda_categoria_idx" ON "item_de_ayuda"("categoria");

-- CreateIndex
CREATE INDEX "item_de_ayuda_urgencia_idx" ON "item_de_ayuda"("urgencia");

-- CreateIndex
CREATE INDEX "reclamo_itemId_idx" ON "reclamo"("itemId");

-- CreateIndex
CREATE INDEX "reclamo_organizacionId_idx" ON "reclamo"("organizacionId");

-- CreateIndex
CREATE INDEX "reclamo_estado_idx" ON "reclamo"("estado");

-- CreateIndex
CREATE INDEX "revelacion_contacto_casoId_idx" ON "revelacion_contacto"("casoId");

-- CreateIndex
CREATE INDEX "revelacion_contacto_usuarioId_reveladoEn_idx" ON "revelacion_contacto"("usuarioId", "reveladoEn");

-- CreateIndex
CREATE INDEX "revelacion_contacto_organizacionId_reveladoEn_idx" ON "revelacion_contacto"("organizacionId", "reveladoEn");

-- CreateIndex
CREATE INDEX "zona_vulnerabilidad_incidenteId_indice_idx" ON "zona_vulnerabilidad"("incidenteId", "indice" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "zona_vulnerabilidad_incidenteId_codMpio_key" ON "zona_vulnerabilidad"("incidenteId", "codMpio");

-- AddForeignKey
ALTER TABLE "municipio" ADD CONSTRAINT "municipio_codDepto_fkey" FOREIGN KEY ("codDepto") REFERENCES "departamento"("codDane") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oferta_ayuda" ADD CONSTRAINT "oferta_ayuda_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caso" ADD CONSTRAINT "caso_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "incidente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caso" ADD CONSTRAINT "caso_codMpio_fkey" FOREIGN KEY ("codMpio") REFERENCES "municipio"("codDane") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caso" ADD CONSTRAINT "caso_verificadoPorId_fkey" FOREIGN KEY ("verificadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "caso_contacto" ADD CONSTRAINT "caso_contacto_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "caso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consentimiento" ADD CONSTRAINT "consentimiento_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "caso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_de_ayuda" ADD CONSTRAINT "item_de_ayuda_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "caso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reclamo" ADD CONSTRAINT "reclamo_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "item_de_ayuda"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reclamo" ADD CONSTRAINT "reclamo_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reclamo" ADD CONSTRAINT "reclamo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revelacion_contacto" ADD CONSTRAINT "revelacion_contacto_casoId_fkey" FOREIGN KEY ("casoId") REFERENCES "caso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revelacion_contacto" ADD CONSTRAINT "revelacion_contacto_reclamoId_fkey" FOREIGN KEY ("reclamoId") REFERENCES "reclamo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revelacion_contacto" ADD CONSTRAINT "revelacion_contacto_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revelacion_contacto" ADD CONSTRAINT "revelacion_contacto_organizacionId_fkey" FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "zona_vulnerabilidad" ADD CONSTRAINT "zona_vulnerabilidad_incidenteId_fkey" FOREIGN KEY ("incidenteId") REFERENCES "incidente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "zona_vulnerabilidad" ADD CONSTRAINT "zona_vulnerabilidad_codMpio_fkey" FOREIGN KEY ("codMpio") REFERENCES "municipio"("codDane") ON DELETE RESTRICT ON UPDATE CASCADE;

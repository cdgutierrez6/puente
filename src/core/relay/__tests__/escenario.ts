import { PrismaClient } from "@prisma/client";

/**
 * Escenario compartido por los tests de integración del relay: dos orgs aprobadas con un usuario
 * cada una, un coordinador sin org y un voluntario sin org. Cada llamada a `crearEscenario` usa
 * su propio departamento/municipio para no pisarse con otros archivos (la BD es compartida).
 */
export async function crearEscenario(prisma: PrismaClient, depto: string) {
  const mpio = `${depto}001`;
  const incidentes: string[] = [];
  await prisma.departamento.upsert({ where: { codDane: depto }, create: { codDane: depto, nombre: `ZZ-${depto}` }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: mpio },
    create: { codDane: mpio, codDepto: depto, nombre: `TEST ${depto}`, tipo: "MUNICIPIO" },
    update: {},
  });
  const orgA = await prisma.organizacion.create({ data: { nombre: `Org A ${depto}`, nivelVerificacion: "BASICA" } });
  const orgB = await prisma.organizacion.create({ data: { nombre: `Org B ${depto}`, nivelVerificacion: "BASICA" } });
  const userA = await prisma.user.create({ data: { nombre: "UserA", rol: "VOLUNTARIO", organizacionId: orgA.id } });
  const userB = await prisma.user.create({ data: { nombre: "UserB", rol: "VOLUNTARIO", organizacionId: orgB.id } });
  const coordinador = await prisma.user.create({ data: { nombre: "Coord", rol: "COORDINADOR" } });
  const sinOrg = await prisma.user.create({ data: { nombre: "SinOrg", rol: "VOLUNTARIO" } });

  /** Caso AUTO_REPORTE con un reclamo ACTIVO de `orgId` y una sesión de relay ABIERTA. */
  async function crearHilo(orgId: string, opciones: { mensajes?: number } = {}) {
    const inc = await prisma.incidente.create({
      data: { nombre: `esc ${Math.random()}`, tipo: "OTRO", fase: "AGUDA", esSimulacro: false },
    });
    incidentes.push(inc.id);
    const caso = await prisma.caso.create({
      data: {
        incidenteId: inc.id,
        codMpio: mpio,
        viaIntake: "AUTO_REPORTE",
        baseLicitud: "CONSENTIMIENTO",
        contacto: { create: { telefono: "3001230000", textoOriginal: "ayuda" } },
        consentimiento: { create: { finalidad: "coordinar", politicaVersion: "v1", otorgadoEn: new Date() } },
        items: { create: [{ categoria: "RESCATE_BUSQUEDA", urgencia: "CRITICO_VIDA", estado: "ASIGNADO" }] },
      },
      include: { items: true },
    });
    const reclamo = await prisma.reclamo.create({
      data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
    });
    const sesion = await prisma.relaySession.create({
      data: {
        reclamoId: reclamo.id,
        casoId: caso.id,
        organizacionId: orgId,
        canal: "WEB",
        estado: "ABIERTA",
        expiraEn: new Date(Date.now() + 7 * 86_400_000),
      },
    });
    for (let i = 0; i < (opciones.mensajes ?? 0); i++) {
      await prisma.relayMessage.create({ data: { sessionId: sesion.id, emisor: "ORG", cuerpo: `m${i}`, estadoEntrega: "ENTREGADO" } });
    }
    return { incidenteId: inc.id, casoId: caso.id, itemId: caso.items[0].id, reclamoId: reclamo.id, sesionId: sesion.id };
  }

  async function limpiar() {
    await prisma.caso.deleteMany({ where: { incidenteId: { in: incidentes } } });
    await prisma.incidente.deleteMany({ where: { id: { in: incidentes } } });
    await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id, coordinador.id, sinOrg.id] } } });
    await prisma.organizacion.deleteMany({ where: { id: { in: [orgA.id, orgB.id] } } });
    await prisma.municipio.delete({ where: { codDane: mpio } }).catch(() => {});
    await prisma.departamento.delete({ where: { codDane: depto } }).catch(() => {});
  }

  return { orgA, orgB, userA, userB, coordinador, sinOrg, crearHilo, limpiar };
}

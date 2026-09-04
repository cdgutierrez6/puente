import { prisma } from "@/lib/db";

/**
 * Aviso de SIMULACRO. Si el incidente activo es un ejercicio/DEMO (sin evento real detrás),
 * lo rotula claramente para NO presentar una respuesta ficticia como una emergencia real
 * (do-no-harm: evitar falsas alarmas y pánico). No renderiza nada si el incidente es real.
 */
export async function SimulacroBanner() {
  const incidente = await prisma.incidente.findFirst({
    where: { fase: { not: "CERRADO" } },
    orderBy: { iniciadoEn: "desc" },
    select: { esSimulacro: true, nombre: true },
  });
  if (!incidente?.esSimulacro) return null;

  return (
    <div className="bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950">
      ⚠️ SIMULACRO / DEMOSTRACIÓN — «{incidente.nombre}». Los casos y el mapa son datos de prueba,
      no una emergencia real.
    </div>
  );
}

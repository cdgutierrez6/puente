"use server";

import { revalidatePath } from "next/cache";
import type { ResultadoAccion } from "@/app/panel/acciones";
import { restablecerDemo } from "@/core/demo/sembrar";
import { computarIndicesZona } from "@/core/zones/computo";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { log } from "@/lib/log";
import { esModoDemo } from "@/lib/modo";
import { hashearPassword } from "@/lib/password";
import { consumirLimite } from "@/lib/ratelimit";
import { sesionVigente } from "@/lib/usuario-vigente";
import { ejecutarReinicioDemo } from "./reinicio-demo";

/** Un reinicio cada 5 minutos por despliegue: el demo es una sola base compartida por todos los visitantes. */
const LIMITE_REINICIO = { maximo: 1, ventanaMs: 5 * 60_000 };

/** "Reiniciar demo": borra los casos (incluidos los que dejaron los visitantes) y vuelve a sembrar los de ejemplo. */
export async function reiniciarDemoAccion(): Promise<ResultadoAccion> {
  const r = await ejecutarReinicioDemo({
    esModoDemo,
    usuario: sesionVigente,
    hayCupo: async () =>
      (
        await consumirLimite({
          ...LIMITE_REINICIO,
          clave: "demo:reinicio",
          alFallar: "cerrar",
          ambito: "demo-reinicio",
        })
      ).permitido,
    passwordDemo: () => getServerEnv().DEMO_COORD_PASSWORD,
    restablecer: async (password) => {
      await restablecerDemo(prisma, {
        passwordHash: await hashearPassword(password),
        calcularZonas: (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId),
      });
    },
    alFallar: (err) => log.error("demo.reinicio_fallo", { err }),
  });
  if (r.ok) revalidatePath("/panel");
  return r;
}

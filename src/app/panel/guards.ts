import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { esPrivilegiado } from "@/core/organizaciones/permisos";

/**
 * Guard de páginas de COORDINACIÓN (Server Components): sólo COORDINADOR/ADMIN.
 * Falla CERRADO — cualquier otro rol (incl. VOLUNTARIO de una org pendiente) va a /panel.
 * Fuente ÚNICA de la regla: una página nueva de coordinación llama a esto y no puede olvidar el
 * chequeo (el bug recurrente era arreglar la instancia y no la clase). Defensa en profundidad
 * sobre el guard de rango del layout de /panel.
 */
export async function requerirCoordinacion() {
  const session = await auth();
  if (!session?.user || !esPrivilegiado(session.user.rol)) redirect("/panel");
  return session.user;
}

import { redirect } from "next/navigation";
import { sesionVigente, type UsuarioVigente } from "@/lib/usuario-vigente";
import { esPrivilegiado } from "@/core/organizaciones/permisos";

/**
 * Guard de páginas de COORDINACIÓN (Server Components): sólo COORDINADOR/ADMIN.
 * Falla CERRADO — cualquier otro rol (incl. VOLUNTARIO de una org pendiente) va a /panel.
 * Fuente ÚNICA de la regla: una página nueva de coordinación llama a esto y no puede olvidar el
 * chequeo (el bug recurrente era arreglar la instancia y no la clase). Defensa en profundidad
 * sobre el guard de rango del layout de /panel.
 *
 * El rol sale de la BD (`sesionVigente`), no del JWT: un coordinador degradado o suspendido con
 * token aún vivo no debe seguir viendo organizaciones ni sugerencias. Lo impone el invariante
 * `src/test/invariantes/sesion-panel.test.ts`.
 */
export async function requerirCoordinacion(): Promise<UsuarioVigente> {
  const usuario = await sesionVigente();
  if (!usuario || !esPrivilegiado(usuario.rol)) redirect("/panel");
  return usuario;
}

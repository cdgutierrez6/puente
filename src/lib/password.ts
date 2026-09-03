import { hash, verify } from "@node-rs/argon2";

/**
 * Hashing de contraseñas con argon2id (prebuilt, sin compilación nativa).
 * Parámetros por defecto de @node-rs/argon2 (argon2id, memoria/tiempo razonables).
 */
export async function hashearPassword(plano: string): Promise<string> {
  return hash(plano);
}

export async function verificarPassword(hashGuardado: string, plano: string): Promise<boolean> {
  try {
    return await verify(hashGuardado, plano);
  } catch {
    // Un hash corrupto o formato inválido no debe filtrar detalle; se trata como no-coincidencia.
    return false;
  }
}

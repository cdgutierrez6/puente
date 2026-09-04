import type { CanalRelay } from "@/core/relay/contract";

/**
 * Canal WEB del relay: entrega por PULL. El mensaje persistido YA está disponible para que la otra
 * parte lo lea (la org en su panel; la víctima por su token de seguimiento). No toca ningún
 * proveedor → esExterno=false: funciona sin credenciales y es seguro en SIMULACRO. entregar() es no-op.
 */
export const canalRelayWeb: CanalRelay = {
  canal: "WEB",
  esExterno: false,
  async entregar() {
    return { estado: "ENTREGADO" };
  },
};

import type { Rol } from "@prisma/client";
import { vi } from "vitest";

/**
 * Helper de tests para rutas protegidas con `operadorVigente`.
 *
 * Esas rutas leen el JWT (`auth()`) SOLO para saber quién es, y el rol/suspensión de la BD. Para
 * que los tests ejerciten el guard REAL (no un mock del guard), se simulan las dos fuentes:
 * `auth` y `prisma.user.findUnique`. `sesionComo` las deja coherentes entre sí; para probar que la
 * BD manda sobre el JWT, usa `estadoEnBd` y deja que difieran.
 */

type SesionJwt = { user?: { id?: string; rol?: string; organizacionId?: string | null } } | null;
type Mock = ReturnType<typeof vi.fn>;

export interface FilaUsuario {
  id: string;
  rol: Rol;
  organizacionId: string | null;
  suspendidoEn: Date | null;
}

export function crearSesionPanel(authMock: Mock, findUniqueMock: Mock) {
  /** JWT y BD coherentes: lo que dice el token es lo vigente. */
  function sesionComo(sesion: SesionJwt) {
    authMock.mockResolvedValue(sesion);
    const u = sesion?.user;
    findUniqueMock.mockResolvedValue(
      u?.id
        ? ({ id: u.id, rol: u.rol, organizacionId: u.organizacionId ?? null, suspendidoEn: null } satisfies Omit<FilaUsuario, "rol"> & {
            rol: string | undefined;
          })
        : null,
    );
  }
  /** Lo que la BD dice HOY, sin importar lo que lleve el JWT (suspensión, degradación, borrado). */
  function estadoEnBd(fila: FilaUsuario | null) {
    findUniqueMock.mockResolvedValue(fila);
  }
  return { sesionComo, estadoEnBd };
}

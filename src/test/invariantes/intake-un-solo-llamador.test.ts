// La activación de las solicitudes ficticias y sus topes diarios viven en la ruta, no en
// `registrarSolicitud`: un segundo llamador se los saltaría. Si necesitas uno, muévelos antes.
import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "./repo";

describe("registrarSolicitud", () => {
  it("solo la llama la ruta POST /api/solicitudes", () => {
    const llamadores = listarArchivos(join(RAIZ, "src"), (r) => /\.(ts|tsx)$/.test(r) && !/__tests__|\.test\./.test(r))
      .filter((r) => /import[^;]*\bregistrarSolicitud\b/.test(leer(r)))
      .map(aRutaRelativa);
    expect(llamadores).toEqual(["src/app/api/solicitudes/route.ts"]);
  });
});

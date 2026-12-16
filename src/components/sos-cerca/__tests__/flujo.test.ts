import { describe, expect, it } from "vitest";
import {
  ID_CUANDO_LLEGUEN,
  ID_NO_SACARLA,
  ID_PRIMERO_TU_SEGURIDAD,
  PASOS_DE_AYUDA,
  personasParaSms,
  reducirPaso,
  repartirConsejos,
  type Accion,
  type Paso,
} from "../flujo";
import { armarGuionRemoto, DATOS_REMOTO_VACIOS } from "../guion-remoto";
import type { ConsejoMostrable } from "@/content/guias/resolver";

const aplicar = (inicio: Paso, ...acciones: Accion[]) => acciones.reduce(reducirPaso, inicio);

describe("flujo /sos/cerca: B0 detiene el flujo", () => {
  it("B0 con «sí hay peligro» termina en 'alejate' y de ahí no se avanza a ningún paso de ayuda", () => {
    const enAlejate = aplicar("modo", { tipo: "elegir-modo", modo: "presente" }, { tipo: "responder-b0", hayPeligro: true });
    expect(enAlejate).toBe("alejate");
    for (const a of [{ tipo: "siguiente" }, { tipo: "anterior" }, { tipo: "responder-b0", hayPeligro: false }, { tipo: "elegir-modo", modo: "presente" }] as Accion[]) {
      expect(reducirPaso(enAlejate, a)).toBe("alejate");
    }
  });

  it("solo se puede salir de 'alejate' reiniciando, y se vuelve a la pregunta inicial", () => {
    expect(reducirPaso("alejate", { tipo: "reiniciar" })).toBe("modo");
  });

  it("ningún paso de ayuda se alcanza sin contestar B0 con «no hay peligro»", () => {
    for (const intento of [
      ["siguiente"],
      ["elegir-modo-presente", "siguiente"],
      ["elegir-modo-presente", "anterior", "siguiente"],
      ["elegir-modo-remoto", "siguiente"],
    ]) {
      const acciones: Accion[] = intento.map((t) =>
        t === "elegir-modo-presente" ? { tipo: "elegir-modo", modo: "presente" }
        : t === "elegir-modo-remoto" ? { tipo: "elegir-modo", modo: "remoto" }
        : ({ tipo: t } as Accion),
      );
      expect(PASOS_DE_AYUDA).not.toContain(aplicar("modo", ...acciones));
    }
  });

  it("«no hay peligro» abre B1 y se recorre B1 a B4 en orden", () => {
    expect(aplicar("modo", { tipo: "elegir-modo", modo: "presente" }, { tipo: "responder-b0", hayPeligro: false })).toBe("b1");
    const recorrido: Paso[] = ["b1"];
    let p: Paso = "b1";
    for (let i = 0; i < 5; i++) {
      p = reducirPaso(p, { tipo: "siguiente" });
      recorrido.push(p);
    }
    expect(recorrido).toEqual(["b1", "b2", "b3", "b4", "b4", "b4"]);
  });

  it("el modo remoto no pasa por B0 ni por los pasos de ayuda", () => {
    expect(aplicar("modo", { tipo: "elegir-modo", modo: "remoto" })).toBe("remoto");
    expect(reducirPaso("remoto", { tipo: "siguiente" })).toBe("remoto");
  });
});

const consejo = (id: string): ConsejoMostrable => ({
  id,
  prioridad: "VIDA",
  texto: id,
  idiomaServido: "es",
  avisos: [],
  etiquetaRevision: "x",
  provisional: false,
  revisionVencida: false,
  fuentes: [],
});

describe("repartirConsejos", () => {
  it("«no intentes sacarla» va primero en B2 y «cuando lleguen» solo en B4", () => {
    const r = repartirConsejos([
      consejo(ID_PRIMERO_TU_SEGURIDAD),
      consejo("otro.uno"),
      consejo(ID_NO_SACARLA),
      consejo(ID_CUANDO_LLEGUEN),
    ]);
    expect(r.mientrasLlega.map((c) => c.id)).toEqual([ID_NO_SACARLA, "otro.uno"]);
    expect(r.cuandoLleguen.map((c) => c.id)).toEqual([ID_CUANDO_LLEGUEN]);
  });

  it("sin consejos devuelve listas vacías (la pantalla dice «llama y pregunta»)", () => {
    expect(repartirConsejos([])).toEqual({ mientrasLlega: [], cuandoLleguen: [] });
  });
});

describe("personasParaSms", () => {
  it.each([
    ["3", 3],
    ["5+", "5+"],
    ["no-se", undefined],
    [undefined, undefined],
  ])("%s -> %s", (entrada, esperado) => expect(personasParaSms(entrada)).toBe(esperado));
});

describe("guion del familiar remoto", () => {
  it("lo primero que se dice es que quien llama NO está en el lugar", () => {
    expect(armarGuionRemoto(DATOS_REMOTO_VACIOS)[0]).toContain("Yo no estoy en el lugar");
  });

  it("lo que no se sabe se dice «No sé», nunca se inventa", () => {
    const g = armarGuionRemoto(DATOS_REMOTO_VACIOS).join("\n");
    expect(g).toContain("Lugar: No sé.");
    expect(g).toContain("Personas atrapadas: No sé.");
    expect(g).toContain("Heridos: No sé.");
  });

  it("usa los datos reales cuando los hay", () => {
    const g = armarGuionRemoto({
      referencia: "Calle de ejemplo, casa azul",
      municipio: "Municipio de ejemplo",
      personas: "2",
      heridos: "si",
      ultimoContacto: "ayer en la noche, por mensaje",
      telefonoPersona: "3000000000",
      telefonoMio: "3111111111",
    }).join("\n");
    expect(g).toContain("Calle de ejemplo, casa azul, Municipio de ejemplo");
    expect(g).toContain("Personas atrapadas: 2.");
    expect(g).toContain("Heridos: Sí.");
    expect(g).toContain("Su teléfono: 3000000000.");
  });
});

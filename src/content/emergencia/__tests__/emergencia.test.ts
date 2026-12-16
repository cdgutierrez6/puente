import { describe, it, expect } from "vitest";
import { LINEAS_EMERGENCIA } from "../../informacion";
import { extraerRegistrosMedia, numerosLiteralesDePatron } from "../../../../scripts/emergencia/extraer-libphonenumber";
import { NUMEROS_CO_VERIFICADOS_CRC, REGISTROS_EMERGENCIA } from "../registros";
import { AVISO_SIN_CERTEZA, registrosVencidos, resolverNumerosEmergencia } from "../resolver";
import { MESES_REVISION, RESPALDO_GLOBAL, type EmergencyNumberRecord } from "../tipos";

const fecha = /^\d{4}-\d{2}-\d{2}$/;
const co = REGISTROS_EMERGENCIA.find((r) => r.iso2 === "CO")!;
const registroBase = (over: Partial<EmergencyNumberRecord>): EmergencyNumberRecord => ({
  iso2: "XX",
  numeroPrincipal: "100",
  servicios: [{ tipo: "general", numero: "100", etiqueta: "x" }],
  confianza: "media",
  proximaRevision: "2027-06-15",
  ...over,
});

describe("contrato de los registros", () => {
  it("confianza alta exige fuentePrimariaUrl https y fechaConsulta", () => {
    for (const r of REGISTROS_EMERGENCIA.filter((x) => x.confianza === "alta")) {
      expect(r.fuentePrimariaUrl, r.iso2).toMatch(/^https:\/\//);
      expect(r.fechaConsulta, r.iso2).toMatch(fecha);
    }
  });

  it("el contrato detecta un registro alto sin fuente (el test puede fallar)", () => {
    const malo = registroBase({ confianza: "alta" });
    expect(malo.fuentePrimariaUrl && malo.fechaConsulta).toBeFalsy();
  });

  it("numeroPrincipal existe en servicios, iso2 es único y la revisión es a 6 meses de la consulta", () => {
    const vistos = new Set<string>();
    for (const r of REGISTROS_EMERGENCIA) {
      expect(r.servicios.map((s) => s.numero)).toContain(r.numeroPrincipal);
      expect(vistos.has(r.iso2)).toBe(false);
      vistos.add(r.iso2);
      expect(r.proximaRevision).toMatch(fecha);
      if (r.fechaConsulta) {
        const esperado = new Date(r.fechaConsulta);
        esperado.setUTCMonth(esperado.getUTCMonth() + MESES_REVISION);
        expect(r.proximaRevision).toBe(esperado.toISOString().slice(0, 10));
      }
    }
  });
});

describe("Colombia derivada de informacion.ts", () => {
  it("cada servicio de CO coincide en número y nombre con una línea de informacion.ts", () => {
    for (const s of co.servicios) {
      const linea = LINEAS_EMERGENCIA.find((l) => l.numero === s.numero);
      expect(linea, s.numero).toBeDefined();
      expect(s.etiqueta).toBe(linea!.nombre);
    }
  });

  it("incluye exactamente los verificados contra la CRC que informacion.ts muestra, con el 123 primero", () => {
    const esperados = LINEAS_EMERGENCIA.map((l) => l.numero).filter((n) => NUMEROS_CO_VERIFICADOS_CRC.includes(n));
    expect(co.servicios.map((s) => s.numero)).toEqual(esperados);
    expect(esperados).toEqual(["123", "119", "132", "144"]);
    expect(co.numeroPrincipal).toBe("123");
    expect(co.servicios[0].numero).toBe("123");
  });

  it("no incluye 112 ni 125 hasta que una persona los verifique (D13)", () => {
    const numeros = co.servicios.map((s) => s.numero);
    expect(numeros).not.toContain("112");
    expect(numeros).not.toContain("125");
  });
});

describe("resolverNumerosEmergencia", () => {
  it("CO confirmado: número local, sin respaldo", () => {
    const r = resolverNumerosEmergencia("co");
    expect(r.estado).toBe("confirmado");
    expect("respaldoGlobal" in r).toBe(false);
  });

  it("confianza baja o desconocida: bloque sin certeza con 112 y 911 y sin número local", () => {
    for (const confianza of ["baja", "desconocida"] as const) {
      const r = resolverNumerosEmergencia("XX", [registroBase({ confianza })]);
      expect(r).toEqual({ estado: "sin-certeza", aviso: AVISO_SIN_CERTEZA, respaldoGlobal: ["112", "911"] });
    }
  });

  it("país no registrado o desconocido: sin certeza con 112 y 911", () => {
    for (const pais of ["ZZ", null, undefined, ""]) {
      expect(resolverNumerosEmergencia(pais).estado).toBe("sin-certeza");
    }
    expect([...RESPALDO_GLOBAL]).toEqual(["112", "911"]);
  });

  it("confianza media: número local primero, con aviso y respaldo", () => {
    const r = resolverNumerosEmergencia("XX", [registroBase({ confianza: "media" })]);
    expect(r.estado).toBe("sin-curar");
    if (r.estado === "sin-curar") expect(r.respaldoGlobal).toEqual(["112", "911"]);
  });

  it("el aviso suele-funcionar no promete que 112/911 siempre conecten", () => {
    expect(AVISO_SIN_CERTEZA).toMatch(/suelen funcionar/);
    expect(AVISO_SIN_CERTEZA).not.toMatch(/siempre|garantiz|en camino|ayuda llega/i);
  });

  it("el país viene de la ubicación del evento: la función no admite idioma", () => {
    expect(resolverNumerosEmergencia.length).toBeLessThanOrEqual(2);
    expect(resolverNumerosEmergencia("CO")).toEqual(resolverNumerosEmergencia(" co "));
  });

  it("registrosVencidos detecta la revisión vencida", () => {
    expect(registrosVencidos("2027-06-14")).toEqual([]);
    expect(registrosVencidos("2027-06-15").map((r) => r.iso2)).toEqual(["CO"]);
  });
});

describe("siembra desde libphonenumber (pura)", () => {
  const xml = `<territories>
    <territory id="CO"><emergency><nationalNumberPattern>112|119|123|132|156</nationalNumberPattern></emergency></territory>
    <territory id="BR"><emergency><nationalNumberPattern>1(?:12|28)|911</nationalNumberPattern></emergency></territory>
    <territory id="AQ"><shortCode/></territory>
  </territories>`;

  it("solo toma números literales y marca confianza media", () => {
    expect(numerosLiteralesDePatron("1(?:12|28)|911")).toEqual(["911"]);
    const rs = extraerRegistrosMedia(xml, "2026-12-15", "2027-06-15", "https://x.test");
    expect(rs.map((r) => r.iso2)).toEqual(["CO", "BR"]);
    expect(rs.every((r) => r.confianza === "media")).toBe(true);
    expect(rs[0].servicios.map((s) => s.numero)).toEqual(["112", "119", "123", "132", "156"]);
  });
});

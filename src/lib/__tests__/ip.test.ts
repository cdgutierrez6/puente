import { describe, it, expect } from "vitest";
import { ipDe, IP_DESCONOCIDA } from "../ip";

const req = (headers: Record<string, string>) => new Request("http://localhost/", { headers });

describe("ipDe", () => {
  it("prefiere x-vercel-forwarded-for sobre x-real-ip y x-forwarded-for", () => {
    const r = req({
      "x-vercel-forwarded-for": "203.0.113.7",
      "x-real-ip": "198.51.100.1",
      "x-forwarded-for": "192.0.2.9",
    });
    expect(ipDe(r)).toBe("203.0.113.7");
  });

  it("usa x-real-ip si no hay header de Vercel", () => {
    expect(ipDe(req({ "x-real-ip": "198.51.100.1", "x-forwarded-for": "192.0.2.9" }))).toBe("198.51.100.1");
  });

  it("XFF multi-hop: un cliente no elige su clave (cuenta el hop más a la derecha)", () => {
    const a = ipDe(req({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" }));
    const b = ipDe(req({ "x-forwarded-for": "9.9.9.9, 8.8.8.8, 203.0.113.7" }));
    expect(a).toBe("203.0.113.7");
    expect(b).toBe("203.0.113.7");
  });

  it("descarta valores que no son IP (rotarlos no debe dar un contador nuevo)", () => {
    expect(ipDe(req({ "x-real-ip": "no-soy-una-ip-1" }))).toBe(IP_DESCONOCIDA);
    expect(ipDe(req({ "x-real-ip": "basura", "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
  });

  it("acepta IPv6", () => {
    expect(ipDe(req({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
  });

  it("sin headers devuelve IP_DESCONOCIDA", () => {
    expect(ipDe(req({}))).toBe(IP_DESCONOCIDA);
  });
});

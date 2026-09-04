import { describe, it, expect } from "vitest";
import { registroOrgSchema } from "../schema";

const base = {
  nombre: "Colectivo Prueba",
  contactoNombre: "Ana",
  email: "Org@Test.CO",
  password: "clave-segura-123",
  descripcion: "Podemos aportar agua y logística en la zona.",
  categorias: ["AGUA_POTABLE", "ALIMENTOS"],
  zonaCobertura: ["66001"],
  acuerdoDatos: true,
};

describe("registroOrgSchema", () => {
  it("acepta el caso feliz y normaliza el email (trim + minúsculas)", () => {
    const r = registroOrgSchema.safeParse({ ...base, email: "  Org@Test.CO " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("org@test.co");
  });

  it("aplica el default [] a zonaCobertura ausente (cobertura amplia)", () => {
    const sinZona: Record<string, unknown> = { ...base };
    delete sinZona.zonaCobertura;
    const r = registroOrgSchema.safeParse(sinZona);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.zonaCobertura).toEqual([]);
  });

  // Consentimiento Ley 1581: el literal(true) es el ÚNICO guardián server-side.
  it.each([[false], [undefined], ["true"]])("rechaza acuerdoDatos = %s", (valor) => {
    const r = registroOrgSchema.safeParse({ ...base, acuerdoDatos: valor });
    expect(r.success).toBe(false);
  });

  it("rechaza sin categorías y con más de 8", () => {
    expect(registroOrgSchema.safeParse({ ...base, categorias: [] }).success).toBe(false);
    const nueve = Array(9).fill("AGUA_POTABLE");
    expect(registroOrgSchema.safeParse({ ...base, categorias: nueve }).success).toBe(false);
  });

  it("rechaza códigos de municipio que no son 5 dígitos", () => {
    expect(registroOrgSchema.safeParse({ ...base, zonaCobertura: ["660"] }).success).toBe(false);
    expect(registroOrgSchema.safeParse({ ...base, zonaCobertura: ["abcde"] }).success).toBe(false);
  });

  it("rechaza contraseña corta y nombre corto", () => {
    expect(registroOrgSchema.safeParse({ ...base, password: "corta" }).success).toBe(false);
    expect(registroOrgSchema.safeParse({ ...base, nombre: "ab" }).success).toBe(false);
  });

  it("rechaza una categoría fuera del enum", () => {
    expect(registroOrgSchema.safeParse({ ...base, categorias: ["DINERO"] }).success).toBe(false);
  });
});

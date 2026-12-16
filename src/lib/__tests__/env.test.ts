import { afterEach, describe, expect, it, vi } from "vitest";
import { iaPermitida, validarEnv } from "../env";

const clave = (relleno: number, bytes = 32) => Buffer.alloc(bytes, relleno).toString("base64");
const PII_OK = JSON.stringify({ k1: clave(1), k2: clave(2) });

/** Entorno de producción mínimo y VÁLIDO en modo demo; cada test rompe UNA regla. */
const base = {
  NODE_ENV: "production",
  PUENTE_MODO: "demo", // en producción es obligatoria: sin default silencioso
  DATABASE_URL: "postgresql://u:p@ep-x-pooler.neon.tech/db?sslmode=require",
  AUTH_SECRET: "a".repeat(32),
};
/** Lo que piloto/produccion exigen además. */
const completo = {
  ...base,
  PUENTE_MODO: "produccion",
  DIRECT_URL: "postgresql://u:p@ep-x.neon.tech/db?sslmode=require",
  CRON_SECRET: "c".repeat(32),
  PII_ENC_KEYS: PII_OK,
  PII_ENC_ACTIVE_KID: "k1",
  TRIAGE_IA_AUTORIZADA: "false",
};

const sin = (env: Record<string, string>, ...claves: string[]) => {
  const copia = { ...env };
  for (const c of claves) delete copia[c];
  return copia;
};

describe("validarEnv: defaults y modo demo", () => {
  it("demo no exige PII_ENC_KEYS ni CRON_SECRET", () => {
    const env = validarEnv(base);
    expect(env.PUENTE_MODO).toBe("demo");
    expect(env.TRIAGE_IA_AUTORIZADA).toBe(false);
  });

  it.each(["development", "test"])("fuera de producción PUENTE_MODO ausente cae a demo (%s)", (nodeEnv) => {
    const env = validarEnv({ ...sin(base, "PUENTE_MODO"), NODE_ENV: nodeEnv, DATABASE_URL: "postgresql://u:p@localhost/db" });
    expect(env.PUENTE_MODO).toBe("demo");
  });

  it("en producción PUENTE_MODO ausente o vacío es ERROR (no hay demo silencioso)", () => {
    expect(() => validarEnv(sin(base, "PUENTE_MODO"))).toThrow(/PUENTE_MODO es obligatoria en producción/);
    expect(() => validarEnv({ ...base, PUENTE_MODO: "" })).toThrow(/PUENTE_MODO es obligatoria en producción/);
  });

  it("en desarrollo AUTH_SECRET vacío cae al default; en producción no", () => {
    const dev = validarEnv({ DATABASE_URL: base.DATABASE_URL, AUTH_SECRET: "" });
    expect(dev.AUTH_SECRET.length).toBeGreaterThanOrEqual(16);
    expect(() => validarEnv({ ...base, AUTH_SECRET: "" })).toThrow(/AUTH_SECRET/);
  });

  it("una variable vacía cuenta como ausente (opcionales en blanco de .env.example)", () => {
    expect(() => validarEnv({ ...base, ANTHROPIC_API_KEY: "", DIRECT_URL: "", CRON_SECRET: "" })).not.toThrow();
  });

  it("un entorno completo de produccion es válido", () => {
    expect(validarEnv(completo).PUENTE_MODO).toBe("produccion");
  });
});

describe("validarEnv: pooler de la BD en producción", () => {
  it.each([
    ["host -pooler de Neon", "postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/db?sslmode=require"],
    ["pgbouncer=true en otro proveedor", "postgresql://u:p@db.example.com:6543/db?pgbouncer=true"],
    ["pooler de Supabase", "postgresql://u:p@aws-0-us.pooler.supabase.com:6543/postgres"],
  ])("acepta: %s", (_n, url) => {
    expect(() => validarEnv({ ...base, DATABASE_URL: url })).not.toThrow();
  });

  it("no exige pooler fuera de producción (dev/CI de tests con Postgres local)", () => {
    expect(() => validarEnv({ ...base, NODE_ENV: "test", DATABASE_URL: "postgresql://u:p@localhost/db" })).not.toThrow();
  });

  it("el error de pooler no filtra la URL (usuario/contraseña)", () => {
    expect(() => validarEnv({ ...base, DATABASE_URL: "postgresql://admin:SuperClave123@ep-x.neon.tech/db" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("SuperClave123") }),
    );
  });
});

describe("validarEnv: matriz de reglas inválidas", () => {
  const casos: Array<[string, Record<string, string>, RegExp]> = [
    ["AUTH_SECRET de 31 caracteres en producción", { ...base, AUTH_SECRET: "a".repeat(31) }, /AUTH_SECRET/],
    ["AUTH_SECRET por defecto de desarrollo en producción", { ...base, AUTH_SECRET: "dev-secret-cambiar-en-produccion" }, /AUTH_SECRET/],
    ["AUTH_SECRET de 15 caracteres en desarrollo", { ...base, NODE_ENV: "development", AUTH_SECRET: "a".repeat(15) }, /AUTH_SECRET/],
    ["DATABASE_URL localhost en producción", { ...base, DATABASE_URL: "postgresql://u:p@localhost:5432/db" }, /DATABASE_URL.*localhost/],
    ["DATABASE_URL 127.0.0.1 en producción", { ...base, DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db" }, /DATABASE_URL.*localhost/],
    ["DATABASE_URL IPv6 loopback en producción", { ...base, DATABASE_URL: "postgresql://u:p@[::1]:5432/db" }, /DATABASE_URL.*localhost/],
    ["DIRECT_URL localhost en producción", { ...base, DIRECT_URL: "postgresql://u:p@localhost/db" }, /DIRECT_URL.*localhost/],
    ["DATABASE_URL no es URL", { ...base, DATABASE_URL: "no-es-url" }, /DATABASE_URL/],
    ["PUENTE_MODO desconocido", { ...base, PUENTE_MODO: "staging" }, /PUENTE_MODO/],
    ["DATABASE_URL directa (sin pooler) en producción", { ...base, DATABASE_URL: "postgresql://u:p@ep-x.neon.tech/db" }, /DATABASE_URL.*POOLED/],
    ["DATABASE_URL pgbouncer=false en producción", { ...base, DATABASE_URL: "postgresql://u:p@db.example.com/db?pgbouncer=false" }, /DATABASE_URL.*POOLED/],
    ["DIRECT_URL con -pooler en producción", { ...base, DIRECT_URL: "postgresql://u:p@ep-x-pooler.neon.tech/db" }, /DIRECT_URL.*DIRECTA/],
    ["DIRECT_URL con pgbouncer=true en producción", { ...base, DIRECT_URL: "postgresql://u:p@db.example.com/db?pgbouncer=true" }, /DIRECT_URL.*DIRECTA/],
    ["AUTH_URL no absoluta", { ...base, AUTH_URL: "/relativa" }, /AUTH_URL/],
    ["CRON_SECRET corto", { ...completo, CRON_SECRET: "corto" }, /CRON_SECRET/],
    ["TRIAGE_IA_AUTORIZADA ni true ni false", { ...completo, TRIAGE_IA_AUTORIZADA: "si" }, /TRIAGE_IA_AUTORIZADA/],
    ["DEMO_COORD_PASSWORD corta", { ...base, DEMO_COORD_PASSWORD: "corta" }, /DEMO_COORD_PASSWORD/],
    ["PII_ENC_KEYS no es JSON", { ...completo, PII_ENC_KEYS: "{no-json" }, /PII_ENC_KEYS.*JSON/],
    ["PII_ENC_KEYS es un array", { ...completo, PII_ENC_KEYS: "[]" }, /PII_ENC_KEYS/],
    ["PII_ENC_KEYS objeto vacío", { ...completo, PII_ENC_KEYS: "{}" }, /PII_ENC_KEYS/],
    ["clave de 16 bytes", { ...completo, PII_ENC_KEYS: JSON.stringify({ k1: clave(1, 16) }) }, /32 bytes/],
    ["clave de 33 bytes", { ...completo, PII_ENC_KEYS: JSON.stringify({ k1: clave(1, 33) }) }, /32 bytes/],
    ["clave que no es base64", { ...completo, PII_ENC_KEYS: JSON.stringify({ k1: "***no base64***" }) }, /32 bytes/],
    ["clave que no es string", { ...completo, PII_ENC_KEYS: JSON.stringify({ k1: 123 }) }, /32 bytes/],
    ["kid con punto (rompería el sobre)", { ...completo, PII_ENC_KEYS: JSON.stringify({ "k.1": clave(1) }), PII_ENC_ACTIVE_KID: "k.1" }, /kid/],
    ["falta PII_ENC_ACTIVE_KID", sin(completo, "PII_ENC_ACTIVE_KID"), /PII_ENC_ACTIVE_KID/],
    ["PII_ENC_ACTIVE_KID inexistente", { ...completo, PII_ENC_ACTIVE_KID: "k9" }, /PII_ENC_ACTIVE_KID/],
    ["claves mal formadas también en demo", { ...base, PII_ENC_KEYS: "{no-json" }, /PII_ENC_KEYS/],
  ];
  it.each(casos)("rechaza: %s", (_nombre, entorno, patron) => {
    expect(() => validarEnv(entorno)).toThrow(patron);
  });

  it.each(["piloto", "produccion"])("modo %s exige cada obligatoria por separado", (modo) => {
    for (const faltante of ["PII_ENC_KEYS", "PII_ENC_ACTIVE_KID", "CRON_SECRET", "DIRECT_URL", "TRIAGE_IA_AUTORIZADA"]) {
      const entorno = sin({ ...completo, PUENTE_MODO: modo }, faltante);
      // PII_ENC_ACTIVE_KID sin claves no es error por sí solo; el resto sí lo es.
      if (faltante === "PII_ENC_ACTIVE_KID") {
        expect(() => validarEnv(entorno), faltante).toThrow(/PII_ENC_ACTIVE_KID/);
      } else {
        expect(() => validarEnv(entorno), faltante).toThrow(new RegExp(`${faltante} es obligatoria`));
      }
    }
  });

  it("reporta todas las violaciones juntas y no filtra el valor del secreto", () => {
    const secretoDebil = "secreto-debil-visible";
    let mensaje = "";
    try {
      validarEnv({ ...base, AUTH_SECRET: secretoDebil, DATABASE_URL: "postgresql://u:p@localhost/db" });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toMatch(/AUTH_SECRET/);
    expect(mensaje).toMatch(/DATABASE_URL/);
    expect(mensaje).not.toContain(secretoDebil);
  });
});

describe("iaPermitida / tieneClaudeApi", () => {
  const conIa = { ...completo, ANTHROPIC_API_KEY: "sk-ant-test" };

  it("false en modo demo aunque exista ANTHROPIC_API_KEY y esté autorizada", () => {
    const env = validarEnv({ ...base, PUENTE_MODO: "demo", ANTHROPIC_API_KEY: "sk-ant-test", TRIAGE_IA_AUTORIZADA: "true" });
    expect(iaPermitida(env)).toBe(false);
  });

  it("false si TRIAGE_IA_AUTORIZADA != true aunque haya clave y modo real", () => {
    expect(iaPermitida(validarEnv({ ...conIa, TRIAGE_IA_AUTORIZADA: "false" }))).toBe(false);
  });

  it("false sin clave: producción sin ANTHROPIC_API_KEY arranca y degrada a reglas", () => {
    expect(iaPermitida(validarEnv({ ...completo, TRIAGE_IA_AUTORIZADA: "true" }))).toBe(false);
  });

  it("true solo con clave + modo real + autorización explícita", () => {
    expect(iaPermitida(validarEnv({ ...conIa, TRIAGE_IA_AUTORIZADA: "true" }))).toBe(true);
    expect(iaPermitida(validarEnv({ ...conIa, PUENTE_MODO: "piloto", TRIAGE_IA_AUTORIZADA: "true" }))).toBe(true);
  });
});

describe("tieneClaudeApi() sobre process.env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules(); // getServerEnv cachea: cada caso necesita un módulo limpio
  });

  it("devuelve false en demo aunque ANTHROPIC_API_KEY exista", async () => {
    vi.stubEnv("PUENTE_MODO", "demo");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    vi.stubEnv("TRIAGE_IA_AUTORIZADA", "true");
    vi.resetModules();
    const { tieneClaudeApi } = await import("../env");
    expect(tieneClaudeApi()).toBe(false);
  });

  it("devuelve false si TRIAGE_IA_AUTORIZADA no es true aunque haya clave", async () => {
    vi.stubEnv("PUENTE_MODO", "piloto");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    vi.stubEnv("TRIAGE_IA_AUTORIZADA", "false");
    vi.stubEnv("DIRECT_URL", "postgresql://u:p@host/db");
    vi.stubEnv("CRON_SECRET", "c".repeat(32));
    vi.stubEnv("PII_ENC_KEYS", PII_OK);
    vi.stubEnv("PII_ENC_ACTIVE_KID", "k1");
    vi.resetModules();
    const { tieneClaudeApi } = await import("../env");
    expect(tieneClaudeApi()).toBe(false);
  });
});

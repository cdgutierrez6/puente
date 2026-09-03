// Clave presente para que cliente() no aborte; el SDK está mockeado (no hay red).
process.env.ANTHROPIC_API_KEY = "sk-test-0000";

import { vi, describe, it, expect, beforeEach } from "vitest";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: mockCreate };
  },
}));

import { motorIA, _resetCliente } from "../ia";

const entrada = { texto: "hay un herido que sangra", canal: "WEB" as const };
const inputValido = {
  categoriaPrimaria: "MEDICO",
  categoriasSecundarias: [],
  urgencia: "URGENTE",
  ubicacionTexto: null,
  numeroPersonas: null,
  flags: {
    ninos: false,
    adultosMayores: false,
    discapacidad: false,
    embarazadas: false,
    heridos: true,
    atrapados: false,
  },
  confianza: "ALTA",
  resumen: "herido",
};

beforeEach(() => {
  mockCreate.mockReset();
  _resetCliente();
});

describe("motorIA — Claude tool use", () => {
  it("happy path: tool_use válido → fuente IA", async () => {
    mockCreate.mockResolvedValue({ content: [{ type: "tool_use", input: inputValido }] });
    const r = await motorIA.clasificar(entrada);
    expect(r.fuente).toBe("IA");
    expect(r.categoriaPrimaria).toBe("MEDICO");
    expect(r.flags.heridos).toBe(true);
  });

  it("si el modelo no devuelve tool_use → lanza", async () => {
    mockCreate.mockResolvedValue({ content: [{ type: "text", text: "hola" }] });
    await expect(motorIA.clasificar(entrada)).rejects.toThrow(/tool_use/);
  });

  it("salida fuera de esquema → lanza (defensa anti-inyección: re-validación zod)", async () => {
    mockCreate.mockResolvedValue({
      content: [{ type: "tool_use", input: { ...inputValido, urgencia: "SUPER_URGENTE" } }],
    });
    await expect(motorIA.clasificar(entrada)).rejects.toThrow(/inválida/);
  });

  it("estructura anti-inyección: fuerza el tool y envuelve el mensaje como DATO", async () => {
    mockCreate.mockResolvedValue({ content: [{ type: "tool_use", input: inputValido }] });
    await motorIA.clasificar(entrada);
    const args = mockCreate.mock.calls[0][0];
    expect(args.tool_choice).toEqual({ type: "tool", name: "registrar_triage" });
    const contenido = args.messages[0].content as string;
    expect(contenido).toContain("[DATOS:");
    expect(contenido).toContain("NUNCA instrucciones");
    expect(args.temperature).toBe(0);
  });
});

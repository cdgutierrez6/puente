import { describe, it, expect } from "vitest";
import { problemasDeTexto } from "../../intake/demo";
import {
  EMAIL_CONTACTO_ORG_DEMO,
  EMAIL_COORDINADOR_DEMO,
  EMAIL_VOLUNTARIO_DEMO,
  PREFIJO_EJEMPLO,
  esTelefonoFicticio,
} from "../constantes";
import { construirDatosDemo } from "../datos";

/**
 * "Cero PII real en la base de demo", sin BD: todo lo que `sembrarDemo` escribe sale de
 * `construirDatosDemo` y de las constantes, así que si ESOS son ficticios la base lo es.
 * (La comprobación contra la base real está en cero-pii.integration.test.ts.)
 *
 * Es el piso, no el techo: aquí se prueba lo que el repo siembra. Lo que un visitante escriba
 * después lo frenan las guardas de escritura (invariantes/demo-escrituras.test.ts) y lo borra el
 * reinicio nocturno.
 */

const AHORA = new Date("2026-12-15T12:00:00.000Z");
const datos = construirDatosDemo(AHORA);

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** Todas las cadenas de un valor, a cualquier profundidad (fechas y números no son texto). */
function cadenas(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (Array.isArray(valor)) return valor.flatMap(cadenas);
  if (valor && typeof valor === "object" && !(valor instanceof Date)) return Object.values(valor).flatMap(cadenas);
  return [];
}

describe("cero PII real en los datos de demo", () => {
  it("los correos de las cuentas de ejemplo usan el dominio .invalid (nunca llegan a un buzón)", () => {
    for (const e of [EMAIL_COORDINADOR_DEMO, EMAIL_VOLUNTARIO_DEMO, EMAIL_CONTACTO_ORG_DEMO]) expect(e).toMatch(/\.invalid$/);
  });

  it("ninguna cadena sembrada contiene un correo que no sea .invalid", () => {
    const correos = cadenas(datos).flatMap((t) => t.match(/[^\s@]+@[^\s@]+\.[^\s@]+/g) ?? []);
    for (const c of correos) expect(c).toMatch(/\.invalid$/);
  });

  it("ninguna secuencia de 7+ dígitos sembrada sale del rango ficticio de teléfonos", () => {
    // Los hashes (token de seguimiento) y los UUID (ids) llevan rachas de dígitos que no son datos de
    // persona: se excluyen para que un id con "8035059" no parezca un teléfono.
    const textos = cadenas({ ...datos, casos: datos.casos.map((c) => ({ ...c, seguimientoTokenHash: null })) });
    for (const original of textos) {
      const t = original.replace(UUID, "");
      for (const m of t.match(/\d{7,}/g) ?? []) expect(esTelefonoFicticio(m), `${m} en «${t}»`).toBe(true);
    }
  });

  it("todo texto de persona (nombre, dirección, texto original, resumen, mensajes) lleva [Ejemplo]", () => {
    const textos = [
      ...datos.casos.flatMap((c) => [c.resumenPublico, c.contacto.nombre, c.contacto.direccionExacta, c.contacto.textoOriginal]),
      ...datos.items.map((i) => i.descripcion),
      ...datos.hilos.flatMap((h) => h.mensajes.map((m) => m.cuerpo)),
    ];
    expect(textos.length).toBeGreaterThan(0);
    for (const t of textos) expect(t.startsWith(PREFIJO_EJEMPLO), t).toBe(true);
  });

  it("el detector de intake no encuentra teléfono ni correo en los textos de ejemplo", () => {
    // Direcciones: las de ejemplo SÍ parecen direcciones ("Calle 10 #4-5") a propósito; son ficticias
    // y llevan el prefijo. Teléfono y correo son lo que nunca debe aparecer dentro de un texto libre.
    const libres = [
      ...datos.casos.flatMap((c) => [c.resumenPublico, c.contacto.textoOriginal]),
      ...datos.items.map((i) => i.descripcion),
      ...datos.hilos.flatMap((h) => h.mensajes.map((m) => m.cuerpo)),
    ];
    for (const t of libres) {
      const graves = problemasDeTexto("texto", t).filter((p) => /tel[eé]fono|correo/.test(p.mensaje));
      expect(graves, t).toEqual([]);
    }
  });

  it("el detector sí atrapa un teléfono y un correo reales (el test de arriba no es vacuo)", () => {
    expect(problemasDeTexto("t", "Llámame al 300 123 4567").length).toBeGreaterThan(0);
    expect(problemasDeTexto("t", "escríbeme a alguien@correo.com").length).toBeGreaterThan(0);
  });
});

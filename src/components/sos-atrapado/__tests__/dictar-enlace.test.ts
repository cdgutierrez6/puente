import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { codificarFragmento } from "../datos-compartidos";
import { AVISO_DATOS_DEL_ENLACE, AVISO_DATOS_IGNORADOS, leerDatosDelEnlace } from "../PantallaDictar";

const VALIDO = { plusCode: "8FVC9G8F+6X", referencia: "Calle 45 # 23-10, piso 2", telefono: "3001234567" };

describe("leerDatosDelEnlace (enlace fabricado o ajeno)", () => {
  it("un enlace legítimo pasa completo y sin descartes", () => {
    const { datos, descartados } = leerDatosDelEnlace(codificarFragmento(VALIDO));
    expect(datos).toEqual(VALIDO);
    expect(descartados).toBe(0);
  });

  it("acepta teléfono internacional con +", () => {
    expect(leerDatosDelEnlace("#c=8FVC9G8F%2B6X&w=%2B573001234567").datos.telefono).toBe("+573001234567");
  });

  it.each([
    ["etiqueta script", "<script>alert(1)</script>"],
    ["etiqueta img con evento", "<img src=x onerror=alert(1)>"],
    ["enlace", "Visita https://malo.example"],
    ["dominio suelto", "ayuda en malo.com"],
    ["correo", "escribe a a@b.co"],
    ["mensaje con comillas y signos", 'Puente dice: "llama ya"!'],
    ["teléfono escondido en la dirección", "Llame al 3001234567"],
    ["teléfono con espacios en la dirección", "Llame 300 123 45 67"],
  ])("descarta una referencia con %s", (_n, texto) => {
    const { datos, descartados } = leerDatosDelEnlace(`#c=8FVC9G8F%2B6X&d=${encodeURIComponent(texto)}`);
    expect(datos.referencia).toBeUndefined();
    expect(datos.plusCode).toBe("8FVC9G8F+6X");
    expect(descartados).toBe(1);
  });

  it("descarta una referencia larga (más de 80 caracteres)", () => {
    const { datos } = leerDatosDelEnlace(`#c=8FVC9G8F%2B6X&d=${"a".repeat(100)}`);
    expect(datos.referencia).toBeUndefined();
  });

  it("un fragmento enorme se ignora entero", () => {
    const { datos, descartados } = leerDatosDelEnlace(`#c=8FVC9G8F%2B6X&d=${"a".repeat(5000)}`);
    expect(datos).toEqual({});
    expect(descartados).toBe(1);
  });

  it.each(["123", "3001", "1234567890123456789", "abc"])("descarta el teléfono falso o corto %s", (w) => {
    const { datos } = leerDatosDelEnlace(`#c=8FVC9G8F%2B6X&w=${w}`);
    expect(datos.telefono).toBeUndefined();
  });

  it("un Plus Code falso y chips inventados no pasan", () => {
    const { datos } = leerDatosDelEnlace("#c=%3Cscript%3E&n=<b>&h=ok&g=<i>");
    expect(datos).toEqual({});
  });

  it("nada de lo descartado llega a la pantalla: solo salen claves conocidas", () => {
    const { datos } = leerDatosDelEnlace("#x=<script>&c=8FVC9G8F%2B6X&evil=1");
    expect(Object.keys(datos)).toEqual(["plusCode"]);
  });
});

describe("textos del enlace", () => {
  it("dicen que los datos no son de Puente y no tienen jerga ni promesas", () => {
    expect(AVISO_DATOS_DEL_ENLACE).toContain("no son de Puente");
    for (const t of [AVISO_DATOS_DEL_ENLACE, AVISO_DATOS_IGNORADOS]) {
      expect(encontrarJerga(t), t).toEqual([]);
      expect(t).not.toMatch(/enviado|recibimos|a salvo|llegar[áa]|patrocin|donar|sponsor/i);
    }
  });
});

describe("borrado del fragmento del historial", () => {
  const fuente = readFileSync(join(process.cwd(), "src/components/sos-atrapado/PantallaDictar.tsx"), "utf8");

  it("la pantalla llama a history.replaceState tras leer el fragmento", () => {
    expect(fuente).toContain("window.history.replaceState");
  });

  it("no usa almacenamiento del navegador (promete no guardar nada)", () => {
    expect(fuente).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
  });
});

import { describe, it, expect } from "vitest";
import { filtrarOpciones } from "../filtro";
import { MAX_SUGERENCIAS_LUGAR, UMBRAL_SELECT_NATIVO, modoSelector } from "../modo";
import { alPulsarTecla, type EstadoLista } from "../teclado";
import type { OpcionLugar } from "../tipos";

const op = (codigo: string, nombre: string, detalle?: string): OpcionLugar => ({ codigo, nombre, detalle });

describe("filtrarOpciones (tildes y orden)", () => {
  const lista = [
    op("1", "Bogotá, D.C."),
    op("2", "Medellín", "Antioquia"),
    op("3", "San José del Guaviare", "Guaviare"),
    op("4", "Nariño", "Nariño"),
    op("5", "Cúcuta", "Norte de Santander"),
    op("6", "Ibagué", "Tolima"),
  ];
  const nombres = (q: string) => filtrarOpciones(lista, q).map((o) => o.nombre);

  it("encuentra sin escribir la tilde y sin importar mayúsculas", () => {
    expect(nombres("bogota")).toEqual(["Bogotá, D.C."]);
    expect(nombres("MEDELLIN")).toEqual(["Medellín"]);
    expect(nombres("cucuta")).toEqual(["Cúcuta"]);
  });
  it("encuentra escribiendo la tilde aunque el dato la lleve", () => {
    expect(nombres("Ibagué")).toEqual(["Ibagué"]);
    expect(nombres("nariño")).toContain("Nariño");
  });
  it("trata la ñ como letra distinta de la n solo si se escribe ñ (se normaliza como el combobox v1)", () => {
    // normalizarBusqueda quita diacríticos: "nariño" y "narino" son lo mismo para quien escribe con una mano.
    expect(nombres("narino")).toContain("Nariño");
  });
  it("encuentra por palabra interna antes que por contenido", () => {
    expect(nombres("jose")).toEqual(["San José del Guaviare"]);
  });
  it("encuentra por el detalle (departamento) después del nombre", () => {
    expect(nombres("antioquia")).toEqual(["Medellín"]);
  });
  it("el nombre que empieza igual va antes que el que solo lo contiene", () => {
    const r = filtrarOpciones([op("a", "Villa Nueva"), op("b", "Nueva Granada")], "nueva").map((o) => o.nombre);
    expect(r).toEqual(["Nueva Granada", "Villa Nueva"]);
  });
  it("sin texto devuelve las primeras opciones (se puede elegir sin teclear)", () => {
    expect(filtrarOpciones(lista, "")).toHaveLength(lista.length);
    const muchas = Array.from({ length: 100 }, (_, i) => op(String(i), `Lugar ${i}`));
    expect(filtrarOpciones(muchas, "   ")).toHaveLength(MAX_SUGERENCIAS_LUGAR);
  });
  it("respeta el límite y devuelve vacío si nada coincide", () => {
    const muchas = Array.from({ length: 100 }, (_, i) => op(String(i), `Lugar ${i}`));
    expect(filtrarOpciones(muchas, "lugar", 3)).toHaveLength(3);
    expect(filtrarOpciones(lista, "zzzz")).toEqual([]);
  });
});

describe("modoSelector", () => {
  it("usa select nativo hasta el umbral (inclusive) y combobox después", () => {
    expect(UMBRAL_SELECT_NATIVO).toBe(50);
    expect(modoSelector(0)).toBe("select");
    expect(modoSelector(50)).toBe("select");
    expect(modoSelector(51)).toBe("combobox");
    expect(modoSelector(1122)).toBe("combobox");
  });
});

describe("teclado del combobox", () => {
  const cerrado: EstadoLista = { abierto: false, activo: -1 };
  const abierto = (activo: number): EstadoLista => ({ abierto: true, activo });
  const TOTAL = 4; // 3 sugerencias + "No encuentro mi lugar"

  it("ArrowDown cerrada abre sin mover; abierta avanza y da la vuelta", () => {
    expect(alPulsarTecla(cerrado, "ArrowDown", TOTAL).estado).toEqual({ abierto: true, activo: -1 });
    expect(alPulsarTecla(abierto(-1), "ArrowDown", TOTAL).estado.activo).toBe(0);
    expect(alPulsarTecla(abierto(1), "ArrowDown", TOTAL).estado.activo).toBe(2);
    expect(alPulsarTecla(abierto(3), "ArrowDown", TOTAL).estado.activo).toBe(0);
  });
  it("ArrowUp retrocede y da la vuelta; desde 'ninguna' va a la última fila", () => {
    expect(alPulsarTecla(abierto(2), "ArrowUp", TOTAL).estado.activo).toBe(1);
    expect(alPulsarTecla(abierto(0), "ArrowUp", TOTAL).estado.activo).toBe(3);
    expect(alPulsarTecla(cerrado, "ArrowUp", TOTAL).estado).toEqual({ abierto: true, activo: 3 });
  });
  it("las flechas previenen el movimiento del cursor", () => {
    expect(alPulsarTecla(abierto(0), "ArrowDown", TOTAL).prevenirDefecto).toBe(true);
    expect(alPulsarTecla(abierto(0), "ArrowUp", TOTAL).prevenirDefecto).toBe(true);
  });
  it("la fila 'No encuentro mi lugar' (la última) se alcanza solo con teclado", () => {
    let e: EstadoLista = abierto(-1);
    for (let i = 0; i < TOTAL; i++) e = alPulsarTecla(e, "ArrowDown", TOTAL).estado;
    expect(e.activo).toBe(TOTAL - 1);
    const r = alPulsarTecla(e, "Enter", TOTAL);
    expect(r.efecto).toBe("elegir-activo");
    expect(r.estado.activo).toBe(TOTAL - 1);
  });
  it("Enter elige solo con lista abierta y fila resaltada; si no, deja enviar el formulario", () => {
    const elige = alPulsarTecla(abierto(1), "Enter", TOTAL);
    expect(elige).toMatchObject({ efecto: "elegir-activo", prevenirDefecto: true });
    expect(elige.estado.abierto).toBe(false);
    expect(alPulsarTecla(cerrado, "Enter", TOTAL)).toMatchObject({ efecto: "ninguno", prevenirDefecto: false });
    expect(alPulsarTecla(abierto(-1), "Enter", TOTAL)).toMatchObject({ efecto: "ninguno", prevenirDefecto: false });
  });
  it("Escape cierra solo si estaba abierta; Tab cierra sin atrapar el foco", () => {
    expect(alPulsarTecla(abierto(0), "Escape", TOTAL)).toMatchObject({ prevenirDefecto: true });
    expect(alPulsarTecla(abierto(0), "Escape", TOTAL).estado.abierto).toBe(false);
    expect(alPulsarTecla(cerrado, "Escape", TOTAL).prevenirDefecto).toBe(false);
    const tab = alPulsarTecla(abierto(2), "Tab", TOTAL);
    expect(tab.estado.abierto).toBe(false);
    expect(tab.prevenirDefecto).toBe(false);
  });
  it("una letra cualquiera no cambia nada", () => {
    expect(alPulsarTecla(abierto(2), "a", TOTAL)).toEqual({ estado: abierto(2), efecto: "ninguno", prevenirDefecto: false });
  });
  it("si la lista se acorta, la fila activa se ajusta y no apunta a una inexistente", () => {
    expect(alPulsarTecla(abierto(9), "Enter", 2).estado.activo).toBe(1);
  });
  it("sin filas no hace nada (no debería ocurrir: siempre está 'No encuentro')", () => {
    expect(alPulsarTecla(abierto(0), "ArrowDown", 0).efecto).toBe("ninguno");
  });
});

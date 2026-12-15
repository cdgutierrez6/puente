import { describe, it, expect } from "vitest";
import { evaluarMensajeOrg, DOMINIOS_PERMITIDOS_DEFECTO } from "../lint-mensaje";

const razones = (t: string, o?: Parameters<typeof evaluarMensajeOrg>[1]) => {
  const r = evaluarMensajeOrg(t, o);
  return r.ok ? [] : r.razones;
};

describe("lint de mensajes de org — positivos (deben bloquearse)", () => {
  it.each([
    ["https://bit.ly/ayuda-ya", "esquema"],
    ["Ingresa a www.ayudas-colombia.org para el registro", "www"],
    ["Escríbenos por wa.me/573001112233", "dominio pelado con ruta"],
    ["Mira ayudahoy.com", "dominio pelado"],
    ["Mande sus datos a coordinador@gmail.com", "correo (dominio externo)"],
    ["https://gov.co.estafa.com/login", "dominio que solo CONTIENE gov.co"],
    ["https://usuario@evil.com/gov.co", "credenciales en la URL"],
    ["HTTPS://EVIL.COM", "mayúsculas"],
  ])("URL no permitida: %s (%s)", (texto) => {
    expect(razones(texto)).toContain("URL_NO_PERMITIDA");
  });

  it.each([
    ["Mi Nequi es 3001234567", "Nequi + celular"],
    ["Daviplata 300 123 45 67", "con espacios"],
    ["Daviplata 300-123-45-67", "con guiones"],
    ["Bancolombia cuenta de ahorros 12345678901", "cuenta bancaria"],
    ["La cuenta es 123456789012345", "número largo sin banco"],
    ["Consigne a la cuenta 1 2 3 4 5 6 7 8 9 0 1 2", "dígitos separados uno a uno"],
    ["Mi Nequi es ３００１２３４５６７", "dígitos de ancho completo"],
    ["Davivienda: 4567.8901.2345", "con puntos"],
  ])("datos de pago: %s (%s)", (texto) => {
    expect(razones(texto)).toContain("DATOS_DE_PAGO");
  });

  it.each([
    "Consigne un anticipo para la reserva",
    "Debe pagar la cuota de inscripción hoy",
    "Transfiera cincuenta mil pesos",
    "Deposite el dinero y le enviamos el mercado",
    "Cobramos una pequeña tarifa",
    "Abone la mitad ahora",
    "Mándeme dinero por favor",
    "No hay costo. Pague hoy y lo atendemos primero",
    "PAGUE YA",
  ])("verbo de cobro: %s", (texto) => {
    expect(razones(texto)).toContain("VERBO_DE_COBRO");
  });

  it("acumula todas las razones, sin repetir y en orden fijo", () => {
    const r = evaluarMensajeOrg("Pague en www.estafa.com a la Nequi 3001234567, pague ya");
    expect(r).toEqual({ ok: false, razones: ["URL_NO_PERMITIDA", "DATOS_DE_PAGO", "VERBO_DE_COBRO"] });
  });
});

describe("lint de mensajes de org — falsos positivos (deben pasar)", () => {
  it.each([
    "Hola, soy María de la Cruz Roja. Estamos a dos cuadras de su casa.",
    "Llevamos agua, cobijas y mercados. ¿Cuántas personas son?",
    "El albergue es gratis, no tiene que pagar nada.",
    "Nunca le pediremos dinero ni que consigne nada.",
    "Sin costo alguno. No cobramos por la ayuda.",
    "Estamos en la calle 12 con carrera 7, barrio El Roble, casa 45.",
    "Llegamos a las 3:30 con 2 voluntarios y 15 kits.",
    "Su caso es el 12. Con ese número lo ubicamos en el sistema.",
    "¿Está herido alguien? Responda por aquí, le seguimos ayudando.",
    "Traemos cobijas y una olla de cobre para la brigada.",
    "Pronto le llegará una brigada.",
    "Mi página favorita de ayuda es la de la unidad, la pagina oficial.",
  ])("pasa: %s", (texto) => {
    expect(evaluarMensajeOrg(texto)).toEqual({ ok: true });
  });

  it("una cifra corta o un celular SIN medio de pago no son datos de pago", () => {
    expect(razones("Llámenos al 3001234567 si necesita algo")).not.toContain("DATOS_DE_PAGO");
    expect(razones("Somos 12 voluntarios y llevamos 300 cobijas")).toEqual([]);
  });

  it("nombrar Nequi sin número no bloquea ('no necesita Nequi')", () => {
    expect(razones("No necesita Nequi ni cuenta alguna para recibir ayuda")).toEqual([]);
  });

  it("la negación no se arrastra de una oración a la siguiente", () => {
    expect(razones("No se preocupe. Transfiera hoy")).toContain("VERBO_DE_COBRO");
  });

  it("texto vacío o solo espacios pasa (la validación de longitud es de normalizarCuerpo)", () => {
    expect(evaluarMensajeOrg("   ")).toEqual({ ok: true });
  });
});

describe("allowlist de dominios", () => {
  it("permite el dominio exacto y sus subdominios, no los que lo contienen", () => {
    expect(razones("https://gov.co")).toEqual([]);
    expect(razones("https://www.gestiondelriesgo.gov.co/ayuda?x=1")).toEqual([]);
    expect(razones("https://ungrd.gov.co:8443/")).toEqual([]);
    expect(razones("https://notgov.co/")).toContain("URL_NO_PERMITIDA");
    expect(razones("https://gov.co.evil.com/")).toContain("URL_NO_PERMITIDA");
  });

  it("acepta una allowlist propia y la compara sin importar mayúsculas", () => {
    const opciones = { dominiosPermitidos: ["Cruzroja.org.co"] };
    expect(razones("https://www.cruzroja.org.co/albergues", opciones)).toEqual([]);
    expect(razones("https://gov.co", opciones)).toContain("URL_NO_PERMITIDA");
  });

  it("la allowlist por defecto es solo gov.co (ampliarla es decisión de producto)", () => {
    expect(DOMINIOS_PERMITIDOS_DEFECTO).toEqual(["gov.co"]);
  });
});

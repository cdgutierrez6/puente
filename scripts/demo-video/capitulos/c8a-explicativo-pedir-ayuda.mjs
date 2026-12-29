// @ts-check
/**
 * Capítulo 8a: cómo usar Puente, parte 1 (quien necesita ayuda): SOS, persona atrapada, pedir ayuda,
 * seguimiento, mapa, buscar persona y recursos. La parte 2 (celular y organizaciones) es c8b.
 * Instancia local en modo piloto con datos ficticios: ver README, "Grabar c8".
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { boton, enlaceDeSeguimiento, hastaRevision, restablecerSinFranjaDeEjercicio, revisada, texto } from "../lib/recorrido.mjs";

const LOCAL = "http://localhost:3925";
const BASE_DB = "puente_video_c8";
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };
const caso = { seguimiento: "" };

/** @param {import("playwright").Page} p */
const llamar123 = (p) => p.locator('main a[href^="tel:"]').first();
/** @param {import("playwright").Page} p @param {RegExp} nombre */
const enlace = (p, nombre) => p.getByRole("link", { name: nombre }).first();

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c8a-explicativo-pedir-ayuda",
  titulo: "Cómo usar Puente (1 de 2): pedir ayuda",
  aviso: "Datos ficticios · Voz sintética (IA)",
  base: LOCAL,
  oculta: [
    "la franja de ejercicio del incidente de la siembra (desactivada en la base local; el video dice en todo momento que los datos son ficticios)",
    "las esperas de carga y los pasos intermedios del formulario (se recortan)",
  ],
  antes: () => restablecerSinFranjaDeEjercicio(BASE_DB),
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo usar Puente · 1 de 2",
        titulo: "Si necesitas ayuda",
        puntos: ["SOS y persona atrapada", "Pedir ayuda y seguir tu caso", "Mapa, buscar a una persona y recursos"],
        pie: "Todavía no atiende emergencias reales",
        imagen: "vecinos-1600.webp",
      },
      narracion: "Así se usa Puente, grabado en una copia local con datos ficticios. Todavía no atiende emergencias reales: si estás en peligro, llama al 123.",
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos?pais=CO",
      titulo: "SOS: llama primero",
      narracion: "Si estás en peligro, abre SOS. Lo primero es llamar: el 123, Bomberos, Cruz Roja o Defensa Civil.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: /peligro ahora/ }))],
          [0.35, () => enfocar(llamar123(p))],
          [0.6, () => enfocar(enlace(p, /Bomberos/))],
          [0.75, () => enfocar(enlace(p, /Cruz Roja/))],
          [0.9, () => enfocar(enlace(p, /Defensa Civil/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos?pais=CO",
      titulo: "SOS: avisa a alguien",
      ubicacion: UBICACION,
      narracion: "Después, avisa a alguien de confianza. Buscas tu ubicación y la envías tú, por mensaje de texto o WhatsApp. Puente no la recibe.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Avisar a alguien de confianza/))],
          [0.2, () => tocar(p, boton(p, /Buscar mi ubicación/))],
          [0.45, () => enfocar(texto(p, /Enviar por mensaje de texto/))],
          [0.65, () => enfocar(texto(p, /Enviar por WhatsApp/))],
          [0.82, () => enfocar(texto(p, /En esta página no se guarda nada/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/atrapado?pais=CO",
      titulo: "Si estás atrapado",
      narracion:
        "Si estás atrapado, hay pasos cortos para hacer ya. Es un texto provisional, tomado de la UNGRD, sin firma de un experto. Tocas dónde estás, y si aún no hay consejos revisados, te lo dice.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Haz esto ahora/))],
          [0.22, () => enfocar(texto(p, /Cúbrete boca y nariz/))],
          [0.45, () => enfocar(texto(p, /Texto provisional/))],
          [0.78, () => tocar(p, texto(p, /^Entre escombros/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/atrapado/ubicacion?pais=CO",
      titulo: "Arma tu mensaje",
      ubicacion: UBICACION,
      narracion:
        "También armas un mensaje con tu ubicación y cuántas personas son, y lo envías tú. Los peligros no caben ahí: salen en letra grande, para dictarlos.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => tocar(p, boton(p, /Buscar mi ubicación/))],
          [0.18, () => tocar(p, texto(p, /^2$/))],
          [0.28, () => tocar(p, texto(p, /^Olor a gas/))],
          [0.4, () => enfocar(texto(p, /^ATRAPADO/))],
          [0.6, () => tocar(p, texto(p, /Mostrar mi ubicación en letra grande/))],
          [0.75, () => enfocar(texto(p, /^Código de ubicación/))],
          [0.88, () => enfocar(p.getByText(/^Olor a gas/).filter({ visible: true }).first())],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/cerca?pais=CO",
      titulo: "Alguien atrapado cerca",
      narracion: "Si hay alguien atrapado cerca, Puente pregunta si estás en el lugar, y te dice qué hacer y qué no, para no ponerte en peligro.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(llamar123(p))],
          [0.3, () => enfocar(texto(p, /Estás en el lugar donde está/))],
          [0.55, () => tocar(p, texto(p, /Sí, estoy en el lugar/))],
          [0.75, () => a.scrollSuave(260, 1200)],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/solicitar",
      titulo: "Pedir ayuda",
      narracion: "Si necesitas agua, comida o refugio, pide ayuda. Eliges con toques tu municipio y lo que necesitas.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Elige con toques/))],
          [0.2, () => p.locator("select#pais").selectOption({ label: "Colombia" })],
          [0.3, () => p.locator("select#departamento").selectOption({ label: "CALDAS" })],
          [0.38, () => enfocar(p.locator("select#municipio"))],
          [0.5, () => p.locator("select#municipio").selectOption({ label: "MANIZALES" })],
          [0.62, () => tocar(p, boton(p, /^Siguiente/))],
          [0.76, () => tocar(p, boton(p, /^Agua/))],
          [0.88, () => tocar(p, boton(p, /^Comida/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/solicitar",
      titulo: "Enviar",
      preparar: hastaRevision,
      narracion: "Revisas, autorizas el uso de tus datos y envías. Recibes un enlace privado para seguir tu caso: guárdalo.",
      acciones: revisada(async (p, a) => {
        await guion(a, [
          [0, () => enfocar(texto(p, /Revisa y envía/))],
          [0.2, () => tocar(p, p.locator("#consentimiento"))],
          [0.45, () => tocar(p, boton(p, /Enviar solicitud/))],
          [0.7, () => enfocar(enlace(p, /Abrir mi seguimiento/))],
        ]);
        caso.seguimiento = await enlaceDeSeguimiento(p);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/seguimiento",
      titulo: "Seguir tu caso",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion: "En ese enlace ves el estado. Cuando una organización tome tu caso, podrás hablarle ahí. No hay notificaciones: hay que volver a entrar.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Seguimiento de tu caso/))],
          [0.3, () => enfocar(texto(p, /Todavía ninguna organización/))],
          [0.7, () => enfocar(texto(p, /No enviamos notificaciones/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/mapa",
      titulo: "El mapa",
      narracion: "El mapa público muestra necesidades por municipio, nunca personas. Solo salen zonas con cinco solicitudes o más. Se ve como mapa o como lista.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Mapa de estado" }))],
          [0.2, () => enfocar(p.locator(".maplibregl-map").first())],
          [0.65, () => tocar(p, boton(p, /Lista$/))],
          [0.8, () => enfocar(p.locator("table"))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/buscar-persona",
      titulo: "Buscar a una persona",
      narracion:
        "Para buscar a alguien, Puente no guarda nombres ni fotos. Te lleva a la Cruz Roja, a Medicina Legal y a otras fuentes. Las herramientas ciudadanas van aparte: no son oficiales.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /no guarda nombres, fotos ni cédulas/))],
          [0.3, () => enfocar(enlace(p, /^Cruz Roja Colombiana \(se abre/))],
          [0.48, () => enfocar(enlace(p, /Medicina Legal/))],
          [0.68, () => enfocar(texto(p, /Herramientas de ciudadanos/))],
          [0.85, () => enfocar(texto(p, /No son oficiales/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/recursos",
      titulo: "Recursos",
      narracion:
        "En recursos están las líneas de emergencia y páginas por tipo de desastre. Si una guía nueva no tiene la firma de un experto, no la muestra: te manda a la autoridad.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { level: 1 }))],
          [0.18, () => a.scrollSuave(420, 1500)],
          [0.38, () => enfocar(enlace(p, /Temblor o sismo/))],
          [
            0.55,
            async () => {
              await a.irA("/recursos/sismo?pais=CO");
              await enfocar(texto(p, /Pendiente de revisión/));
            },
          ],
          [0.8, () => enfocar(texto(p, /Consulta a la autoridad/))],
        ]),
      ),
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Antes de confiar en él",
        titulo: "Puente no reemplaza al 123",
        puntos: ["Todavía no atiende emergencias reales", "No hay rescatistas conectados ni alianzas", "Parte 2: en tu celular y para organizaciones"],
        pie: "Si estás en peligro, llama al 123",
      },
      narracion:
        "Recuerda: Puente todavía no atiende emergencias reales, y no hay rescatistas conectados ni alianzas. En la parte dos: tu celular y las organizaciones.",
    },
  ],
};

export default capitulo;

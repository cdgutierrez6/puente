// @ts-check
/**
 * Capítulo 7: cómo va Puente (qué funciona, qué está por publicar, qué falta y cómo apoyar).
 * Instancia local de la app unida, sin datos reales y con el envío ficticio encendido SOLO aquí
 * (PUENTE_SOLICITUDES_FICTICIAS=1): ver README, "Grabar c7-avance". La pantalla se graba tal cual, con sus
 * avisos y el simulacro; cada escena de app FALLA si aparece la palabra que rebaja el proyecto (`revisada`).
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { OCULTAR_CORREOS } from "../lib/panel-local.mjs";
import { escenaPortada } from "../lib/portada.mjs";
import {
  UA_IPHONE,
  abrirHiloDelVisitante,
  boton,
  cargarSinConexion,
  enlaceDeSeguimiento,
  entrarAlPanelDeEjemplo,
  hastaRevision,
  restablecerSiembra,
  revisada,
  tarjetaDelVisitante,
  texto,
  visible,
} from "../lib/recorrido.mjs";

const LOCAL = "http://localhost:3941";
const BASE_DB = "puente_video_r2_c7";
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };
const caso = { seguimiento: "" };

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c7-avance",
  titulo: "Cómo va Puente",
  aviso: "Datos ficticios · Voz sintética (IA)",
  base: LOCAL,
  oculta: [
    "el correo de la cuenta ficticia del panel, enmascarado",
    "las esperas de carga, el ingreso al panel y los pasos intermedios del formulario (se recortan)",
  ],
  antes: () => restablecerSiembra(BASE_DB),
  escenas: [
    escenaPortada(
      "Así va Puente, un proyecto completo, sin datos reales, para pedir y coordinar ayuda en un desastre. Todavía no atiende emergencias reales: si estás en peligro, llama al 123.",
    ),
    {
      tipo: "movil",
      camara: true,
      ruta: "/solicitar",
      titulo: "Hoy: pedir ayuda",
      narracion: "Esto funciona hoy, grabado en una copia local. La persona elige con toques su municipio y lo que necesita.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Elige con toques/))],
          [0.22, () => enfocar(p.locator("select#pais"))],
          [0.3, () => p.locator("select#pais").selectOption({ label: "Colombia" })],
          [0.38, () => p.locator("select#departamento").selectOption({ label: "CALDAS" })],
          [0.44, () => enfocar(p.locator("select#municipio"))],
          [0.54, () => p.locator("select#municipio").selectOption({ label: "MANIZALES" })],
          [0.62, () => tocar(p, boton(p, /^Siguiente/))],
          [0.78, () => tocar(p, boton(p, /^Agua/))],
          [0.9, () => tocar(p, boton(p, /^Comida/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/solicitar",
      titulo: "Por publicar: enviar",
      preparar: hastaRevision,
      narracion: "Lo siguiente está por publicar. Marca que usa datos ficticios, envía y recibe un enlace privado. No llega a ningún equipo de ayuda.",
      acciones: revisada(async (p, a) => {
        await guion(a, [
          [0, () => enfocar(texto(p, /Revisa y envía/))],
          [0.2, () => tocar(p, p.locator("#consentimiento"))],
          [0.42, () => tocar(p, boton(p, /Enviar solicitud/))],
          [0.72, () => enfocar(p.getByRole("link", { name: /Abrir mi seguimiento/ }))],
        ]);
        caso.seguimiento = await enlaceDeSeguimiento(p);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Por publicar: llega al panel",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanelDeEjemplo,
      narracion: "En el panel de ejemplo, con una cuenta ficticia, el caso llega marcado como ejemplo. Se verifica y se toman las dos necesidades.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelVisitante(p);
        const tomar = () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first());
        return guion(a, [
          [0, () => enfocar(t)],
          [0.4, () => tocar(p, t.getByRole("button", { name: /Verificar caso/ }))],
          [0.62, tomar],
          [0.82, tomar],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Por publicar: responder",
      scriptInicial: OCULTAR_CORREOS,
      preparar: abrirHiloDelVisitante,
      narracion: "En estos casos no hay texto libre: solo respuestas fijas, porque el hilo lo puede leer otra persona. La organización elige una.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /solo se envían respuestas de prueba/))],
          [0.45, () => tocar(p, boton(p, /cuántas personas son/))],
          [0.75, () => enfocar(p.locator("main ul li").filter({ hasText: /cuántas personas son/ }).first())],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/seguimiento",
      titulo: "Por publicar: seguir el caso",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion: "Quien pidió ayuda ve el estado, lee el mensaje y contesta con un toque, también con frases fijas. No hay notificaciones: hay que volver a entrar.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Seguimiento de tu caso/))],
          [0.22, () => enfocar(visible(p, /cuántas personas son/))],
          [0.42, () => tocar(p, boton(p, /^Somos 3/))],
          [0.62, () => enfocar(visible(p, /somos 3 personas/))],
          [0.82, () => enfocar(visible(p, /vuelve a abrirlo/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/mapa",
      titulo: "Hoy: el mapa",
      narracion: "Un mapa público muestra necesidades por municipio, nunca personas, y sin zonas de menos de cinco solicitudes.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Mapa de estado" }))],
          [0.2, () => enfocar(p.locator(".maplibregl-map").first())],
          [0.55, () => tocar(p, boton(p, /Lista$/))],
          [0.75, () => enfocar(p.locator("table"))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos?pais=MX",
      titulo: "Esta semana",
      preparar: async (p, a) => {
        await p.context().addCookies([{ name: "puente_apariencia", value: "oscuro", url: LOCAL }]);
        await a.irA("/sos?pais=MX");
      },
      narracion: "Esta semana mejoramos el uso en el celular: el número de emergencia según el país, el menú, las zonas de toque y el tema oscuro.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { level: 1 }))],
          [0.35, () => enfocar(p.locator('main a[href^="tel:"]').first())],
          [0.68, () => tocar(p, p.locator("summary").filter({ hasText: /Menú/ }).first())],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Por publicar: instalar",
      userAgent: UA_IPHONE,
      narracion: "Y hay tres cosas más, también por publicar. Una: el botón para instalar Puente en el celular.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Instalar la app" }))],
          [0.55, () => tocar(p, boton(p, /Instalar Puente en este celular/))],
          [0.78, () => enfocar(texto(p, /Añadir a pantalla de inicio/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Por publicar: voz",
      narracion: "Dos: un modo voz opcional. No llama por ti, y puede no funcionar en tu teléfono.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: /Modo voz/ }))],
          [0.4, () => enfocar(texto(p, /No llama por ti/))],
          [0.7, () => enfocar(texto(p, /Puede no funcionar/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/atrapado?pais=CO",
      titulo: "Por publicar: sin internet",
      preparar: cargarSinConexion,
      ubicacion: UBICACION,
      narracion:
        "Tres: una pantalla para cuando no hay internet, con el número, tu ubicación y un mensaje de texto listo. Para llamar se necesita señal de telefonía.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { level: 1 }))],
          [0.38, () => enfocar(p.getByRole("link", { name: "Llamar al 123 (Colombia)" }))],
          [0.5, () => tocar(p, p.locator("#ubicar"))],
          [0.62, () => enfocar(p.locator("#mensaje"))],
          [0.78, () => enfocar(texto(p, /Para llamar no necesitas internet/))],
        ]),
      ),
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Qué hace falta",
        titulo: "Personas que lo hagan posible",
        puntos: ["Rescatistas y bomberos que firmen las guías", "Organizaciones para un piloto", "Desarrolladores", "Pruebas en teléfonos reales"],
        pie: "Hoy: sin rescatistas conectados ni alianzas",
      },
      narracion:
        "¿Qué hace falta? Rescatistas y bomberos que revisen y firmen las guías. Organizaciones para un piloto: hoy no hay rescatistas conectados ni alianzas. Desarrolladores, y pruebas en teléfonos reales.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Qué hace falta",
        titulo: "Antes de recibir datos de personas",
        puntos: ["Un correo propio del proyecto", "Decidir la entidad legal responsable", "Revisión legal de privacidad", "Dinero para sostenerlo"],
      },
      narracion:
        "Y antes de recibir datos de personas: un correo propio, decidir la entidad legal, una revisión de privacidad, y dinero para sostenerlo.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo apoyar",
        titulo: "Desde 3 USD al mes",
        puntos: ["Es apoyo al software, no una donación a damnificados", "Sin dinero: prueba, aporta código o preséntanos una organización"],
        pie: "github.com/sponsors/cdgutierrez6",
        imagen: "entrega-1600.webp",
      },
      narracion:
        "Puedes apoyar en GitHub Sponsors desde tres dólares al mes. Es apoyo al software, no una donación a damnificados. Sin dinero, también sirve: prueba, aporta código o preséntanos una organización.",
    },
  ],
};

export default capitulo;

// @ts-check
/**
 * Capítulo 7: cómo va Puente (qué funciona, qué se hizo en la semana, qué falta y cómo apoyar).
 * Una sola instancia local en modo piloto (envío encendido) con datos ficticios: ver README, "Grabar c7-avance".
 * Regla del dueño: el proyecto se muestra como es, sin la palabra que lo rebaja a maqueta; por eso cada escena
 * de app FALLA si ese texto aparece en la página (`revisada`).
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { OCULTAR_CORREOS } from "../lib/panel-local.mjs";
import { ejecutar } from "../lib/proc.mjs";
import { UA_IPHONE, boton, entrarAlPanel, hastaRevision, prepararSinConexion, restablecerSiembra, tarjetaDelCaso, texto } from "../lib/recorrido.mjs";

const LOCAL = "http://localhost:3924";
const BASE_DB = "puente_video_c7";
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };
const MENSAJE = "Recibimos su caso. ¿Cuántas personas son y dónde pueden recibir el agua?";
const caso = { seguimiento: "" };

/**
 * La siembra declara su incidente como ejercicio y la app pone por ello una franja que dice "demostración".
 * En ESTA base desechable se quita la marca; la franja del video ya dice "Datos ficticios" en todo momento.
 * Antes de resembrar se repone: la siembra se niega a convivir con un incidente que parezca real.
 */
const marcarEjercicio = (/** @type {boolean} */ esEjercicio) =>
  ejecutar("docker", [
    "exec", "puente-db-test", "psql", "-U", "puente", "-d", BASE_DB, "-v", "ON_ERROR_STOP=1", "-c",
    `update incidente set "esSimulacro"=${esEjercicio}`,
  ]);

async function restablecer() {
  await marcarEjercicio(true);
  await restablecerSiembra(BASE_DB);
  await marcarEjercicio(false);
}

/**
 * @param {NonNullable<import("../lib/capitulo.mjs").Escena["acciones"]>} acciones
 * @returns {NonNullable<import("../lib/capitulo.mjs").Escena["acciones"]>}
 */
const revisada = (acciones) => async (p, a) => {
  await acciones(p, a);
  const hallado = (await p.locator("body").innerText()).match(/.{0,40}(\bdemo\b|demostraci[oó]n).{0,40}/i);
  if (hallado) throw new Error(`c7: la pantalla dice "${hallado[0]}" (${p.url()})`);
};

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c7-avance",
  titulo: "Cómo va Puente",
  aviso: "Datos ficticios · Voz sintética (IA)",
  base: LOCAL,
  oculta: [
    "el correo de la cuenta de coordinación ficticia del panel, enmascarado",
    "la franja de ejercicio del incidente de la siembra (desactivada en la base local; el video dice en todo momento que los datos son ficticios)",
    "las esperas de carga, el ingreso al panel y los pasos intermedios del formulario (se recortan)",
  ],
  antes: restablecer,
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Avance del proyecto",
        titulo: "Cómo va Puente",
        puntos: ["Todavía no atiende emergencias reales", "Todo lo que verás usa datos ficticios", "Si estás en peligro, llama al 123"],
        imagen: "vecinos-1600.webp",
      },
      narracion: "Así va Puente, un proyecto abierto para pedir y coordinar ayuda en un desastre. Todavía no atiende emergencias reales: si estás en peligro, llama al 123.",
    },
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
      titulo: "Hoy: enviar",
      preparar: hastaRevision,
      narracion: "Revisa, autoriza el uso de sus datos y envía. Recibe un enlace privado para seguir su caso.",
      acciones: revisada(async (p, a) => {
        await guion(a, [
          [0, () => enfocar(texto(p, /Revisa y envía/))],
          [0.16, () => tocar(p, p.locator("#consentimiento"))],
          [0.45, () => tocar(p, boton(p, /Enviar solicitud/))],
          [0.75, () => enfocar(p.getByRole("link", { name: /Abrir mi seguimiento/ }))],
        ]);
        caso.seguimiento = (await p.locator('main a[href^="/seguimiento/"]').getAttribute("href")) ?? "";
        if (!caso.seguimiento) throw new Error("la solicitud no devolvió enlace de seguimiento");
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Hoy: coordinar",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanel,
      narracion: "En el panel, una cuenta de coordinación ficticia ve el caso nuevo, lo verifica y toma las dos necesidades.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelCaso(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.4, () => tocar(p, t.getByRole("button", { name: /Verificar caso/ }))],
          [0.6, () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first())],
          [0.8, () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first())],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Hoy: conversar",
      scriptInicial: OCULTAR_CORREOS,
      preparar: async (p, a) => {
        await entrarAlPanel(p, a);
        const t = tarjetaDelCaso(p);
        await t.locator("summary").first().click();
        await t.getByRole("button", { name: /Ver contacto/ }).first().click();
        await t.getByRole("link", { name: /Abrir hilo de contacto/ }).click();
        await p.locator("textarea").waitFor({ timeout: 30000 });
      },
      narracion: "Y abre una conversación dentro de la web, sin que ninguno vea el teléfono del otro.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /no ves ni compartes/))],
          [0.2, () => enfocar(p.locator("textarea"))],
          [0.25, () => p.locator("textarea").pressSequentially(MENSAJE, { delay: 22 })],
          [
            0.8,
            async () => {
              await tocar(p, boton(p, /^Enviar/));
              await p.waitForFunction(() => document.querySelector("textarea")?.value === "", undefined, { timeout: 30000 });
              await enfocar(texto(p, /Recibimos su caso/));
              await p.waitForTimeout(1000);
            },
          ],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/seguimiento",
      titulo: "Hoy: seguir el caso",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion: "Quien pidió ayuda ve el estado de su caso, lee el mensaje y responde. Aún no hay notificaciones.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Seguimiento de tu caso/))],
          [0.22, () => enfocar(texto(p, /Una organización tomó tu caso\.$/))],
          [0.45, () => enfocar(texto(p, /Recibimos su caso/))],
          [0.62, () => tocar(p, boton(p, /Sigo igual/))],
          [0.8, () => enfocar(texto(p, /No enviamos notificaciones/))],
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
      ruta: "/sos?pais=CO",
      titulo: "Esta semana",
      narracion: "Esta semana mejoramos el uso en el celular: el número de emergencia según el país, el menú, las zonas de toque y el tema oscuro.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.locator('main a[href^="tel:"]').first())],
          [
            0.3,
            async () => {
              await a.irA("/sos?pais=MX");
              await enfocar(p.locator('main a[href^="tel:"]').first());
            },
          ],
          [0.5, () => tocar(p, p.locator("summary").filter({ hasText: /Menú/ }).first())],
          [
            0.72,
            async () => {
              await p.context().addCookies([{ name: "puente_apariencia", value: "oscuro", url: LOCAL }]);
              await a.irA("/sos?pais=CO");
              await enfocar(p.locator('main a[href^="tel:"]').first());
            },
          ],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Por publicar: instalar",
      userAgent: UA_IPHONE,
      narracion: "Y hay tres cosas listas, todavía por publicar. Una: el botón para instalar Puente en el celular.",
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
      preparar: prepararSinConexion,
      ubicacion: UBICACION,
      narracion:
        "Tres: una pantalla para cuando no hay internet, con el número, tu ubicación y un mensaje de texto listo. Para llamar se necesita señal de telefonía.",
      acciones: revisada((p, a) =>
        guion(a, [
          [
            0.05,
            async () => {
              await p.context().setOffline(true);
              await p.reload();
            },
          ],
          [0.22, () => enfocar(p.getByRole("heading", { level: 1 }))],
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

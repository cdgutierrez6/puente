// @ts-check
/**
 * Capítulo 6: un SIMULACRO de cómo Puente puede ayudar a alguien, contado con la app real y datos inventados.
 * Dos instancias locales del mismo build sobre una base desechable (ver README, "Grabar c6-historia"):
 *  - :3921 en modo demo (instalar, voz, sin conexión);
 *  - :3922 en modo piloto (enviar la solicitud, panel y seguimiento), porque la demo NO envía: la voz lo dice.
 * Nada toca producción. Los enlaces de seguimiento son credenciales de la copia local y nunca salen en pantalla.
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { OCULTAR_CORREOS } from "../lib/panel-local.mjs";
import { ejecutar } from "../lib/proc.mjs";
import { RAIZ } from "../lib/config.mjs";

const DEMO = "http://localhost:3921";
const PILOTO = "http://localhost:3922";
const BASE_DB = "puente_video_app";
/** Cuenta FICTICIA que crea prisma/seed-demo.ts (dominio .invalid); la clave llega por entorno, no está aquí. */
const CORREO_COORDINADOR = "coordinador.ejemplo@puente.invalid";
const UA_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const UA_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
/** Punto de ejemplo en Manizales (no es la casa de nadie: es el centro de la ciudad). */
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };

/** Enlace de seguimiento del caso creado en la grabación: lo escribe la escena que envía, lo lee la última. */
const caso = { seguimiento: "" };

/** Deja la base como la sembró el demo (borra el caso de la toma anterior) y libera los límites de envío e ingreso. */
async function restablecer() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.includes(`/${BASE_DB}`)) throw new Error(`c6 restablece datos: exporta DATABASE_URL apuntando a la base desechable "${BASE_DB}" (ver README)`);
  await ejecutar(process.execPath, ["node_modules/tsx/dist/cli.mjs", "prisma/seed-demo.ts", "--reset"], { cwd: RAIZ, env: { ...process.env, PUENTE_MODO: "demo" } });
  await ejecutar("docker", ["exec", "puente-db-test", "psql", "-U", "puente", "-d", BASE_DB, "-v", "ON_ERROR_STOP=1", "-c", "delete from rate_limit"]);
}

/** @param {import("playwright").Page} p */
const boton = (p, /** @type {RegExp} */ nombre) => p.getByRole("button", { name: nombre }).first();
/** @param {import("playwright").Page} p */
const texto = (p, /** @type {RegExp} */ t) => p.getByText(t).first();

/** Deja instalado el service worker y guardado el país, fuera de cámara. */
async function prepararSinConexion(p, a) {
  await a.irA("/en-tu-celular");
  await p.getByLabel("País para la pantalla sin conexión").selectOption("CO");
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30000 });
  await a.irA("/sos/atrapado?pais=CO");
}

/** Asistente de solicitud: pasos 1 a 4 sin grabar. */
async function hastaRevision(p, a) {
  await a.irA("/solicitar");
  await elegirLugar(p);
  const siguiente = async () => {
    await boton(p, /^Siguiente/).click();
    await p.waitForTimeout(700);
  };
  await siguiente();
  await boton(p, /^Agua/).click();
  await boton(p, /^Comida/).click();
  await siguiente();
  await siguiente();
  await siguiente();
}

async function elegirLugar(p) {
  await p.locator("select#pais").selectOption({ label: "Colombia" });
  await p.locator("select#departamento").selectOption({ label: "CALDAS" });
  await p.locator("select#municipio").selectOption({ label: "MANIZALES" });
}

/** Ingreso fuera de cámara en la copia local, con la cuenta de ejemplo de la siembra. */
async function entrarAlPanel(p, a) {
  const clave = process.env.DEMO_COORD_PASSWORD;
  if (!clave) throw new Error("Falta DEMO_COORD_PASSWORD (la de la siembra local)");
  await a.irA("/ingresar");
  await p.locator('input[type="email"]').fill(CORREO_COORDINADOR);
  await p.locator('input[type="password"]').fill(clave);
  await p.locator('form:has(input[type="password"]) button[type="submit"]').click();
  await p.waitForURL(/\/panel/, { timeout: 45000 });
  await a.irA("/panel?municipio=17001");
  await tarjetaDelCaso(p).waitFor({ timeout: 30000 });
}

/** El único caso de Manizales sin la etiqueta [Ejemplo] es el que se acaba de enviar. */
const tarjetaDelCaso = (p) => p.locator("li.rounded-2xl").filter({ hasNotText: "[Ejemplo]" }).filter({ hasText: "MANIZALES" }).first();

const MENSAJE = "Simulacro: recibimos su caso. ¿Cuántas personas son y dónde pueden recibir el agua?";

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c6-historia",
  titulo: "Simulacro: cómo Puente puede ayudar",
  aviso: "SIMULACRO con datos de ejemplo · Voz sintética (IA)",
  base: DEMO,
  oculta: ["el correo de la cuenta de ejemplo del panel, enmascarado", "las esperas de carga, del ingreso al panel, de la consulta del contacto y de los pasos intermedios del formulario (se recortan)"],
  antes: restablecer,
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Simulacro · datos de ejemplo",
        titulo: "Así podría ayudar Puente",
        puntos: ["No es un caso real", "Si estás en peligro, llama al 123"],
        imagen: "acopio-1600.webp",
      },
      narracion: "Esto es un simulacro con datos de ejemplo: así podría ayudar Puente durante un desastre en Colombia. Si estás en peligro, llama primero al 123.",
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Simulacro: instalar",
      userAgent: UA_IPHONE,
      narracion:
        "Antes de necesitarlo, la persona abre Puente y toca «Instalar Puente en este celular». En iPhone, el botón explica los pasos. Después elige su país, para que la pantalla sin internet muestre su número.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(p.locator('main a[href^="tel:"]').first())],
          [0.18, () => tocar(p, boton(p, /Instalar Puente en este celular/))],
          [0.45, () => enfocar(texto(p, /Añadir a pantalla de inicio/))],
          [0.66, () => enfocar(p.getByLabel("País para la pantalla sin conexión"))],
          [0.82, () => p.getByLabel("País para la pantalla sin conexión").selectOption("CO")],
          [0.9, () => enfocar(texto(p, /^Guardado:/))],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Simulacro: en Android",
      userAgent: UA_ANDROID,
      narracion:
        "En Android, el botón de instalar solo sale cuando el navegador lo ofrece. Este navegador de grabación no lo ofreció, y la app explica entonces dónde abrirla: en Chrome.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Instalar la app" }))],
          // Falla si la app deja de mostrar esta indicación: la voz no puede describir algo que no se ve.
          [0.45, () => enfocar(texto(p, /^Si no ves un botón para instalar/))],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Simulacro: la voz",
      narracion:
        "Hay un modo voz opcional. Si lo activas y das permiso, la app instalada escucha una frase al abrirse. Necesita internet, no llama por ti y no se activa con la pantalla apagada. Pruébalo antes: puede no funcionar en tu teléfono.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: /Modo voz/ }))],
          [0.18, () => enfocar(texto(p, /ya diste permiso/))],
          [0.45, () => enfocar(texto(p, /^Necesita internet/))],
          [0.55, () => enfocar(texto(p, /No llama por ti/))],
          [0.66, () => enfocar(texto(p, /con la pantalla apagada/))],
          [0.82, () => enfocar(texto(p, /Puede no funcionar/))],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/atrapado?pais=CO",
      titulo: "Simulacro: sin internet",
      preparar: prepararSinConexion,
      narracion:
        "Ahora se queda sin internet. Al volver a cargar, aparece una pantalla de emergencia que ya estaba en el teléfono. Primero, llamar al 123. Para llamar no hace falta internet, pero sí señal de telefonía.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(p.locator('main a[href^="tel:"]').first())],
          [
            0.18,
            async () => {
              await p.context().setOffline(true);
              await p.reload();
            },
          ],
          [0.3, () => enfocar(p.getByRole("heading", { level: 1 }))],
          [0.58, () => enfocar(p.getByRole("link", { name: "Llamar al 123 (Colombia)" }))],
          [0.76, () => enfocar(texto(p, /Para llamar no necesitas internet/))],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/sos/atrapado?pais=CO",
      titulo: "Simulacro: ubicación",
      ubicacion: UBICACION,
      preparar: async (p, a) => {
        await prepararSinConexion(p, a);
        await p.context().setOffline(true);
        await p.reload();
      },
      narracion:
        "Ahí mismo puede ver su ubicación y preparar un mensaje de texto. El mensaje solo sale cuando la persona toca enviar; Puente no recibe nada. Cuando vuelve el internet, toca volver a intentar.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => tocar(p, p.locator("#ubicar"))],
          [0.16, () => enfocar(p.locator("#coordenadas"))],
          [0.28, () => enfocar(p.locator("#mensaje"))],
          [0.42, () => enfocar(p.locator("#sms"))],
          [0.56, () => enfocar(texto(p, /Puente no recibe nada desde aquí/))],
          [0.72, () => enfocar(p.locator("#reintentar"))],
          [
            0.84,
            async () => {
              await p.context().setOffline(false);
              await tocar(p, p.locator("#reintentar"));
            },
          ],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      base: PILOTO,
      ruta: "/solicitar",
      titulo: "Simulacro: pedir ayuda",
      narracion:
        "Con señal, pide ayuda. En la demostración pública el envío está apagado; para este simulacro usamos una copia local de prueba con el envío encendido. Elige con toques el municipio y lo que necesita: agua y comida.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Elige con toques/))],
          [0.25, () => enfocar(p.locator("select#pais"))],
          [0.4, () => p.locator("select#pais").selectOption({ label: "Colombia" })],
          [0.46, () => enfocar(p.locator("select#departamento"))],
          [0.5, () => p.locator("select#departamento").selectOption({ label: "CALDAS" })],
          [0.56, () => enfocar(p.locator("select#municipio"))],
          [0.6, () => p.locator("select#municipio").selectOption({ label: "MANIZALES" })],
          [0.66, () => tocar(p, boton(p, /^Siguiente/))],
          [0.8, () => tocar(p, boton(p, /^Agua/))],
          [0.9, () => tocar(p, boton(p, /^Comida/))],
        ]),
    },
    {
      tipo: "movil",
      camara: true,
      base: PILOTO,
      ruta: "/solicitar",
      titulo: "Simulacro: enviar",
      preparar: hastaRevision,
      narracion:
        "Revisa, autoriza el uso de sus datos y envía. La pantalla advierte que no se puede asegurar una respuesta. Recibe un enlace privado para seguir su caso.",
      acciones: async (p, a) => {
        await guion(a, [
          [0, () => enfocar(texto(p, /Revisa y envía/))],
          [0.14, () => tocar(p, p.locator("#consentimiento"))],
          [0.38, () => enfocar(texto(p, /no puede asegurar que alguien te responda/))],
          [0.6, () => tocar(p, boton(p, /Enviar solicitud/))],
          [0.82, () => enfocar(p.getByRole("link", { name: /Abrir mi seguimiento/ }))],
        ]);
        caso.seguimiento = (await p.locator('main a[href^="/seguimiento/"]').getAttribute("href")) ?? "";
        if (!caso.seguimiento) throw new Error("la solicitud no devolvió enlace de seguimiento");
      },
    },
    {
      tipo: "movil",
      camara: true,
      base: PILOTO,
      ruta: "/panel",
      titulo: "Simulacro: coordinación",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanel,
      narracion:
        "Del otro lado, en el panel local, visto en pantalla angosta, una cuenta de coordinación de ejemplo ve el caso nuevo. Lo marca como verificado y toma las dos necesidades: agua y alimentos.",
      acciones: (p, a) => {
        const t = tarjetaDelCaso(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.42, () => tocar(p, t.getByRole("button", { name: /Verificar caso/ }))],
          [0.62, () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first())],
          [0.82, () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first())],
          [0.94, () => enfocar(t)],
        ]);
      },
    },
    {
      tipo: "movil",
      camara: true,
      base: PILOTO,
      ruta: "/panel",
      titulo: "Simulacro: conversación",
      scriptInicial: OCULTAR_CORREOS,
      // El menú se abre y el contacto se pide FUERA de cámara: en pantalla se veía el "Consultando…" de la carga.
      preparar: async (p, a) => {
        await entrarAlPanel(p, a);
        const t = tarjetaDelCaso(p);
        await t.locator("summary").first().click();
        await t.getByRole("button", { name: /Ver contacto/ }).first().click();
        await t.getByRole("link", { name: /Abrir hilo de contacto/ }).waitFor({ timeout: 30000 });
      },
      narracion:
        "Luego abre un hilo de contacto dentro de la web, sin que ninguno vea el teléfono del otro, y pregunta cuántas personas son y dónde pueden recibir el agua.",
      acciones: (p, a) => {
        const t = tarjetaDelCaso(p);
        return guion(a, [
          [0, () => enfocar(t.getByRole("link", { name: /Abrir hilo de contacto/ }))],
          [
            0.2,
            async () => {
              await tocar(p, t.getByRole("link", { name: /Abrir hilo de contacto/ }));
              // Enfocar apenas cargue el hilo: si no, la cámara se queda donde estaba el menú y se ve vacío.
              await enfocar(texto(p, /no ves ni compartes/));
            },
          ],
          [0.46, () => enfocar(texto(p, /Aún no hay mensajes/))],
          [0.58, () => enfocar(p.locator("textarea"))],
          [0.62, () => p.locator("textarea").pressSequentially(MENSAJE, { delay: 22 })],
          [
            0.9,
            async () => {
              await tocar(p, boton(p, /^Enviar/));
              // Con el equipo cargado la escena terminaba en "Enviando…": se espera a ver el mensaje ya en el hilo.
              await p.waitForFunction(() => document.querySelector("textarea")?.value === "", undefined, { timeout: 30000 });
              await enfocar(texto(p, /Simulacro: recibimos su caso/));
              await p.waitForTimeout(1200);
            },
          ],
        ]);
      },
    },
    {
      tipo: "movil",
      camara: true,
      base: PILOTO,
      ruta: "/seguimiento",
      titulo: "Simulacro: su caso",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion:
        "La persona abre su enlace: el caso aparece recibido, revisado y tomado. Lee el mensaje y responde con un toque. No llegan notificaciones: tiene que volver a abrir el enlace.",
      acciones: (p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Seguimiento de tu caso/))],
          [0.2, () => enfocar(texto(p, /Un coordinador revisó tu caso/))],
          [0.3, () => enfocar(texto(p, /Una organización tomó tu caso\.$/))],
          [0.42, () => enfocar(texto(p, /Simulacro: recibimos su caso/))],
          [0.58, () => tocar(p, boton(p, /Sigo igual/))],
          [0.76, () => enfocar(texto(p, /No enviamos notificaciones/))],
        ]),
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Lo que todavía falta",
        titulo: "Hoy esto no es un servicio de emergencia",
        puntos: ["No hay rescatistas reales conectados", "No hay alianzas ni convenios", "Grabado en un computador, no en un teléfono"],
        pie: "Si estás en peligro, llama al 123",
      },
      narracion:
        "Lo que falta: no hay rescatistas reales conectados, ni alianzas, y nadie atiende alertas. Y esto se grabó en un computador, no en un teléfono real.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo apoyar",
        titulo: "Ayúdanos a que sirva de verdad",
        puntos: ["Prueba la demo y cuenta qué falla", "Aporta al código, que es abierto", "Conéctanos con organizaciones de socorro", "Apoya el software (no es donar a damnificados)"],
        pie: "puente-ayuda.vercel.app",
        imagen: "entrega-1600.webp",
      },
      narracion:
        "¿Cómo apoyar? Prueba la demostración y cuenta qué falla, aporta al código, que es abierto, o conéctanos con organizaciones de socorro. Apoyar el software no es donar a damnificados.",
    },
  ],
};

export default capitulo;

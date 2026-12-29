// @ts-check
/**
 * Capítulo 8b: cómo usar Puente, parte 2: en el celular (instalar, sin señal, voz) y el panel donde una
 * organización se registra, coordinación la aprueba y verifica el caso, y la organización lo toma y responde.
 * Instancia local en modo piloto con datos ficticios: ver README, "Grabar c8". La solicitud que se atiende
 * se envía fuera de cámara, así este capítulo no depende de haber grabado c8a.
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { OCULTAR_CORREOS, OCULTAR_CORREOS_EN_TEXTO } from "../lib/panel-local.mjs";
import {
  UA_IPHONE,
  boton,
  enlaceDeSeguimiento,
  entrarAlPanel,
  hastaRevision,
  prepararSinConexion,
  restablecerSinFranjaDeEjercicio,
  revisada,
  sql,
  tarjetaDelCaso,
  texto,
} from "../lib/recorrido.mjs";

const LOCAL = "http://localhost:3925";
const BASE_DB = "puente_video_c8";
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };
const ORGANIZACION = "Colectivo Ficticio La Ladera";
/** Cuenta ficticia (dominio .invalid) que se registra en cámara; usa la misma clave de entorno de la siembra. */
const CORREO_ORG = "laladera.ficticia@puente.invalid";
const MENSAJE = "Recibimos su caso. ¿Cuántas personas son y dónde pueden recibir el agua?";
const RESPUESTA = "Somos cuatro. Podemos recibir en la caseta comunal.";
const caso = { seguimiento: "" };
/** El correo se escribe en un formulario: se ve como puntos sin cambiar lo que se envía. */
const OCULTAR_CAMPO_CORREO = 'input[type="email"]{-webkit-text-security:disc}';

/** Siembra limpia y sin la organización de la toma anterior (si no, el correo ya estaría en uso). */
async function restablecer() {
  await restablecerSinFranjaDeEjercicio(BASE_DB);
  await sql(BASE_DB, `delete from usuario where email='${CORREO_ORG}'; delete from organizacion where nombre='${ORGANIZACION}'`);
}

/** @param {import("playwright").Page} p @param {import("../lib/ayudas.mjs").Ayudas} a */
const entrarComoOrganizacion = (p, a) => entrarAlPanel(p, a, CORREO_ORG);

/** Deja abierto el hilo del caso, fuera de cámara. */
async function abrirHilo(p, a) {
  await entrarComoOrganizacion(p, a);
  const t = tarjetaDelCaso(p);
  await t.locator("summary").first().click();
  await t.getByRole("button", { name: /Ver contacto/ }).first().click();
  await t.getByRole("link", { name: /Abrir hilo de contacto/ }).click();
  await p.locator("textarea").waitFor({ timeout: 30000 });
}

/** Escribe y envía en el hilo, y espera a verlo publicado. */
async function escribirYEnviar(p, mensaje) {
  await p.locator("textarea").pressSequentially(mensaje, { delay: 22 });
  await tocar(p, boton(p, /^Enviar/));
  await p.waitForFunction(() => document.querySelector("textarea")?.value === "", undefined, { timeout: 30000 });
  await enfocar(texto(p, new RegExp(mensaje.slice(0, 18))));
}

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c8b-explicativo-celular-y-panel",
  titulo: "Cómo usar Puente (2 de 2): celular y organizaciones",
  aviso: "Datos ficticios · Voz sintética (IA)",
  base: LOCAL,
  oculta: [
    "los correos de las cuentas ficticias, enmascarados",
    "la franja de ejercicio del incidente de la siembra (desactivada en la base local; el video dice en todo momento que los datos son ficticios)",
    "las esperas de carga, los ingresos al panel y el envío de la solicitud que se atiende (se recortan)",
  ],
  antes: restablecer,
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo usar Puente · 2 de 2",
        titulo: "En tu celular y para organizaciones",
        puntos: ["Instalar, sin señal y modo voz", "Registrar una organización", "Verificar, tomar y responder un caso"],
        pie: "Todavía no atiende emergencias reales",
        imagen: "acopio-1600.webp",
      },
      narracion:
        "Segunda parte, con datos ficticios en una copia local. Puente todavía no atiende emergencias reales: si estás en peligro, llama al 123.",
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Por publicar: instalar",
      userAgent: UA_IPHONE,
      narracion: "Esto está listo, todavía por publicar. Para instalar Puente, toca el botón y sigue los pasos de tu teléfono.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Instalar la app" }))],
          [0.45, () => tocar(p, boton(p, /Instalar Puente en este celular/))],
          [0.7, () => enfocar(texto(p, /Añadir a pantalla de inicio/))],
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
        "Sin internet, debería salir una pantalla con el número, tu ubicación y un mensaje listo. Para llamar necesitas señal de telefonía. Pruébala antes, en modo avión.",
      acciones: revisada((p, a) =>
        guion(a, [
          [
            0.02,
            async () => {
              await p.context().setOffline(true);
              await p.reload();
            },
          ],
          [0.2, () => enfocar(p.getByRole("link", { name: "Llamar al 123 (Colombia)" }))],
          [0.36, () => tocar(p, p.locator("#ubicar"))],
          [0.5, () => enfocar(p.locator("#mensaje"))],
          [0.66, () => enfocar(texto(p, /Para llamar no necesitas internet/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/en-tu-celular?pais=CO",
      titulo: "Por publicar: voz",
      narracion: "El modo voz es opcional. Dices atrapado, ayuda o llamar, y abre la pantalla. No llama por ti, y puede fallar en tu teléfono.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: /Modo voz/ }))],
          [0.3, () => enfocar(texto(p, /Puedes decir/))],
          [0.6, () => enfocar(texto(p, /No llama por ti/))],
          [0.8, () => enfocar(texto(p, /Puede no funcionar/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/ayudar/registro",
      titulo: "Registrar organización",
      css: OCULTAR_CAMPO_CORREO,
      scriptInicial: OCULTAR_CORREOS_EN_TEXTO,
      preparar: async (p, a) => {
        // La solicitud que la organización atenderá más adelante.
        await hastaRevision(p, a);
        await p.locator("#consentimiento").click();
        await boton(p, /Enviar solicitud/).click();
        caso.seguimiento = await enlaceDeSeguimiento(p);
        await a.irA("/ayudar/registro");
      },
      narracion: "Una organización se registra en tres pasos: quién es, en qué puede ayudar y el acuerdo de datos. Queda pendiente de aprobación.",
      acciones: revisada((p, a) =>
        guion(a, [
          [
            0,
            async () => {
              const clave = process.env.DEMO_COORD_PASSWORD ?? "";
              await p.getByLabel(/Nombre de la organización/).pressSequentially(ORGANIZACION, { delay: 20 });
              await p.getByLabel(/persona de contacto/).fill("Persona Ficticia");
              await p.getByLabel(/^Correo/).fill(CORREO_ORG);
              await p.locator('input[type="password"]').fill(clave);
              await p.getByLabel(/Qué puede aportar/).fill("Entregamos agua y alimentos en barrios de ladera.");
            },
          ],
          [0.3, () => tocar(p, boton(p, /^Continuar/))],
          [0.42, () => tocar(p, p.getByLabel("Agua potable"))],
          [0.5, () => tocar(p, p.getByLabel("Alimentos"))],
          [0.58, () => tocar(p, boton(p, /^Continuar/))],
          [0.68, () => tocar(p, p.locator('input[type="checkbox"]').last())],
          [0.76, () => tocar(p, boton(p, /^Registrar organización/))],
          [0.86, () => enfocar(texto(p, /quedó registrada/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel/organizaciones",
      titulo: "Coordinación aprueba",
      scriptInicial: OCULTAR_CORREOS,
      preparar: async (p, a) => {
        await entrarAlPanel(p, a);
        await a.irA("/panel/organizaciones");
      },
      narracion: "Coordinación revisa el registro y lo aprueba. Con la aprobación básica, el contacto es mediado: no se ven teléfonos. Sin aprobación, no puede tomar casos.",
      acciones: revisada((p, a) => {
        const fila = p.locator("li.rounded-xl").filter({ hasText: ORGANIZACION });
        return guion(a, [
          [0, () => enfocar(fila)],
          [0.4, () => tocar(p, fila.getByRole("button", { name: /Aprobar \(básica/ }))],
          [0.7, () => enfocar(fila.getByText("básica", { exact: true }))],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Verificar el caso",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanel,
      narracion: "Coordinación también verifica el caso que llegó. Verificar le toca a coordinación, no a la organización.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelCaso(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.35, () => tocar(p, t.getByRole("button", { name: /Verificar caso/ }))],
          [0.7, () => enfocar(t.getByText(/Verificado/))],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Tomar el caso",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarComoOrganizacion,
      narracion: "La organización aprobada entra a su panel, ve el caso con su prioridad y toma las dos necesidades.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelCaso(p);
        const tomar = () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first());
        return guion(a, [
          [0, () => enfocar(t)],
          [0.5, tomar],
          [0.75, tomar],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Responder",
      scriptInicial: OCULTAR_CORREOS,
      preparar: abrirHilo,
      narracion: "Para responder, abre una conversación dentro de la web. Ninguna de las partes ve el teléfono de la otra. Ahí pregunta lo que necesita saber.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /no ves ni compartes/))],
          [0.3, () => enfocar(p.locator("textarea"))],
          [0.45, () => escribirYEnviar(p, MENSAJE)],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/seguimiento",
      titulo: "La persona contesta",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion: "Quien pidió ayuda lee el mensaje en su enlace privado, y contesta ahí mismo, sin crear ninguna cuenta.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /Recibimos su caso/))],
          [0.35, () => enfocar(p.locator("textarea"))],
          [0.45, () => escribirYEnviar(p, RESPUESTA)],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Cerrar la entrega",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarComoOrganizacion,
      narracion: "Cuando va en camino, marca la necesidad en progreso. Al entregar, la completa.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelCaso(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.25, () => tocar(p, t.getByRole("button", { name: /Marcar en progreso/ }).first())],
          [0.6, () => tocar(p, t.getByRole("button", { name: /^Completar/ }).first())],
          [0.95, () => enfocar(t.getByText("Resuelto", { exact: true }).first())],
        ]);
      }),
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Dónde va hoy",
        titulo: "Falta quien lo use de verdad",
        puntos: ["Todavía no atiende emergencias reales", "No hay rescatistas conectados ni alianzas", "Instalar, voz y sin internet: por publicar"],
        pie: "Si estás en peligro, llama al 123",
        imagen: "entrega-1600.webp",
      },
      narracion:
        "Ese es el recorrido. Hoy Puente no atiende emergencias reales y no hay rescatistas conectados ni alianzas. Buscamos organizaciones para un piloto.",
    },
  ],
};

export default capitulo;

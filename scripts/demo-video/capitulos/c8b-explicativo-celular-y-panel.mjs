// @ts-check
/**
 * Capítulo 8b: cómo usar Puente, parte 2: en el celular (instalar, sin señal, voz), el registro de una
 * organización y el panel de ejemplo: verificar, tomar, responder y cerrar un caso ficticio.
 * Instancia local de la app unida, sin datos reales: el registro se recorre pero NO se envía, al panel se
 * entra con la cuenta de ejemplo y en el hilo solo hay respuestas fijas. La solicitud que se atiende se
 * envía fuera de cámara, así este capítulo no depende de haber grabado c8a. Ver README, "Grabar c8".
 */
import { enfocar, guion, tocar } from "../lib/guion.mjs";
import { OCULTAR_CORREOS, OCULTAR_CORREOS_EN_TEXTO } from "../lib/panel-local.mjs";
import {
  UA_IPHONE,
  abrirHiloDelVisitante,
  boton,
  botonPanelDeEjemplo,
  cargarSinConexion,
  entrarAlPanelDeEjemplo,
  enviarSolicitudFueraDeCamara,
  esperarPanel,
  restablecerSiembra,
  revisada,
  tarjetaDelVisitante,
  texto,
  visible,
} from "../lib/recorrido.mjs";

const LOCAL = "http://localhost:3942";
const BASE_DB = "puente_video_r2_c8";
const UBICACION = { latitude: 5.0689, longitude: -75.5174, accuracy: 20 };
const ORGANIZACION = "Colectivo Ficticio La Ladera";
/** Correo ficticio (dominio .invalid) que se escribe en el registro; no llega a enviarse. */
const CORREO_ORG = "laladera.ficticia@puente.invalid";
const caso = { seguimiento: "" };
/** El correo se escribe en un formulario: se ve como puntos. */
const OCULTAR_CAMPO_CORREO = 'input[type="email"]{-webkit-text-security:disc}';

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c8b-explicativo-celular-y-panel",
  titulo: "Cómo usar Puente (2 de 2): celular y organizaciones",
  aviso: "Datos ficticios · Voz sintética (IA)",
  base: LOCAL,
  oculta: [
    "los correos de las cuentas ficticias, enmascarados",
    "las esperas de carga, los ingresos al panel y el envío de la solicitud que se atiende (se recortan)",
  ],
  antes: () => restablecerSiembra(BASE_DB),
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo usar Puente · 2 de 2",
        titulo: "En tu celular y para organizaciones",
        puntos: ["Instalar, sin señal y modo voz", "Registro de una organización", "Panel de ejemplo: verificar, tomar y responder"],
        pie: "Todavía no atiende emergencias reales",
        imagen: "acopio-1600.webp",
      },
      narracion:
        "Segunda parte: un proyecto completo, sin datos reales, grabado en una copia local. Puente todavía no atiende emergencias reales: si estás en peligro, llama al 123.",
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
      preparar: cargarSinConexion,
      ubicacion: UBICACION,
      narracion:
        "Sin internet, debería salir una pantalla con el número, tu ubicación y un mensaje listo. Para llamar necesitas señal de telefonía. Pruébala antes, en modo avión.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("link", { name: "Llamar al 123 (Colombia)" }))],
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
      titulo: "Registro de organización",
      css: OCULTAR_CAMPO_CORREO,
      scriptInicial: OCULTAR_CORREOS_EN_TEXTO,
      narracion: "Una organización ve el registro en tres pasos: quién es, en qué puede ayudar y el acuerdo de datos. Sin datos reales, el registro no se envía.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(visible(p, /no se envía/))],
          [
            0.2,
            async () => {
              await p.getByLabel(/Nombre de la organización/).pressSequentially(ORGANIZACION, { delay: 20 });
              await p.getByLabel(/persona de contacto/).fill("Persona Ficticia");
              await p.getByLabel(/^Correo/).fill(CORREO_ORG);
              await p.locator('input[type="password"]').fill("clave-ficticia-de-video");
              await p.getByLabel(/Qué puede aportar/).fill("Entregamos agua y alimentos en barrios de ladera.");
            },
          ],
          [0.42, () => tocar(p, boton(p, /^Continuar/))],
          [0.52, () => tocar(p, p.getByLabel("Agua potable"))],
          [0.6, () => tocar(p, p.getByLabel("Alimentos"))],
          [0.68, () => tocar(p, boton(p, /^Continuar/))],
          [0.85, () => enfocar(boton(p, /Registro no disponible sin datos reales/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/demo/panel",
      titulo: "El panel de ejemplo",
      scriptInicial: OCULTAR_CORREOS,
      preparar: async (p, a) => {
        // La solicitud ficticia que se atenderá en las escenas siguientes.
        caso.seguimiento = await enviarSolicitudFueraDeCamara(p, a);
        await a.irA("/demo/panel");
      },
      narracion: "Para ver el trabajo de coordinación hay un panel de ejemplo. Entras sin clave, con una cuenta ficticia.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(p.getByRole("heading", { name: "Panel de ejemplo" }))],
          [
            0.55,
            async () => {
              await tocar(p, botonPanelDeEjemplo(p));
              await esperarPanel(p);
              await enfocar(p.getByRole("heading", { name: /Coordinación/ }));
            },
          ],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel/organizaciones",
      titulo: "Organizaciones",
      scriptInicial: OCULTAR_CORREOS,
      preparar: async (p, a) => {
        await entrarAlPanelDeEjemplo(p, a);
        await a.irA("/panel/organizaciones");
      },
      narracion: "Coordinación ve las organizaciones registradas. Aquí hay una de ejemplo, con aprobación básica: el contacto es mediado y no se ven teléfonos.",
      acciones: revisada((p, a) => {
        const fila = p.locator("li.rounded-xl").filter({ hasText: "Cruz de Ayuda (ejemplo)" }).first();
        return guion(a, [
          [0, () => enfocar(fila)],
          [0.55, () => enfocar(fila.getByText("básica", { exact: true }))],
          [0.8, () => enfocar(fila.getByRole("button", { name: /Revocar/ }))],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Verificar el caso",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanelDeEjemplo,
      narracion: "Un caso ficticio, enviado con una función todavía por publicar, aparece en el panel. Coordinación lo revisa y lo verifica.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelVisitante(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.55, () => tocar(p, t.getByRole("button", { name: /Verificar caso/ }))],
          [0.82, () => enfocar(t.getByText(/Verificado/))],
        ]);
      }),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Tomar el caso",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanelDeEjemplo,
      narracion: "La cuenta de la organización de ejemplo ve el caso con su prioridad y toma las dos necesidades.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelVisitante(p);
        const tomar = () => tocar(p, t.getByRole("button", { name: /Tomar caso/ }).first());
        return guion(a, [
          [0, () => enfocar(t)],
          [0.45, tomar],
          [0.72, tomar],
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
      narracion: "Para responder hay una conversación dentro de la web. En estos casos solo hay respuestas fijas: se elige una, no se escribe.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(texto(p, /no ves ni compartes/))],
          [0.35, () => enfocar(texto(p, /solo se envían respuestas de prueba/))],
          [0.6, () => tocar(p, boton(p, /cuántas personas son/))],
          [0.85, () => enfocar(p.locator("main ul li").filter({ hasText: /cuántas personas son/ }).first())],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/seguimiento",
      titulo: "Por publicar: contestar",
      preparar: async (_p, a) => a.irA(caso.seguimiento),
      narracion: "Quien pidió ayuda lee el mensaje en su enlace privado y contesta con un toque, sin crear ninguna cuenta.",
      acciones: revisada((p, a) =>
        guion(a, [
          [0, () => enfocar(visible(p, /cuántas personas son/))],
          [0.42, () => tocar(p, boton(p, /^Somos 3/))],
          [0.75, () => enfocar(visible(p, /somos 3 personas/))],
        ]),
      ),
    },
    {
      tipo: "movil",
      camara: true,
      ruta: "/panel",
      titulo: "Cerrar la entrega",
      scriptInicial: OCULTAR_CORREOS,
      preparar: entrarAlPanelDeEjemplo,
      narracion: "En el panel, la necesidad se marca en progreso y, al entregar, se completa. Es un caso de prueba: nadie va a ir.",
      acciones: revisada((p, a) => {
        const t = tarjetaDelVisitante(p);
        return guion(a, [
          [0, () => enfocar(t)],
          [0.3, () => tocar(p, t.getByRole("button", { name: /Marcar en progreso/ }).first())],
          [0.6, () => tocar(p, t.getByRole("button", { name: /^Completar/ }).first())],
          [0.92, () => enfocar(t.getByText("Resuelto", { exact: true }).first())],
        ]);
      }),
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Dónde va hoy",
        titulo: "Falta quien lo use de verdad",
        puntos: ["Todavía no atiende emergencias reales", "No hay rescatistas conectados ni alianzas", "Por publicar: instalar, voz, sin internet y enviar casos ficticios"],
        pie: "Si estás en peligro, llama al 123",
        imagen: "entrega-1600.webp",
      },
      narracion:
        "Ese es el recorrido. Hoy Puente no atiende emergencias reales y no hay rescatistas conectados ni alianzas. Buscamos organizaciones para un piloto.",
    },
  ],
};

export default capitulo;

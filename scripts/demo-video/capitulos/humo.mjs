// @ts-check
/** Capítulo de PRUEBA DE HUMO: una escena móvil real (portada) y una diapositiva. No es un video final. */

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "humo",
  titulo: "Prueba de humo del generador",
  soloPrueba: true,
  escenas: [
    {
      tipo: "movil",
      ruta: "/",
      acciones: async (_pagina, ayudas) => {
        await ayudas.esperar(800);
        await ayudas.scrollSuave(500, 1400);
        await ayudas.esperar(2800); // la voz dura ~6,6 s: la pantalla debe moverse casi todo ese tiempo (límite de congelado)
      },
      narracion: "Esta es la portada de Puente, vista en un teléfono. Es una demo técnica con datos de ejemplo.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Prueba",
        titulo: "Demo técnica, no un servicio de emergencia",
        puntos: ["Datos de ejemplo", "Código abierto AGPL-3.0", "Voz sintética, sin música"],
        pie: "puente-ayuda.vercel.app",
      },
      narracion: "Si estás en peligro, llama primero al número de emergencias de tu país.",
    },
  ],
};

export default capitulo;

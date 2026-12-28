/**
 * De lo que se oyó a qué hacer. Puro: ni navegador ni red. Ante dos palabras manda la más grave
 * ("ayuda, estoy atrapado" abre la pantalla de atrapado). Ningún comando marca ni envía nada.
 */
import { numerosDelShellPara } from "@/components/shell-v2/numero-del-shell";
import { rutaConPais } from "@/components/sos-atrapado/rutas";
import { RUTAS_ATRAPADO } from "@/components/sos-atrapado/textos";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";

export type Comando = "atrapado" | "ubicacion" | "llamar" | "ayuda";

const PATRONES: readonly [Comando, RegExp][] = [
  ["atrapado", /\b(atrapad[oa]s?|encerrad[oa]s?)\b/],
  ["ubicacion", /\b(donde estoy|donde me encuentro|ubicacion)\b/],
  ["llamar", /\b(llama|llamar|llamen|emergencias?)\b/],
  ["ayuda", /\b(ayuda|ayudame|ayudenme|auxilio|socorro)\b/],
];

export function interpretarComando(oido: string): Comando | null {
  const plano = oido.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return PATRONES.find(([, patron]) => patron.test(plano))?.[0] ?? null;
}

/** "123" -> "1 2 3": leído dígito a dígito, como se marca. */
const deletreado = (numero: string) => numero.split("").join(" ");

export interface AccionVoz {
  /** Pantalla a abrir, o null si se queda donde está. */
  ruta: string | null;
  /** Lo que se lee en voz alta y se muestra. */
  decir: string;
  /** ¿Mostrar el botón gigante de llamar en el panel de voz? */
  mostrarLlamada: boolean;
}

/** `pais` null = nadie lo ha dicho: se usa Colombia NOMBRÁNDOLA, nunca en silencio. */
export function accionDeComando(comando: Comando, pais: string | null): AccionVoz {
  const codigo = pais ?? "CO";
  const numeros = numerosDelShellPara(codigo);
  const sinCerteza = resolverNumerosEmergencia(codigo).estado === "sin-certeza";
  const numero = sinCerteza
    ? `No sé el número de ese lugar. Prueba el ${numeros.map(deletreado).join(" o el ")}.`
    : `El número ${etiquetaDeLugar(codigo)} es el ${deletreado(numeros[0])}.`;
  const otroPais = pais === null ? " Si estás en otro país, cámbialo en la pantalla." : "";
  const llamada = `${numero} Toca el botón para llamar; yo no puedo marcar por ti.${otroPais}`;

  switch (comando) {
    case "llamar":
      return { ruta: null, mostrarLlamada: true, decir: llamada };
    case "atrapado":
      return { ruta: rutaConPais(RUTAS_ATRAPADO.inicio, codigo), mostrarLlamada: false, decir: `Abrí la pantalla para personas atrapadas. ${llamada}` };
    case "ubicacion":
      return { ruta: rutaConPais(RUTAS_ATRAPADO.ubicacion, codigo), mostrarLlamada: false, decir: "Abrí la pantalla de ubicación. Toca «Buscar mi ubicación»." };
    case "ayuda":
      return { ruta: rutaConPais("/sos", codigo), mostrarLlamada: false, decir: `Abrí la pantalla de emergencia. ${llamada}` };
  }
}

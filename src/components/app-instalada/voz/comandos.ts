/**
 * De lo que se oyó a qué hacer. Puro: ni navegador ni red. Ante dos palabras manda la más grave
 * ("ayuda, estoy atrapado" abre la pantalla de atrapado). Ningún comando marca ni envía nada.
 */
import { numerosDelShellPara } from "@/components/shell-v2/numero-del-shell";
import { rutaConPais } from "@/components/sos-atrapado/rutas";
import { RUTAS_ATRAPADO } from "@/components/sos-atrapado/textos";
import { AVISO_NUMERO_SIN_CURAR, resolverNumerosEmergencia } from "@/content/emergencia";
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

export interface BotonDeLlamada {
  numero: string;
  texto: string;
}

/**
 * Botones `tel:` del panel: mismos números que el resto del sitio. El país solo rotula si el primero es
 * SU número: en un país sin certeza, el 112 de respaldo no se presenta como local.
 */
export function botonesDeLlamada(codigo: string): BotonDeLlamada[] {
  const hayLocal = resolverNumerosEmergencia(codigo).estado !== "sin-certeza";
  return numerosDelShellPara(codigo).map((numero, i) => ({
    numero,
    texto: hayLocal && i === 0 ? `Llamar al ${numero} (${etiquetaDeLugar(codigo)})` : `Llamar al ${numero}`,
  }));
}

function fraseDelNumero(codigo: string): string {
  const numeros = numerosDelShellPara(codigo);
  const { estado } = resolverNumerosEmergencia(codigo);
  if (estado === "sin-certeza") return `No sé el número de ese lugar. Prueba el ${numeros.map(deletreado).join(" o el ")}.`;
  const local = `El número ${etiquetaDeLugar(codigo)} es el ${deletreado(numeros[0])}.`;
  return estado === "sin-curar" ? `${local} ${AVISO_NUMERO_SIN_CURAR}` : local;
}

/**
 * `pais` null = nadie lo ha dicho: se usa Colombia NOMBRÁNDOLA, nunca en silencio. `guardado`: el país
 * no lo trae la pantalla sino la elección guardada en el teléfono, y hay que decirlo.
 */
export function accionDeComando(comando: Comando, pais: string | null, guardado = false): AccionVoz {
  const codigo = pais ?? "CO";
  const deDondeSale =
    pais === null
      ? " Si estás en otro país, cámbialo en la pantalla."
      : guardado
        ? " Uso el país que guardaste; puedes cambiarlo en «Voz y pantalla sin conexión»."
        : "";
  const llamada = `${fraseDelNumero(codigo)} Toca el botón para llamar; yo no puedo marcar por ti.${deDondeSale}`;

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

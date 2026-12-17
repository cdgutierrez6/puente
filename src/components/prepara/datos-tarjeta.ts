/**
 * Datos de la tarjeta de supervivencia (T10.13). NO tiene textos de consejo propios.
 *
 * Las 5 líneas salen de `lineasDeTarjeta` (src/content/atrapado/tarjeta-5-lineas.ts), que a su vez las
 * pide a `resolverConsejos`: la misma puerta y los mismos datos que usará `/sos/atrapado`. Si una
 * línea no pasa la puerta (sin fuente, sin estado, con frase prohibida), la tarjeta sale con menos
 * líneas en vez de mostrar algo sin respaldo.
 *
 * Se usan datos explícitos (`DATOS_TARJETA`) y no `DATOS_REGISTRADOS` porque hoy `CONSEJOS_REGISTRADOS`
 * está vacío: quien dueña `resolver.ts` aún no registra `CONSEJOS_ATRAPADO`. Cuando lo registre, estos
 * datos y los del registro darán las mismas 5 líneas (lo vigila `tarjeta.test.ts`).
 */
import { lineasDeTarjeta, ENCABEZADO_TARJETA, PIE_TARJETA, ROTULO_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { resolverNumerosEmergencia, RESPALDO_GLOBAL } from "@/content/emergencia";
import { CONSEJOS_ATRAPADO, FUENTES_ATRAPADO, FECHA_REDACCION } from "@/content/guias/consejos/CO/atrapado";
import { REVISIONES } from "@/content/guias/revisiones";
import { rellenarPlaceholders, resolverConsejos, type DatosGuia, type FuenteMostrable } from "@/content/guias/resolver";

export const DATOS_TARJETA: DatosGuia = {
  consejos: CONSEJOS_ATRAPADO,
  revisiones: REVISIONES,
  fuentes: FUENTES_ATRAPADO,
};

/** La imagen se publica como archivo estático: tiene que salir igual todos los días, sin depender de la fecha. */
const HOY_DE_REFERENCIA = FECHA_REDACCION;

/** La tarjeta impresa es para Colombia: el número y la guía (UNGRD) son colombianos. */
const PAIS_DE_LA_TARJETA = "CO";

export interface TarjetaAtrapado {
  /** "Si hay riesgo para tu vida, llama al 123." — el número local va primero. */
  encabezado: string;
  lineas: string[];
  /** Aviso de que el texto es provisional y no tiene firma de experto. */
  rotulo: string;
  pie: string;
  /** Fuentes de las líneas, sin repetir. */
  fuentes: FuenteMostrable[];
}

function numeroDeEmergencia(): string {
  const numeros = resolverNumerosEmergencia(PAIS_DE_LA_TARJETA);
  return numeros.estado === "sin-certeza" ? RESPALDO_GLOBAL.join(" o ") : numeros.registro.numeroPrincipal;
}

export function construirTarjeta(datos: DatosGuia = DATOS_TARJETA): TarjetaAtrapado {
  const resultado = resolverConsejos(
    "SISMO",
    "atrapado",
    { pais: PAIS_DE_LA_TARJETA, idioma: "es", hoy: HOY_DE_REFERENCIA },
    datos,
  );
  const mostrables = resultado.estado === "publicada" ? resultado.consejos : [];
  const encabezado = rellenarPlaceholders(ENCABEZADO_TARJETA, {
    NUMERO_EMERGENCIA: numeroDeEmergencia(),
    ENTIDAD_SISMOLOGICA: null,
  });
  if (encabezado === null) throw new Error("El encabezado de la tarjeta trae un placeholder sin valor");

  const fuentesPorUrl = new Map<string, FuenteMostrable>();
  for (const m of mostrables) for (const f of m.fuentes) fuentesPorUrl.set(f.url, f);

  return {
    encabezado,
    lineas: lineasDeTarjeta(mostrables),
    rotulo: ROTULO_TARJETA,
    pie: PIE_TARJETA,
    fuentes: [...fuentesPorUrl.values()],
  };
}

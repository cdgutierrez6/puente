import { Suspense } from "react";
import { SimulacroBanner } from "@/components/SimulacroBanner";

/** Lo más que la página espera al aviso antes de pintarse sin él. */
export const PLAZO_AVISO_MS = 1000;

const TARDE = Symbol("tarde");

/** La promesa, o `TARDE` si no llega dentro del plazo. Limpia el reloj en ambos casos. */
async function conPlazo<T>(promesa: Promise<T>, ms: number): Promise<T | typeof TARDE> {
  const reloj: { id?: ReturnType<typeof setTimeout> } = {};
  const plazo = new Promise<typeof TARDE>((resolver) => {
    reloj.id = setTimeout(() => resolver(TARDE), ms);
  });
  try {
    return await Promise.race([promesa, plazo]);
  } finally {
    clearTimeout(reloj.id);
  }
}

/**
 * El aviso de simulacro va en el PRIMER pintado, no después: si llega por streaming, empuja hacia abajo
 * «Pedir ayuda» y «Llamar» cuando la persona ya iba a tocarlos. Por eso se espera su lectura (cacheada)
 * antes de pintar. Si la BD no responde en `PLAZO_AVISO_MS`, la página sale sin él y el aviso llega
 * luego por `Suspense`: una BD lenta nunca retiene el 123.
 */
export async function SimulacroBannerEnSuSitio({ plegable = false }: { plegable?: boolean } = {}) {
  const banda = Promise.resolve(SimulacroBanner({ plegable }));
  const aTiempo = await conPlazo(banda, PLAZO_AVISO_MS);
  if (aTiempo !== TARDE) return aTiempo;
  return <Suspense fallback={null}>{banda}</Suspense>;
}

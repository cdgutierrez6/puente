import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { ipDe } from "@/lib/ip";
import { log } from "@/lib/log";
import {
  CACHE_CORTO,
  CACHE_ERROR,
  LIMITE_GEO,
  cacheControlDatos,
  esVersionValida,
  leerDeDisco,
  type LeerArchivo,
  type ManifiestoGeo,
} from "@/core/geo/lectura";

/**
 * Núcleo común de /api/geo: limita, valida la versión pedida y sirve el JSON estático tal cual
 * (sin parsear ni volver a serializar: son bytes ya construidos y con `sha256` en el manifiesto).
 *
 * Por qué es una ruta y no solo `public/`: los estáticos de `public/` salen con caché genérica y
 * sin tope por IP; aquí fijamos la caché por versión y el rate-limit que pide la tarea. Esta ruta
 * NO llama a ningún servicio externo ni recibe coordenadas: lee disco y nada más.
 */

const JSON_UTF8 = "application/json; charset=utf-8";

const noEncontrado = (mensaje: string) =>
  Response.json({ error: mensaje }, { status: 404, headers: { "Cache-Control": CACHE_ERROR } });

/** Qué archivo pide la ruta, decidido por ella a partir del manifiesto ya leído. */
export type Resolucion =
  | {
      tipo: "archivo";
      rutaRelativa: string;
      /** true cuando el manifiesto NO garantiza el archivo (p. ej. un ADM1 que quizá no existe): ausente = 404, no 503. */
      ausenteEs404?: boolean;
    }
  | { tipo: "no-existe"; mensaje: string };

export async function servirGeo(
  req: Request,
  ambito: string,
  resolver: (manifiesto: ManifiestoGeo) => Resolucion,
  leer: LeerArchivo = leerDeDisco,
): Promise<Response> {
  // Fail-abierto como /api/mapa: dato público de solo lectura, y el CDN absorbe casi todo.
  const limite = await consumirLimite({
    clave: `geo:${ipDe(req)}`,
    ...LIMITE_GEO,
    alFallar: "abrir",
    ambito,
  });
  if (!limite.permitido) return respuestaLimite(limite, "Demasiadas solicitudes.");

  const versionPedida = new URL(req.url).searchParams.get("v");
  if (versionPedida !== null && !esVersionValida(versionPedida)) return noEncontrado("Versión inválida.");

  try {
    const textoManifiesto = await leer("manifiesto.json");
    if (textoManifiesto === null) return noEncontrado("Aún no hay datos geográficos publicados.");
    const manifiesto = JSON.parse(textoManifiesto) as ManifiestoGeo;

    // Una versión vieja o inventada no se sirve: el cliente vuelve a pedir el manifiesto.
    if (versionPedida !== null && versionPedida !== manifiesto.version) {
      return noEncontrado("Esa versión ya no está vigente. Vuelve a pedir el manifiesto.");
    }

    const resolucion = resolver(manifiesto);
    if (resolucion.tipo === "no-existe") return noEncontrado(resolucion.mensaje);

    const cuerpo = await leer(resolucion.rutaRelativa);
    if (cuerpo === null && resolucion.ausenteEs404) return noEncontrado("No hay datos para esa zona.");
    if (cuerpo === null) {
      // El manifiesto promete un archivo que no está: falla de publicación, no "no hay datos".
      log.conPeticion(req).error("geo.archivo_faltante", { ambito, ruta: resolucion.rutaRelativa });
      return Response.json(
        { error: "No se pudo cargar la información geográfica." },
        { status: 503, headers: { "Cache-Control": CACHE_ERROR } },
      );
    }
    return new Response(cuerpo, {
      status: 200,
      headers: {
        "Content-Type": JSON_UTF8,
        "Cache-Control": cacheControlDatos(versionPedida, manifiesto.version),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    log.conPeticion(req).error("geo.error", { ambito, err });
    return Response.json(
      { error: "No se pudo cargar la información geográfica." },
      { status: 503, headers: { "Cache-Control": CACHE_ERROR } },
    );
  }
}

/** El manifiesto se sirve por la misma vía, con caché corta (la versión vigente puede cambiar). */
export async function servirManifiesto(req: Request, leer: LeerArchivo = leerDeDisco): Promise<Response> {
  const respuesta = await servirGeo(req, "geo-manifiesto", () => ({ tipo: "archivo", rutaRelativa: "manifiesto.json" }), leer);
  if (respuesta.status === 200) respuesta.headers.set("Cache-Control", CACHE_CORTO);
  return respuesta;
}

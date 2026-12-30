/**
 * Código del service worker, servido en /sw.js (src/app/sw.js/route.ts). Escrito a mano y mínimo:
 *
 *  - NO usa Cache Storage ni IndexedDB: no guarda páginas, API, panel, seguimiento ni datos de nadie,
 *    y por eso no puede quedarse sirviendo una versión vieja de la app;
 *  - solo interviene en NAVEGACIONES y solo si la red falla (un 404 o 500 del servidor pasa tal cual);
 *  - lo único que "lleva guardado" es la pantalla de emergencia, incrustada en su propio texto.
 *
 * La versión es la huella del contenido: si cambia un número o un texto, cambian los bytes de /sw.js
 * y el navegador instala el nuevo (skipWaiting + claim: sin esperar a cerrar la app).
 *
 * La pantalla va con su propia CSP, más estricta que la del sitio: nada externo, y solo el script y
 * el estilo de ese documento (por huella, porque una respuesta guardada no puede llevar un nonce nuevo).
 */
import { createHash } from "node:crypto";
import { ESTILOS_SIN_CONEXION, htmlSinConexion, scriptSinConexion } from "./pantalla-sin-conexion";

const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("base64");

export function construirServiceWorker(sinDatosReales = false): { codigo: string; version: string } {
  const script = scriptSinConexion();
  const html = htmlSinConexion(script, sinDatosReales);
  const csp = [
    "default-src 'none'",
    `script-src 'sha256-${sha256(script)}'`,
    `style-src 'sha256-${sha256(ESTILOS_SIN_CONEXION)}'`,
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
  const version = createHash("sha256").update(html + csp).digest("hex").slice(0, 12);

  const codigo = `// Puente: pantalla de emergencia sin conexión. No guarda páginas ni datos.
const VERSION=${JSON.stringify(version)};
const PANTALLA=${JSON.stringify(html)};
const CABECERAS={"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":${JSON.stringify(csp)},"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Puente-Sin-Conexion":VERSION};
self.addEventListener("install",()=>{self.skipWaiting()});
self.addEventListener("activate",(e)=>{e.waitUntil((async()=>{
  if(self.registration.navigationPreload)await self.registration.navigationPreload.enable();
  await self.clients.claim();
})())});
self.addEventListener("fetch",(e)=>{
  if(e.request.mode!=="navigate"||e.request.method!=="GET")return;
  e.respondWith((async()=>{
    try{return (await e.preloadResponse)||(await fetch(e.request))}
    catch{return new Response(PANTALLA,{status:200,headers:CABECERAS})}
  })());
});
`;
  return { codigo, version };
}

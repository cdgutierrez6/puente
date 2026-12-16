import { servirManifiesto } from "./servir";

/** GET /api/geo — manifiesto: versión vigente, países publicados, tamaños y atribución. */
export async function GET(req: Request) {
  return servirManifiesto(req);
}

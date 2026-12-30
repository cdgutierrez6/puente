import { construirServiceWorker } from "@/components/app-instalada/service-worker";
import { esModoDemo } from "@/lib/modo";

let memo: ReturnType<typeof construirServiceWorker> | undefined;

/** /sw.js. `no-cache`: el navegador siempre pregunta, así ninguna instalación se queda en una versión vieja. */
export function GET(): Response {
  memo ??= construirServiceWorker(esModoDemo());
  return new Response(memo.codigo, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}

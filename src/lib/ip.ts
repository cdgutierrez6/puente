/**
 * IP del cliente para rate-limit/auditoría — FUENTE ÚNICA (la usan todas las superficies públicas).
 *
 * NO es un control de seguridad fuerte: los headers `x-real-ip`/`x-forwarded-for` sólo son
 * confiables si NUESTRO edge (Vercel/proxy) los fija y descarta los que envíe el cliente.
 * Preferimos `x-real-ip` (lo pone el edge) y, si sólo hay XFF, tomamos el hop MÁS A LA DERECHA
 * (el más cercano a nosotros), no el del cliente. El control robusto (Redis + IP del edge) es
 * deuda F5 (ver docs/DEUDA.md).
 */
export function ipDe(req: Request): string {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const hops = fwd.split(",").map((s) => s.trim()).filter(Boolean);
    if (hops.length) return hops[hops.length - 1]!;
  }
  return "desconocida";
}

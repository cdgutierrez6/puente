/**
 * Firmas de revisión (append-only) y su verificación (T10.4; 10b §6.2-6.4, §7).
 *
 * Una firma vale solo para el texto exacto que la persona leyó: se ata al hash del texto. Si el
 * texto cambia, el hash cambia y la firma deja de contar sin que nadie tenga que acordarse.
 */
import { FASES_DE_ATRAPAMIENTO, type Consejo, type Revision, type RolRevision, type TextoLocalizado } from "./tipos";

/**
 * Firmas existentes. Hoy vacío: no hay revisor humano nombrado (10b §7). Solo se AÑADE; una firma
 * equivocada se contrarresta con otra posterior del mismo rol (resultado "rechazado"), nunca se borra.
 */
export const REVISIONES: readonly Revision[] = [];

// ── SHA-256 puro: este módulo también lo importan componentes de cliente, y `node:crypto` no ──
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
  0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
  0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
  0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
  0xc67178f2,
]);

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function sha256Hex(entrada: string): string {
  const bytes = new TextEncoder().encode(entrada);
  const bloques = Math.ceil((bytes.length + 9) / 64);
  const datos = new Uint8Array(bloques * 64);
  datos.set(bytes);
  datos[bytes.length] = 0x80;
  const vista = new DataView(datos.buffer);
  vista.setUint32(datos.length - 8, Math.floor((bytes.length * 8) / 0x100000000));
  vista.setUint32(datos.length - 4, (bytes.length * 8) >>> 0);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  for (let b = 0; b < bloques; b++) {
    for (let i = 0; i < 16; i++) w[i] = vista.getUint32(b * 64 + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = bb;
      bb = a;
      a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/**
 * Hash del texto que firma la persona: texto y textoCorto, es + en. El separador evita que mover una frase de un
 * idioma al otro dé el mismo hash. Cualquier cambio de un carácter invalida la firma.
 */
export function hashDelTexto(texto: TextoLocalizado, textoCorto?: TextoLocalizado): string {
  // textoCorto también lo lee el usuario (tarjeta SOS): si no entra en el hash, quedaría sin firmar.
  return sha256Hex(
    [texto.es, texto.en ?? "", textoCorto?.es ?? "", textoCorto?.en ?? ""].join("\u0000"),
  );
}

/**
 * Roles que deben haber aprobado para publicar (10b §6.4 #2 y §7 etapa 5). `idioma-en` NO está
 * aquí a propósito: un inglés sin firma no bloquea el español, solo se deja de servir el inglés
 * y se cae a español con aviso (10b §6.3). Ver `inglesFirmado`.
 */
export function rolesRequeridos(consejo: Consejo): RolRevision[] {
  const roles: RolRevision[] = ["contenido", "idioma-es"];
  // Etapa 5 de 10b §7: la fase de atrapamiento exige además revisión legal (no-promesa).
  if (FASES_DE_ATRAPAMIENTO.includes(consejo.fase)) roles.push("legal");
  return roles;
}

/**
 * Para un rol: la firma que cuenta es la ÚLTIMA (por fecha, y a igual fecha la última registrada)
 * sobre ESTA versión y ESTE texto. Si la última es "cambios" o "rechazado", el rol no está cubierto.
 */
function firmaVigenteDelRol(consejo: Consejo, rol: RolRevision, revisiones: readonly Revision[]): Revision | null {
  const hash = hashDelTexto(consejo.texto, consejo.textoCorto);
  const delRol = revisiones
    .map((r, indice) => ({ r, indice }))
    .filter(({ r }) => r.consejoId === consejo.id && r.version === consejo.version && r.rol === rol && r.hashTexto === hash)
    .sort((x, y) => (x.r.fecha === y.r.fecha ? x.indice - y.indice : x.r.fecha < y.r.fecha ? -1 : 1));
  const ultima = delRol.at(-1)?.r;
  return ultima?.resultado === "aprobado" ? ultima : null;
}

export type ResultadoFirmas =
  | { firmado: true; firmas: Revision[] }
  | { firmado: false; faltan: RolRevision[]; motivo: string };

/**
 * ¿Tiene el consejo todas las firmas vigentes? Además exige que las personas de `contenido` e
 * `idioma-es` sean distintas: dos firmas de la misma persona son una sola mirada.
 */
export function firmasVigentes(consejo: Consejo, revisiones: readonly Revision[] = REVISIONES): ResultadoFirmas {
  const roles = rolesRequeridos(consejo);
  const firmas: Revision[] = [];
  const faltan: RolRevision[] = [];
  for (const rol of roles) {
    const f = firmaVigenteDelRol(consejo, rol, revisiones);
    if (f) firmas.push(f);
    else faltan.push(rol);
  }
  if (faltan.length) return { firmado: false, faltan, motivo: `faltan firmas vigentes: ${faltan.join(", ")}` };
  const contenido = firmas.find((f) => f.rol === "contenido")!.revisor.trim().toLowerCase();
  const idioma = firmas.find((f) => f.rol === "idioma-es")!.revisor.trim().toLowerCase();
  if (contenido === idioma) {
    return { firmado: false, faltan: ["idioma-es"], motivo: "contenido e idioma-es los firmó la misma persona" };
  }
  return { firmado: true, firmas };
}

/** "Revisada por [organización] el [fecha]" (10b §6.3): la firma más reciente del rol `contenido`. */
export function etiquetaDeRevision(firmas: readonly Revision[]): string {
  const contenido = firmas.find((f) => f.rol === "contenido");
  if (!contenido) return "";
  return `Revisada por ${contenido.organizacion ?? contenido.revisor} el ${contenido.fecha}`;
}

/** ¿Se puede servir el texto en inglés? Solo si hay texto en inglés Y una firma `idioma-en` vigente. */
export function inglesFirmado(consejo: Consejo, revisiones: readonly Revision[] = REVISIONES): boolean {
  return Boolean(consejo.texto.en) && firmaVigenteDelRol(consejo, "idioma-en", revisiones) !== null;
}

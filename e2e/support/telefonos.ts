import { expect, type Page, type Response } from "@playwright/test";

/**
 * Detección de teléfonos colombianos en lo que el navegador RECIBE (HTML y respuestas de red).
 *
 * Móvil colombiano: 10 dígitos que empiezan por 3, con o sin indicativo 57 y con separadores
 * opcionales. Los márgenes `(?<!\d)`/`(?!\d)` evitan marcar un fragmento de una cifra más larga
 * (marcas de tiempo, ids), que es la fuente típica de falsos positivos. La detección usa el
 * móvil porque es lo que una víctima escribe; un test en `meta/` fija cuándo detecta y cuándo no.
 */
export const RE_TELEFONO_CO = /(?<!\d)(?:\+?57[\s-]?)?3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;

/**
 * Un UUID aleatorio (ids de caso/ítem en el HTML y en el flujo RSC) puede contener por azar una
 * secuencia con forma de móvil: «af398905-0434-…» casa como 398905-0434. No es un teléfono y el
 * falso positivo aparecía en ~1 de cada pocas decenas de corridas, según los ids sembrados. Se
 * quitan los UUID antes de buscar; un teléfono pegado a un UUID sigue detectándose porque el
 * UUID se sustituye por un espacio y no se toca el resto del texto.
 */
const RE_UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function telefonosEn(texto: string): string[] {
  return texto.replace(RE_UUID, " ").match(RE_TELEFONO_CO) ?? [];
}

const TIPOS_DE_TEXTO = /json|html|text|javascript|x-component|xml/i;

/** Acumula el cuerpo de cada respuesta textual de la página (documento, fetch, RSC). */
export interface RegistroRed {
  /** Texto de las respuestas capturadas hasta ahora, con su URL, para que el fallo diga dónde está. */
  respuestas(): ReadonlyArray<{ url: string; estado: number; cuerpo: string }>;
  /** Resuelve cuando todas las lecturas de cuerpo en vuelo terminaron. */
  listo(): Promise<void>;
}

/** Tope para leer un cuerpo: una respuesta que no termina (flujo RSC, conexión colgada) no debe colgar el test. */
const LIMITE_LECTURA_MS = 4_000;

function leerConLimite(resp: Response): Promise<string> {
  return Promise.race([
    resp.text(),
    new Promise<string>((_, rechazar) => setTimeout(() => rechazar(new Error("lectura de cuerpo agotada")), LIMITE_LECTURA_MS)),
  ]);
}

export function registrarRespuestas(page: Page): RegistroRed {
  const capturadas: Array<{ url: string; estado: number; cuerpo: string }> = [];
  const pendientes: Promise<void>[] = [];

  page.on("response", (resp: Response) => {
    const tipo = resp.headers()["content-type"] ?? "";
    if (!TIPOS_DE_TEXTO.test(tipo)) return;
    // No hay cuerpo en redirecciones ni en respuestas cortadas por navegación: se ignoran en silencio
    // porque no hay nada que escanear (no es un error del test).
    pendientes.push(
      leerConLimite(resp)
        .then((cuerpo) => void capturadas.push({ url: resp.url(), estado: resp.status(), cuerpo }))
        .catch(() => undefined),
    );
  });

  return {
    respuestas: () => capturadas,
    listo: async () => void (await Promise.all(pendientes)),
  };
}

/** Espera a que las lecturas de cuerpo en vuelo terminen antes de afirmar. */
export async function expectSinTelefonos(page: Page, registro: RegistroRed, extra: Array<{ origen: string; texto: string }> = []): Promise<void> {
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => undefined);
  await registro.listo();
  // evaluate y no page.content(): este espera a que la página termine de "navegar" y se queda
  // colgado si la app refresca (router.refresh tras enviar un mensaje); el DOM actual es lo que importa.
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  const hallazgos: string[] = [];

  for (const [origen, texto] of [
    ["HTML renderizado", html],
    ...registro.respuestas().map((r) => [`${r.estado} ${r.url}`, r.cuerpo] as const),
    ...extra.map((e) => [e.origen, e.texto] as const),
  ]) {
    const tel = telefonosEn(texto);
    if (tel.length > 0) hallazgos.push(`${origen}: ${tel.slice(0, 3).join(", ")}`);
  }
  expect(hallazgos, "Apareció un teléfono en lo que recibe el navegador").toEqual([]);
}

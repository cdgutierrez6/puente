// @ts-check
/**
 * Lanza Chromium aunque la revisión que espera la versión instalada de Playwright no esté
 * descargada: usa la más reciente que haya en la caché local de Playwright.
 */
import { chromium } from "playwright";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

/** @returns {string | undefined} ruta a chrome.exe de la revisión más nueva, si existe */
function chromiumEnCache() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), "AppData", "Local", "ms-playwright");
  if (!existsSync(cache)) return undefined;
  const revisiones = readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const r of revisiones) {
    const exe = join(cache, r, "chrome-win64", "chrome.exe");
    if (existsSync(exe)) return exe;
    const exe2 = join(cache, r, "chrome-win", "chrome.exe");
    if (existsSync(exe2)) return exe2;
  }
  return undefined;
}

/**
 * @param {string[]} [args] banderas de Chromium (p. ej. --force-device-scale-factor para grabar en alta resolución)
 * @returns {Promise<import("playwright").Browser>}
 */
export async function lanzarNavegador(args = []) {
  try {
    return await chromium.launch({ args });
  } catch {
    return chromium.launch({ args, executablePath: chromiumEnCache() });
  }
}

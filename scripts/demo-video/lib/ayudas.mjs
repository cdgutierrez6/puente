// @ts-check
/**
 * Ayudas de interacción para las `acciones` de cada escena: cursor falso visible, movimiento y
 * scroll suaves, clic por texto. Todo es de solo lectura salvo lo que el capítulo pida explícitamente;
 * los capítulos NO deben enviar formularios en producción.
 */

import { esBaseLocal } from "./config.mjs";

/**
 * Textos de botones que ENVÍAN, entran o mueven dinero. Solo se pulsan en una instancia local de siembra:
 * contra producción un clic así crearía datos reales o iniciaría sesión (regla del repo: producción es de solo lectura).
 */
export const TEXTO_DE_ENVIO = /enviar|publicar|confirmar|entrar|ingresar|iniciar sesi[oó]n|pagar|donar|aportar|suscribir/i;

/** @param {string | RegExp} texto */
const textoPlano = (texto) => (typeof texto === "string" ? texto : texto.source);

/**
 * Lanza si la acción no es admisible contra esa base. Pura: se prueba sin navegador.
 * @param {string} base @param {"escribir" | "clic"} accion @param {string | RegExp} [texto]
 */
export function exigirAccionPermitida(base, accion, texto = "") {
  if (esBaseLocal(base)) return;
  if (accion === "escribir") throw new Error(`escribirLento está prohibido contra ${base}: solo se escribe en una instancia local (3921-3929 / 3941-3949)`);
  if (TEXTO_DE_ENVIO.test(textoPlano(texto))) throw new Error(`clicPorTexto("${textoPlano(texto)}") parece un envío y ${base} no es una instancia local (3921-3929 / 3941-3949)`);
}

/** Script inyectado en cada documento: círculo que sigue al mouse y onda al hacer clic. */
export const SCRIPT_CURSOR = `(() => {
  if (window.__cursorFalso) return;
  window.__cursorFalso = true;
  const leer = (k, d) => { try { const v = sessionStorage.getItem(k); return v === null ? d : Number(v); } catch { return d; } };
  const guardar = (k, v) => { try { sessionStorage.setItem(k, String(v)); } catch {} };
  const montar = () => {
    const c = document.createElement('div');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;left:0;top:0;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:rgba(255,255,255,.92);border:3px solid #0b1220;box-shadow:0 0 0 3px rgba(45,212,191,.95),0 6px 16px rgba(0,0,0,.45);z-index:2147483647;pointer-events:none;will-change:transform;';
    const poner = (x, y) => { c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; guardar('__cx', x); guardar('__cy', y); };
    poner(leer('__cx', innerWidth * 0.5), leer('__cy', innerHeight * 0.75));
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => poner(e.clientX, e.clientY), true);
    addEventListener('mousedown', (e) => {
      const o = document.createElement('div');
      o.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:4px solid rgba(45,212,191,.95);z-index:2147483646;pointer-events:none;';
      document.documentElement.appendChild(o);
      const a = o.animate([{ transform: 'scale(.6)', opacity: 1 }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
      a.onfinish = () => o.remove();
    }, true);
  };
  if (document.documentElement) montar(); else addEventListener('DOMContentLoaded', montar);
})();`;

/** @param {number} ms */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @typedef {object} Ayudas
 * @property {string} base URL base de la demo (sin barra final)
 * @property {(segundos: number) => Promise<void>} hastaSegundo espera hasta que pasen `segundos` desde que empezaron las acciones (para sincronizar con la voz)
 * @property {(fraccion: number) => Promise<void>} hastaFraccionDeVoz igual, como fracción (0-1) de la duración de la narración
 * @property {number} duracionVoz duración de la narración de la escena (s); 0 si no se conoce
 * @property {(ms: number) => Promise<void>} esperar
 * @property {(ruta: string) => Promise<void>} irA navega a base + ruta y espera a que asiente
 * @property {(px: number, ms?: number) => Promise<void>} scrollSuave desplaza `px` (negativo = arriba)
 * @property {(texto: string | RegExp, ms?: number) => Promise<void>} scrollSuaveA centra el primer elemento con ese texto
 * @property {(texto: string | RegExp, ms?: number) => Promise<void>} moverA mueve el cursor sobre el elemento con ese texto
 * @property {(texto: string | RegExp, opciones?: { esperaDespues?: number }) => Promise<void>} clicPorTexto
 * @property {(selector: string, texto: string, ms?: number) => Promise<void>} escribirLento escribe en un campo SIN enviar
 */

/**
 * @param {import("playwright").Page} pagina
 * @param {string} base
 * @param {number} [duracionVoz] duración de la narración de la escena, para sincronizar acciones con la voz
 * @returns {Ayudas}
 */
export function crearAyudas(pagina, base, duracionVoz = 0) {
  const inicio = Date.now();
  const vp = pagina.viewportSize() ?? { width: 1280, height: 720 };
  let pos = { x: vp.width * 0.5, y: vp.height * 0.75 };

  /** @param {number} x @param {number} y @param {number} ms */
  async function moverMouse(x, y, ms = 700) {
    const pasos = Math.max(1, Math.round(ms / 16));
    const { x: x0, y: y0 } = pos;
    for (let i = 1; i <= pasos; i++) {
      const p = i / pasos;
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      await pagina.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e);
      await dormir(16);
    }
    pos = { x, y };
  }

  /** @param {number} dy @param {number} ms */
  async function scrollSuave(dy, ms = 1200) {
    await pagina.evaluate(
      ({ dy, ms }) =>
        new Promise((fin) => {
          const y0 = window.scrollY;
          const t0 = performance.now();
          const paso = (/** @type {number} */ t) => {
            const p = Math.min(1, (t - t0) / ms);
            const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            window.scrollTo({ top: y0 + dy * e, behavior: "instant" });
            if (p < 1) requestAnimationFrame(paso);
            else fin(undefined);
          };
          requestAnimationFrame(paso);
        }),
      { dy, ms },
    );
  }

  /** @param {string | RegExp} texto */
  function localizar(texto) {
    const nombre = typeof texto === "string" ? new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : texto;
    return pagina.getByRole("button", { name: nombre }).or(pagina.getByRole("link", { name: nombre })).or(pagina.getByText(nombre)).first();
  }

  /** Lleva el elemento a la zona media de la pantalla con scroll suave y devuelve su caja. */
  /** @param {import("playwright").Locator} loc @param {number} ms */
  async function centrar(loc, ms = 1000) {
    await loc.waitFor({ state: "visible", timeout: 15000 });
    let caja = await loc.boundingBox();
    if (!caja) throw new Error("elemento sin caja visible");
    const centro = caja.y + caja.height / 2;
    if (centro < vp.height * 0.15 || centro > vp.height * 0.85) {
      await scrollSuave(centro - vp.height * 0.45, ms);
      await dormir(150);
      caja = await loc.boundingBox();
      if (!caja) throw new Error("elemento sin caja tras el scroll");
    }
    return caja;
  }

  /** @param {number} segundos */
  const hastaSegundo = async (segundos) => dormir(Math.max(0, inicio + segundos * 1000 - Date.now()));

  return {
    base,
    duracionVoz,
    hastaSegundo,
    hastaFraccionDeVoz: (fraccion) => hastaSegundo(fraccion * duracionVoz),
    esperar: dormir,
    async irA(ruta) {
      await pagina.goto(base + ruta, { waitUntil: "load", timeout: 45000 });
      await pagina.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => undefined);
      await dormir(400);
    },
    scrollSuave,
    async scrollSuaveA(texto, ms = 1000) {
      await centrar(localizar(texto), ms);
    },
    async moverA(texto, ms = 700) {
      const caja = await centrar(localizar(texto));
      await moverMouse(caja.x + caja.width / 2, caja.y + caja.height / 2, ms);
    },
    async clicPorTexto(texto, opciones = {}) {
      exigirAccionPermitida(base, "clic", texto);
      const caja = await centrar(localizar(texto));
      await moverMouse(caja.x + caja.width / 2, caja.y + caja.height / 2);
      await dormir(150);
      await pagina.mouse.down();
      await dormir(90);
      await pagina.mouse.up();
      await dormir(opciones.esperaDespues ?? 900);
    },
    async escribirLento(selector, texto, ms = 1200) {
      exigirAccionPermitida(base, "escribir");
      const campo = pagina.locator(selector).first();
      const caja = await centrar(campo);
      await moverMouse(caja.x + caja.width / 2, caja.y + caja.height / 2);
      await campo.click();
      await campo.pressSequentially(texto, { delay: Math.max(20, ms / Math.max(1, texto.length)) });
    },
  };
}

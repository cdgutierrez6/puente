// @ts-check
/** Diapositivas HTML simples (fondo oscuro, texto grande, alto contraste), pensadas para 1280x720. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MARCA, RAIZ, ROTULO_IMAGEN_IA } from "./config.mjs";

/**
 * @typedef {object} Diapositiva
 * @property {string} titulo
 * @property {string[]} [puntos] viñetas cortas (máx. 5 recomendado)
 * @property {string} [etiqueta] texto pequeño sobre el título (p. ej. "Hoja de ruta")
 * @property {string} [pie] línea final (p. ej. la dirección de la demo)
 * @property {string} [imagen] archivo de public/portada usado de fondo; SIEMPRE sale rotulado como hecho con IA
 */

const esc = (/** @type {string} */ t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * @param {Diapositiva} d
 * @returns {string} documento HTML completo
 */
export function renderDiapositiva(d) {
  // Incrustada como data: porque setContent no puede leer archivos. El velo oscuro mantiene el contraste del texto.
  const fondo = d.imagen ? `data:image/webp;base64,${readFileSync(join(RAIZ, "public/portada", d.imagen)).toString("base64")}` : "";
  const puntos = (d.puntos ?? []).map((p) => `<li>${esc(p)}</li>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
html,body{width:1280px;height:720px;background:#${MARCA.fondo};color:#fff;font-family:"Segoe UI",Arial,sans-serif}
main{width:1280px;height:720px;padding:72px 96px;display:flex;flex-direction:column;justify-content:center;gap:28px;
 background:radial-gradient(ellipse at 15% 10%,#${MARCA.marco} 0%,#${MARCA.fondo} 65%);animation:entra .5s ease-out both}
.etiqueta{color:#${MARCA.acento};font-size:28px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
h1{font-size:68px;line-height:1.1;font-weight:800}
ul{list-style:none;padding:0;display:flex;flex-direction:column;gap:16px}
li{font-size:38px;line-height:1.25;padding-left:44px;position:relative}
li::before{content:"";position:absolute;left:0;top:.42em;width:18px;height:18px;border-radius:50%;background:#${MARCA.acento}}
.pie{color:#e3e9f5;font-size:38px;font-weight:700}
main.foto{background:linear-gradient(90deg,rgba(11,18,32,.92) 0%,rgba(11,18,32,.74) 55%,rgba(11,18,32,.35) 100%),url(${fondo}) center/cover}
.ia{position:fixed;top:48px;right:40px;padding:8px 16px;border-radius:8px;background:#000;font-size:26px;font-weight:700}
@keyframes entra{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
/* Revelado escalonado: la diapositiva se mueve durante sus primeros ~3 s (no es una imagen congelada). */
.etiqueta,h1,li,.pie{animation:entra .6s ease-out both}
h1{animation-delay:.5s}
li:nth-child(1){animation-delay:1.2s}li:nth-child(2){animation-delay:1.9s}li:nth-child(3){animation-delay:2.6s}li:nth-child(n+4){animation-delay:3.2s}
.pie{animation-delay:3.6s}
</style></head><body><main${fondo ? ' class="foto"' : ""}>
${fondo ? `<div class="ia">${esc(ROTULO_IMAGEN_IA)}</div>` : ""}
${d.etiqueta ? `<div class="etiqueta">${esc(d.etiqueta)}</div>` : ""}
<h1>${esc(d.titulo)}</h1>
${puntos ? `<ul>${puntos}</ul>` : ""}
${d.pie ? `<div class="pie">${esc(d.pie)}</div>` : ""}
</main></body></html>`;
}

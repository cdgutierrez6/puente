// @ts-check
/**
 * Utilidades para grabar el panel de organizaciones en una instancia LOCAL con datos de ejemplo.
 * Nada aquí toca producción: la base del capítulo se valida en capitulo.mjs (localhost:3921-3929 / 3941-3949).
 */
import { esBaseLocal } from "./config.mjs";
import { ejecutar } from "./proc.mjs";

/** Contenedor Docker de Postgres y base de la copia local de video (nombres de infraestructura, no secretos). */
const CONTENEDOR_DB = "puente-db";
const USUARIO_DB = "puente";
const BASE_DB = "puente_video";

/**
 * Script (para `scriptInicial`) que tapa en pantalla cualquier correo ficticio visible: reemplaza el texto
 * por puntos en todo nodo de texto, también los que React pinte más tarde. También oculta el indicador
 * del servidor de desarrollo de Next (<nextjs-portal>): no es parte del producto y a veces muestra "1 Issue".
 */
export const OCULTAR_CORREOS = `(() => {
  const re = /[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+/;
  const reg = new RegExp(re.source, 'g');
  const limpiar = (raiz) => {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(reg, '••••••••');
    // Lo que también se VE: valor y texto de ayuda de los campos, título y etiqueta accesible.
    for (const el of raiz.querySelectorAll('input, textarea, [title], [aria-label]')) {
      for (const a of ['value', 'placeholder', 'title', 'aria-label']) {
        const v = el.getAttribute(a);
        if (v && re.test(v)) el.setAttribute(a, v.replace(reg, '••••••••'));
      }
      if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && re.test(el.value || '')) el.value = el.value.replace(reg, '••••••••');
    }
  };
  const arrancar = () => { const st = document.createElement('style'); st.textContent = 'nextjs-portal{display:none!important}'; document.head.appendChild(st); limpiar(document.body); new MutationObserver(() => limpiar(document.body)).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) arrancar(); else addEventListener('DOMContentLoaded', arrancar);
})();`;

/**
 * Variante para pantallas donde el correo se ESCRIBE y se envía: enmascara solo el texto pintado, nunca el valor
 * de los campos (cambiarlo cambiaría lo que se envía). Los campos se tapan aparte, con CSS.
 */
export const OCULTAR_CORREOS_EN_TEXTO = `(() => {
  const re = /[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+/g;
  const limpiar = () => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const v = n.nodeValue.replace(re, '••••••••'); if (v !== n.nodeValue) n.nodeValue = v; }
  };
  const arrancar = () => { limpiar(); new MutationObserver(limpiar).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) arrancar(); else addEventListener('DOMContentLoaded', arrancar);
})();`;

/**
 * Pulsa "Entrar como coordinador de ejemplo" (no escribe nada) y espera a /panel.
 * @param {import("playwright").Page} pagina
 * @param {import("./ayudas.mjs").Ayudas} ayudas
 */
export async function entrarComoCoordinadorDeEjemplo(pagina, ayudas) {
  // Iniciar sesión contra producción está prohibido: el capítulo debe declarar `base` local.
  if (!esBaseLocal(ayudas.base)) throw new Error(`entrarComoCoordinadorDeEjemplo solo corre contra una instancia local (3921-3929 / 3941-3949), no ${ayudas.base}`);
  await ayudas.irA("/ingresar");
  await pagina.getByRole("button", { name: /coordinador de ejemplo/i }).click();
  await pagina.waitForURL(/\/panel/, { timeout: 90000 });
  await pagina.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined);
}

/**
 * Id de la sesión de relay ABIERTA con más mensajes en la base local de video. No se imprime.
 * @returns {Promise<string>}
 */
export async function idRelayAbierto() {
  const sql = `select s.id from relay_session s where s."estado"='ABIERTA' order by (select count(*) from relay_message m where m."sessionId"=s.id) desc limit 1`;
  const { stdout } = await ejecutar("docker", ["exec", CONTENEDOR_DB, "psql", "-U", USUARIO_DB, "-d", BASE_DB, "-tA", "-c", sql]);
  const id = stdout.trim();
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("No hay una sesión de relay ABIERTA en la base local de video (¿se sembró el demo?)");
  return id;
}

/**
 * Deja la copia local como la sembró el demo: borra los reclamos activos que alguien tomó en una
 * grabación anterior (los de la siembra tienen hilo de relay y se conservan) y devuelve esos casos a NUEVO.
 * Así "Tomar caso" es reproducible. Solo toca la base local de video.
 * @returns {Promise<void>}
 */
export async function restablecerCasosTomados() {
  const sql = `with d as (delete from reclamo r where r."estado"='ACTIVO' and not exists (select 1 from relay_session s where s."reclamoId"=r.id) returning r."itemId") update item_de_ayuda set "estado"='NUEVO' where id in (select "itemId" from d) and "estado"='ASIGNADO'`;
  await ejecutar("docker", ["exec", CONTENEDOR_DB, "psql", "-U", USUARIO_DB, "-d", BASE_DB, "-v", "ON_ERROR_STOP=1", "-c", sql]);
}

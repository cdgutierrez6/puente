/**
 * Pantalla de emergencia sin conexión: UN documento HTML autocontenido (sin CSS, JS ni imágenes
 * aparte) que el service worker lleva dentro y muestra cuando una página no carga por falta de red.
 *
 * Se GENERA desde el registro de emergencias para que no exista una segunda copia de los números:
 * cambiar un número cambia este documento, el service worker y por tanto la versión que se instala.
 *
 * Reglas:
 *  - no asume país: sin `?pais=` ni país guardado ofrece primero el de Colombia DICIENDO que es solo
 *    para Colombia (es donde opera Puente y el local va primero), luego los de respaldo, y pide elegir;
 *  - un país sin número confirmado nunca se nombra junto a un número: el 112 de respaldo no es suyo;
 *  - el HTML sin JavaScript ya trae esos botones;
 *  - sin datos reales (`sinDatosReales`) dice también que todavía no atiende emergencias;
 *  - no hace ninguna petición y lo único que guarda es el país que la persona elige aquí.
 */
import { enlaceSms } from "@/components/sos/compartir";
import { NADIE_RESPONDE, ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import { OPCIONES_PAIS } from "@/content/emergencia/paises";
import { PAIS_NO_ENCONTRADO_PARAM, PAIS_POR_DEFECTO_PARAM, resolverNumerosEmergencia, type NumerosParaMostrar } from "@/content/emergencia";
import { UMBRAL_APROXIMADA_M } from "@/lib/geoloc/precision";
import { NOMBRE_SIN_LUGAR } from "./nombres";
import { CLAVE_PAIS } from "./pais-recordado";

export interface NumerosDePais {
  nombre: string;
  /** false = no hay dato del país: `numeros` son de respaldo y no se rotulan con su nombre. */
  local: boolean;
  numeros: { numero: string; etiqueta: string | null }[];
  aviso: string | null;
}

function datosDe(nombre: string, n: NumerosParaMostrar): NumerosDePais {
  if (n.estado === "sin-certeza") {
    return { nombre, local: false, numeros: n.respaldoGlobal.map((numero) => ({ numero, etiqueta: null })), aviso: n.aviso };
  }
  const { registro } = n;
  const principal = { numero: registro.numeroPrincipal, etiqueta: null };
  const otros =
    n.estado === "sin-curar"
      ? n.respaldoGlobal.map((numero) => ({ numero, etiqueta: null }))
      : registro.servicios
          .filter((s) => s.numero !== registro.numeroPrincipal)
          .map((s) => ({ numero: s.numero, etiqueta: s.etiqueta }));
  return { nombre, local: true, numeros: [principal, ...otros], aviso: n.estado === "sin-curar" ? n.aviso : null };
}

/** Un bloque por país ofrecido, más "XX" (no encontrado), que es también el de "todavía no se sabe". */
export function datosDeEmergencia(): Record<string, NumerosDePais> {
  const datos: Record<string, NumerosDePais> = {};
  for (const p of OPCIONES_PAIS) datos[p.codigo] = datosDe(p.nombre, resolverNumerosEmergencia(p.codigo));
  datos[PAIS_NO_ENCONTRADO_PARAM] = datosDe(NOMBRE_SIN_LUGAR, resolverNumerosEmergencia(null));
  return datos;
}

export const TEXTOS_SIN_CONEXION = {
  titulo: "Sin conexión",
  explicacion:
    "No se pudo abrir la página. Esta pantalla de emergencia ya estaba en tu teléfono. Puente no recibe nada desde aquí y no puede asegurar que alguien te responda.",
  llamar: "Para llamar no necesitas internet, sí señal de telefonía.",
  pais: "País donde estás",
  elegir: "Elige tu país",
  sinElegir: "No sabemos en qué país estás. Elígelo arriba para ver su número.",
  siColombia: "Si estás en Colombia: llamar al",
  otroPais: "En otro país, elígelo arriba. Si no lo sabes, prueba:",
  respaldo: "Números de respaldo. No son números confirmados de tu país.",
  guardado: "El país que elijas queda guardado en este teléfono.",
  ubicacion: "Ver mi ubicación",
  buscando: "Buscando tu ubicación. Sin internet puede tardar.",
  sinUbicacion: "El teléfono no pudo dar tu ubicación. Escribe abajo dónde estás.",
  imprecisa: "La ubicación es muy poco precisa. No la mostramos para no confundir a quien te busque.",
  referencia: "Dónde estás (barrio, calle, algo que se vea cerca)",
  mensaje: "Tu mensaje",
  sms: "Abrir mensaje de texto",
  smsAyuda: "El mensaje solo sale cuando tú tocas enviar.",
  copiar: "Copiar el mensaje",
  copiado: "Copiado.",
  noCopiado: "No se pudo copiar. Selecciona el texto y cópialo a mano.",
  reintentar: "Volver a intentar abrir la página",
} as const;

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const botonLlamar = (numero: string, principal: boolean, texto = "Llamar al") =>
  `<a class="boton ${principal ? "rojo" : "borde"}" href="tel:${numero}">${texto} ${numero}</a>`;

export const ESTILOS_SIN_CONEXION = `
:root{color-scheme:light dark;--fondo:#fff;--tinta:#111;--linea:#6b665c;--rojo:#b42318;--enlace:#0b5563}
@media (prefers-color-scheme:dark){:root{--fondo:#111;--tinta:#f5f5f5;--linea:#a8a29e;--enlace:#7dd3e0}}
*{box-sizing:border-box}
body{margin:0;background:var(--fondo);color:var(--tinta);font:1rem/1.45 system-ui,sans-serif}
main{max-width:36rem;margin:0 auto;padding:1rem max(1rem,env(safe-area-inset-right)) 2rem max(1rem,env(safe-area-inset-left))}
h1{font-size:1.5rem;margin:.25rem 0}h2{font-size:1.25rem;margin:1.5rem 0 .5rem}
label{display:block;font-weight:600;margin:.75rem 0 .25rem}
select,input,textarea{width:100%;min-height:48px;font:inherit;color:var(--tinta);background:var(--fondo);border:2px solid var(--linea);border-radius:10px;padding:.5rem}
textarea{min-height:7rem}
.boton{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;margin:.6rem 0;padding:.5rem 1rem;border-radius:12px;border:2px solid var(--enlace);background:transparent;color:var(--enlace);font:inherit;font-weight:700;text-align:center;text-decoration:none;cursor:pointer}
.rojo{min-height:80px;font-size:1.35rem;background:var(--rojo);border-color:var(--rojo);color:#fff}
.otro{display:inline-flex;align-items:center;min-height:44px;color:var(--enlace)}
:focus-visible{outline:3px solid var(--enlace);outline-offset:2px}
.dato{font:700 1.4rem ui-monospace,monospace;overflow-wrap:anywhere}
`;

/** El número de Colombia que se ofrece, rotulado, cuando nadie ha dicho dónde está. Sale del registro. */
const numeroDeColombia = () => datosDeEmergencia()[PAIS_POR_DEFECTO_PARAM].numeros[0].numero;

/** Script de la pantalla. JavaScript literal a propósito: corre sin paquetes ni transpilación. */
export function scriptSinConexion(): string {
  const cfg = {
    clave: CLAVE_PAIS,
    datos: datosDeEmergencia(),
    desconocido: PAIS_NO_ENCONTRADO_PARAM,
    colombia: numeroDeColombia(),
    maxRadio: UMBRAL_APROXIMADA_M,
    smsBase: enlaceSms(""),
    t: TEXTOS_SIN_CONEXION,
  };
  // "<" escapado: ningún dato puede cerrar la etiqueta <script>.
  const json = JSON.stringify(cfg).replace(/</g, "\\u003c");
  return `(function(){
var C=${json};
function el(id){return document.getElementById(id)}
function guardado(){try{return localStorage.getItem(C.clave)}catch(e){return null}}
function guardar(v){try{if(v)localStorage.setItem(C.clave,v);else localStorage.removeItem(C.clave)}catch(e){}}
function normal(v){if(!v)return null;v=v.toUpperCase();if(v==="COL")v="CO";return Object.prototype.hasOwnProperty.call(C.datos,v)?v:C.desconocido}
var pais=normal(new URLSearchParams(location.search).get("pais"))||normal(guardado());
var lectura=null;
var lista=el("pais");
function pintarNumeros(){
var d=C.datos[pais||C.desconocido];
el("donde").textContent=d.local?"Números de "+d.nombre:pais?C.t.respaldo:C.t.sinElegir;
var caja=el("numeros");caja.textContent="";
function boton(numero,clase,texto){var a=document.createElement("a");a.href="tel:"+numero;a.className=clase;a.textContent=texto;caja.appendChild(a)}
if(!pais){boton(C.colombia,"boton rojo",C.t.siColombia+" "+C.colombia);var p=document.createElement("p");p.textContent=C.t.otroPais;caja.appendChild(p)}
d.numeros.forEach(function(n,i){
if(n.etiqueta)boton(n.numero,"otro",n.etiqueta+": llamar al "+n.numero);
else boton(n.numero,"boton "+(pais&&i===0?"rojo":"borde"),"Llamar al "+n.numero+(d.local&&i===0?" ("+d.nombre+")":""))});
el("aviso").textContent=d.aviso||""}
function mensaje(){
var d=C.datos[pais||C.desconocido];
var local=d.local?"al "+d.numeros[0].numero:"a la línea de emergencias";
var m="Estoy en una emergencia. Llámame, o llama "+local+" por mí.";
var ref=el("referencia").value.trim();
if(ref)m+=" Estoy en: "+ref+".";
if(lectura)m+=" Mi ubicación: "+lectura.texto+" (margen de unos "+lectura.radio+" metros, leída a las "+lectura.hora+"). Pega esos números en la búsqueda de un mapa.";
else m+=" No pude obtener mi ubicación.";
el("mensaje").value=m;el("sms").href=C.smsBase+encodeURIComponent(m)}
if(pais)lista.value=pais;
// La elección recién hecha manda: si la dirección traía ?pais=, se corrige para que reintentar no vuelva al anterior.
function corregirDireccion(){try{var u=new URL(location.href);if(!u.searchParams.has("pais"))return;if(pais)u.searchParams.set("pais",pais);else u.searchParams.delete("pais");history.replaceState(null,"",u.href)}catch(e){}}
lista.addEventListener("change",function(){pais=lista.value||null;guardar(pais);corregirDireccion();pintarNumeros();mensaje()});
el("referencia").addEventListener("input",mensaje);
el("ubicar").addEventListener("click",function(){
var estado=el("estado");lectura=null;el("coordenadas").textContent="";estado.textContent=C.t.buscando;mensaje();
function sin(){estado.textContent=C.t.sinUbicacion}
if(!navigator.geolocation){sin();return}
navigator.geolocation.getCurrentPosition(function(p){
var radio=Math.ceil(p.coords.accuracy);
if(!(radio<=C.maxRadio)){estado.textContent=C.t.imprecisa;return}
var h=new Date();
lectura={texto:p.coords.latitude.toFixed(5)+", "+p.coords.longitude.toFixed(5),radio:radio,hora:("0"+h.getHours()).slice(-2)+":"+("0"+h.getMinutes()).slice(-2)};
el("coordenadas").textContent=lectura.texto;estado.textContent="Margen de unos "+radio+" metros.";mensaje()},sin,{enableHighAccuracy:true,timeout:20000,maximumAge:0})});
el("copiar").addEventListener("click",function(){
var caja=el("mensaje"),res=el("copiado");
function fallo(){caja.focus();caja.select();res.textContent=C.t.noCopiado}
if(!navigator.clipboard){fallo();return}
navigator.clipboard.writeText(caja.value).then(function(){res.textContent=C.t.copiado},fallo)});
el("reintentar").addEventListener("click",function(){location.reload()});
pintarNumeros();mensaje();
el("con-js").hidden=false;
})();`;
}

export function htmlSinConexion(script: string = scriptSinConexion(), sinDatosReales = false): string {
  const t = TEXTOS_SIN_CONEXION;
  const respaldo = datosDeEmergencia()[PAIS_NO_ENCONTRADO_PARAM];
  const opciones = [...OPCIONES_PAIS, { codigo: PAIS_NO_ENCONTRADO_PARAM, nombre: NOMBRE_SIN_LUGAR }]
    .map((p) => `<option value="${p.codigo}">${escapar(p.nombre)}</option>`)
    .join("");
  return `<!doctype html>
<html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t.titulo} · Puente</title><style>${ESTILOS_SIN_CONEXION}</style></head>
<body><main>
<h1>${t.titulo}</h1>
<label for="pais">${t.pais}</label>
<select id="pais"><option value="">${t.elegir}</option>${opciones}</select>
<p id="donde" role="status"></p>
<div id="numeros">${botonLlamar(numeroDeColombia(), true, t.siColombia)}<p>${t.otroPais}</p>${respaldo.numeros.map((n) => botonLlamar(n.numero, false)).join("")}</div>
<p id="aviso">${escapar(respaldo.aviso ?? "")}</p>
<p>${t.llamar} ${t.guardado}</p>
<p>${t.explicacion}</p>${sinDatosReales ? `\n<p><strong>${ROTULO_PROYECTO}. ${NADIE_RESPONDE}</strong></p>` : ""}
<div id="con-js" hidden>
<h2>${t.ubicacion}</h2>
<button type="button" class="boton borde" id="ubicar">${t.ubicacion}</button>
<p class="dato" id="coordenadas" translate="no"></p>
<p id="estado" role="status"></p>
<label for="referencia">${t.referencia}</label><input id="referencia" maxlength="120" autocomplete="off">
<label for="mensaje">${t.mensaje}</label><textarea id="mensaje" readonly></textarea>
<a class="boton borde" id="sms" href="${enlaceSms("")}">${t.sms}</a>
<p>${t.smsAyuda}</p>
<button type="button" class="boton borde" id="copiar">${t.copiar}</button>
<p id="copiado" role="status"></p>
</div>
<button type="button" class="boton borde" id="reintentar">${t.reintentar}</button>
</main><script>${script}</script></body></html>`;
}

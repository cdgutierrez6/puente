# Linea base visual y de peso de la v1 (T0.1)

Medida el 2026-12-15 sobre el commit `58d64f6` (rama `feat/puente-v2`), build de produccion
(`next build` + `next start`, Turbopack), modo `PUENTE_MODO=demo`. Se midio un `git archive` de
HEAD, no el arbol de trabajo, para que el trabajo en curso de otras tareas no contamine la v1.

Se repite con: `npx tsx scripts/baseline-visual.ts --base-url <url> --chromium <chrome> --lighthouse`
(ver cabecera del script). Los archivos `peso.json`, `peso.md`, `lighthouse.json`, `lighthouse.md`
los escribe el script; esta pagina los interpreta.

## Limitaciones (leer antes de usar las cifras)

1. **La base de datos estuvo inaccesible durante la medicion.** El Postgres de Docker cayo a mitad
   de la tarea y no volvio. Consecuencias reales en lo medido:
   - `/mapa`: se ve el esqueleto gris, no el mapa ni las zonas. Su LCP de Lighthouse (3,0 s) y su
     CLS (0,12) son del estado de carga fallida, **no son una linea base valida**.
   - `/solicitar`: muestra el aviso "No se pudo cargar la lista de municipios" (el endpoint
     `/api/municipios` devolvio 503). El formulario real con municipios no esta capturado.
   - `/` y `/recursos` no dependen de la BD para pintar y son validas.
   Hay que **repetir la corrida con la BD arriba y el seed demo + `npm run seed:geo`** antes de
   usar `mapa-*` y `solicitar-*` como referencia de "sin cambios visuales" (T1.1).
2. **Servidor local**: sin latencia de red ni CDN. Lighthouse usa throttling simulado de movil
   (4G lento, CPU x4), pero el rendimiento real en Vercel o en 2G sera peor. Re-medir contra un
   preview desplegado antes de fijar umbrales de rendimiento y LCP.
3. **Tema oscuro: la v1 no lo tiene.** Su regla `prefers-color-scheme: dark` solo aplica con
   `html[data-ui="v2"]`; las capturas "oscuro" de la v1 salian identicas byte a byte a las claras
   (se comprobo con md5) y se descartaron. Las 12 capturas son claras. `--con-oscuro` mide la v2.
4. Capturas de pagina completa: un elemento `sticky` (el boton "Enviar solicitud" de `/solicitar`)
   aparece sobre el contenido en mitad de la imagen. Es un artefacto de la captura completa, pero
   conviene confirmar a mano en 320x568 si tapa campos al hacer scroll real.
5. Lighthouse se ejecuto con `npm i lighthouse` en una carpeta temporal **fuera del repo** (v13.8.0);
   no es dependencia del proyecto. 3 corridas por ruta, mediana.

## Capturas (12, tema claro)

`capturas/<ruta>-<ancho>-claro.png` para `inicio`, `solicitar`, `mapa`, `recursos` en 320x568,
390x844 y 1280x800 (pagina completa, movimiento reducido, fuentes ya cargadas).

## Peso de la carga inicial (390x844, cache vacia, solo recursos propios)

| Ruta | JS archivos | JS crudo KB | JS gzip KB | CSS gzip KB | Fuentes | Fuentes KB | Imagenes KB |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 10 | 465,1 | 140,3 | 9,2 | 2 | 51,2 | 1,0 |
| `/solicitar` | 10 | 479,6 | 145,4 | 9,2 | 2 | 51,2 | 1,0 |
| `/mapa` | 10 | 475,2 | 143,7 | 9,2 | 2 | 51,2 | 1,0 |
| `/recursos` | 9 | 459,9 | 138,3 | 9,2 | 2 | 51,2 | 1,0 |

- Dos chunks compartidos (73,6 + 36,5 KB gz = ~110 KB) son el piso de framework (Next 16 + React 19)
  y estan en todas las rutas; lo especifico de cada ruta es de 28 a 35 KB gz.
- `maplibre-gl` NO entra en la carga inicial de `/mapa` (se carga despues): bien.
- Fuentes: 2 archivos Geist en woff2 (29,3 + 23,1 KB). Las fuentes v2 (Lexend + Source Sans 3) se
  sumarian a esto salvo que reemplacen a Geist.
- gzip nivel 9 sobre el cuerpo servido; el servidor real comprime con brotli, que da ~15-20 % menos.

## Lighthouse movil (mediana de 3 corridas)

| Ruta | Rend. | Accesib. | Buenas pract. | SEO | LCP ms | FCP ms | TBT ms | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `/` | 100 | 100 | 100 | 66 | 911 | 911 | 33 | 0 |
| `/solicitar` (sin municipios, ver limitacion 1) | 100 | 100 | 96 | 66 | 757 | 757 | 25 | 0,004 |
| `/mapa` (esqueleto, NO valida, ver limitacion 1) | 90 | 100 | 100 | 66 | 3015 | 758 | 53 | 0,12 |
| `/recursos` | 100 | 100 | 100 | 66 | 905 | 905 | 33 | 0 |

Hallazgo sin diagnosticar: **SEO = 66 en las cuatro rutas.** No se investigo la causa (podria ser el
`noindex` propio del modo demo, o falta de meta description/robots). Importa porque el objetivo es
difusion; queda como pendiente para T0.x/T2.x de SEO, no se asume cual es.

## Lectura de UX sobre lo renderizado (cierra la brecha del informe 10)

Observado en las capturas (no inferido del markup):

1. **Tres franjas apiladas antes del contenido** (DEMO, "Hay riesgo para la vida" + Llama al 123,
   SIMULACRO): en 320x568 ocupan ~208 px de 568 (37 % de la pantalla); el titulo apenas asoma.
   El 123 si es visible sin scroll (bien); el costo es altura.
2. **El rojo hace tres trabajos**: banda de emergencia, boton principal "Pedir ayuda" y la marca
   "Puente". Confirma el hallazgo del informe 10: el rojo deja de significar "riesgo para la vida".
3. **La portada mide 4523 px a 390 de ancho**, con un recorrido de 5 pasos embebido ("Recorre Puente
   en 60 segundos") antes de "Como funciona". Mucha pagina para una persona con poca bateria/senal.
4. **Rendimiento no es el problema de la v1** (100 en tres rutas, LCP < 1 s en local): el rediseno
   no debe "arreglar velocidad" sino no empeorarla. El margen real esta en el JS (140-145 KB gz).

## Umbrales de la DoD punto 5, ajustados con estos datos

| Umbral del plan | Dato v1 | Propuesta ajustada | Razon |
|---|---|---|---|
| JS inicial <= 100 KB gz en `/`, `/sos`, `/solicitar` | 138-145 KB | **<= 150 KB gz (tope de no regresion)**; objetivo <= 130 KB | El piso de framework son ~110 KB; 100 KB es inalcanzable sin quitar Next/React. Cada KB nuevo de v2 debe compensarse. |
| Fuentes <= 150 KB | 51,2 KB | **Se mantiene 150 KB; objetivo <= 100 KB** si Lexend + Source Sans entran | La v1 usa un tercio del presupuesto; dos familias deberian caber con subset latino. |
| Lighthouse movil Accesibilidad >= 95 | 100 | **>= 98** (objetivo 100) | La v1 ya saca 100; 95 permitiria perder 5 puntos sin que el build lo note. |
| Rendimiento y LCP "se fijan tras la linea base" | Rend. 100, LCP 0,76-0,91 s (local simulado) | Propuesta provisional: **Rend. >= 90 y LCP <= 2,5 s**, en `/`, `/solicitar`, `/recursos`. **No se firma** hasta re-medir en un preview desplegado y con la BD arriba (limitaciones 1 y 2). | Con servidor local los numeros son optimistas. |
| (nuevo) SEO | 66 | **Sin umbral hasta diagnosticar la causa** | No se sabe si es intencional (demo). |
| (nuevo) CLS | 0-0,004 | **<= 0,02** | La v1 casi no mueve el layout; la vitrina con animacion es el riesgo. |

Los valores "propuesta" son recomendaciones del medidor; fijarlos como build roja es decision del
integrador/dueno.

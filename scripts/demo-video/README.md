# Generador de videos de presentación (Puente)

Graba la demo con Playwright, sintetiza la voz con edge-tts (`es-CO-GonzaloNeural`) y compone con
ffmpeg un MP4 1920x1080 (H.264 + AAC, 30 fps, subtítulos quemados) más un `.srt` por video.
Sin música. **Falla si un video pasa de 180 s** (se corta por tema, un capítulo por video), **si pesa más de
28 MiB** o **si una pantalla de app queda congelada más de 2,5 s** (ver "Ritmo y peso").

## Regenerar todo

```
node scripts/demo-video/generar.mjs todos            # todos los capítulos reales
node scripts/demo-video/generar.mjs humo             # prueba de humo (2 escenas)
node scripts/demo-video/generar.mjs <id> --base=http://localhost:3921 --conservar
  # --permitir-congelado: degrada a aviso el error de pantalla congelada (solo para capítulos sin ajustar)
```

Requisitos: Node 20+, `ffmpeg`/`ffprobe` en el PATH, `python -m edge_tts` (internet para la voz),
Chromium de Playwright. Salida en `test-results/demo-video/` (ignorada por git):
`<id>.mp4`, `<id>.srt`, `<id>.descripcion.txt` (que aún no atiende emergencias reales, voz sintética, lo que está por publicar y elementos ocultos). La voz se cachea por hash
del texto en `cache/voz/`; `--conservar` deja los intermedios en `tmp/<id>/`.

## Forma de un capítulo (`capitulos/<id>.mjs`, única fuente de verdad del video)

```js
export default {
  id: "sos",                 // = nombre de archivo de salida
  titulo: "Pedir ayuda: SOS",
  soloPrueba: false,         // true => `todos` lo omite
  escenas: [{
    tipo: "movil" | "escritorio" | "diapositiva",
    ruta: "/sos",            // no aplica a diapositivas
    acciones: async (pagina, ayudas) => { /* ver ayudas */ },
    diapositiva: { etiqueta, titulo, puntos: [], pie },   // solo si tipo = "diapositiva"
    narracion: "Texto que lee la voz.",
    subtitulo: "Opcional: texto en pantalla (por defecto, la narración).",
  }],
};
```

`ayudas`: `esperar(ms)`, `irA(ruta)`, `scrollSuave(px, ms)`, `scrollSuaveA(texto)`, `moverA(texto)`,
`clicPorTexto(texto)`, `escribirLento(selector, texto)`. El cursor falso y la onda de clic se
inyectan solos. Escena móvil = 390x844 CSS: teléfono de 1008 px de alto a la DERECHA del lienzo y, a la izquierda, un
panel con el título del tema (`escena.titulo`, opcional; por defecto el título del capítulo) y el subtítulo
grande. Escritorio = 1280x720 escalado a 1472x828 con el subtítulo debajo. Diapositiva = lienzo completo con
zoom lento 1,00 -> 1,04. Arriba de todo hay una franja fija con el rótulo "Voz sintética (IA)" (26 px) que
no se superpone a nada (geometría en `lib/disposicion.mjs`, con test).
Con `camara: true` (solo móvil) la app ocupa casi todo el lienzo (1150x1016) y el texto va en una columna
angosta: la grabación es 3x y ffmpeg recorta una franja que sigue lo que el guion enfoca (`enfocar`/`tocar`
de `lib/guion.mjs`; `lib/camara.mjs`). Es lo que hay que usar si el video se va a ver en un celular.

La captura es 2x (el navegador se lanza con `--force-device-scale-factor=2`: Playwright no sube el
`deviceScaleFactor` al video), por eso el texto de la app se lee aunque el teléfono se amplíe. Se oculta el
indicador "N" de `next dev`.

## Reglas que el código NO puede vigilar por ti

- En producción no se envían formularios ni se inicia sesión. Esto SÍ lo vigila el código: contra una base que
  no sea local (3921-3929 / 3941-3949) `escribirLento` lanza, `clicPorTexto` rechaza textos de envío/entrada/pago y
  `entrarComoCoordinadorDeEjemplo` se niega (`lib/ayudas.mjs`, con test). Lo que no cubre: un clic a un botón
  de envío con un texto fuera de esa lista; revisa los textos que pulsas.
- Todo lo que un capítulo tape con css/scripts va en su campo `oculta`: se declara en el `.descripcion.txt`
  y un test exige que lo haga. Un capítulo que no tapa nada no afirma que se ocultó algo.
- Después de grabar cada escena se comprueba que no haya correos ni celulares a la vista (`lib/privacidad.mjs`)
  y que el .webm mida lo esperado (`lib/captura.mjs`). Limitación: se mira la pantalla al FINAL de la escena.
- El dinero (Sponsors) solo en el capítulo de apoyar/transparencia. La portada ya muestra un botón
  de Sponsors: no desplaces ni grabes esa zona en los capítulos de SOS, atrapado o solicitar.
- SOS y modo atrapado dicen primero: llama al número de emergencias local.
## Ritmo y peso (lo vigila el código; el autor solo ajusta el capítulo)

- Duración de cada escena = max(narración + 0,4 s, grabación); solo se ralentiza (máx. 1,10x) o se
  congela el último fotograma, nunca se acelera.
- **Pantalla de app congelada > 2,5 s = error** que nombra capítulo y escena: alarga la acción
  (`esperar`/scroll hasta que cubra la voz, usa `ayudas.hastaSegundo`) o parte la narración.
- **Diapositiva estática** con narración: hasta 15 s (error si pasa), con zoom lento para que no se vea muerta.
- **Peso <= 28 MiB**: se calcula el `-maxrate` por duración (`lib/bitrate.mjs`), se valida el archivo y se
  reintenta con menos tasa; si aun así se pasa, falla.
- **Voz y subtítulos**: las siglas se normalizan solo para la voz (`SIGLAS_VOZ` en `config.mjs`; AGPL -> "A G P L",
  123 -> "uno dos tres"); los subtítulos conservan el texto original. Los subtítulos siguen la voz con los
  tiempos por oración de edge-tts y se segmentan por cláusulas (máx. 2 líneas de 42 caracteres).
- Contrato de capítulos: sin cambios obligatorios. Nuevo y opcional: `escena.titulo`. Los capítulos que antes
  dejaban imagen congelada > 2,5 s ahora fallan hasta que se alarguen sus acciones.

## Video demostrativo de la página (capítulo de historia)

Pedido del dueño: es una **demostración de la página**, con cuidado. Estas reglas pesan más que el relato:

- El protagonista es la app real: casi todo el video es la pantalla grabada (celular y panel local, este en
  ancho de celular para que se lea), recorriendo
  lo que hace, paso a paso y legible, con el dedo/clic visible. La "historia" es solo el hilo entre pantallas.
- Las fotos hechas con IA, si se usan, solo abren o cierran (pocos segundos) y van rotuladas. Nunca ocupan el
  lugar de una pantalla ni se presentan como rescatistas o hechos reales.
- Todo se rotula como demostración con datos de ejemplo. No se muestra ninguna función que la app no tenga;
  lo que solo se probó en un navegador de escritorio no se presenta como probado en un teléfono.

### Grabar `c6-historia`

Usa DOS instancias del mismo build sobre una base local desechable (nombre con `video`): `:3921` con
`PUENTE_MODO=demo` y `:3922` con `PUENTE_MODO=piloto` (la demo no envía solicitudes; para mostrar el recorrido
completo hace falta el envío encendido, y el video lo dice). `next start` corre como producción y `src/lib/env.ts`
rechaza `localhost` en la URL de la base: usa `127.0.0.2`. Antes: `prisma migrate deploy`, `seed:geo` y
`prisma/seed-demo.ts`. El generador se lanza con `DATABASE_URL`, `DIRECT_URL` y `DEMO_COORD_PASSWORD` de esa base
en el entorno (restablece la siembra antes de grabar).

### Grabar `c7-avance` (cómo va el proyecto) y `c8` (cómo usar Puente, en dos partes)

Se graba la app tal cual, sin datos reales, con sus avisos y el simulacro a la vista. Dos instancias del mismo
build (`next build` y `next start`), cada una con su base desechable en el contenedor `puente-db-test`
(host `127.0.0.2:5440`; `DATABASE_URL` con `?pgbouncer=true`, `DIRECT_URL` sin él):

| Capítulo | Puerto | Base |
|---|---|---|
| `c7-avance` | 3941 | `puente_video_r2_c7` |
| `c8a-explicativo-pedir-ayuda`, `c8b-explicativo-celular-y-panel` | 3942 | `puente_video_r2_c8` |

Entorno de cada instancia: `PUENTE_MODO=demo`, `PUENTE_UI=v2`, `PUENTE_SOLICITUDES_FICTICIAS=1` (SOLO en local),
`AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `CRON_SECRET` y `DEMO_COORD_PASSWORD` (valores de usar y tirar).
Antes: `prisma migrate deploy`, `seed:geo` y `prisma/seed-demo.ts`. El generador se lanza con ese mismo entorno
(cada capítulo resiembra antes de grabar). Lo que aún no está desplegado se rotula "Por publicar" en el título de
la escena: revísalo al publicar una versión nueva.

## Pruebas

`npx vitest run --project unit scripts/demo-video` (puras: planificación, subtítulos, siglas, bitrate,
disposición, descripción).

## Estructura

`generar.mjs` (orquestador) · `lib/config.mjs` (constantes) · `lib/grabador.mjs` ·
`lib/ayudas.mjs` · `lib/voz.mjs` · `lib/diapositivas.mjs` · `lib/subtitulos.mjs` (puro) ·
`lib/compositor.mjs` · `lib/capitulo.mjs` (contrato + validación) · `lib/navegador.mjs` · puras y probadas:
`lib/planificacion.mjs` · `lib/disposicion.mjs` · `lib/camara.mjs` · `lib/bitrate.mjs` · `lib/siglas.mjs` · `lib/descripcion.mjs`.
`explorar*.mjs` son scripts de exploración de solo lectura, no forman parte del pipeline.

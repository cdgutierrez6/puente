# Mapa público (`/mapa`)

Muestra, por municipio, cuántas solicitudes activas hay. Solo zonas con al menos
`UMBRAL_K_ANONIMATO` (5) solicitudes: ningún dato personal.

## Piezas

| Archivo | Responsabilidad |
|---|---|
| `zonas.ts` | Lógica pura: niveles (crítica / alta demanda / activa), orden, textos y validación de `/api/mapa`. Fuente de verdad que comparten mapa, lista y leyenda. |
| `agrupar.ts` | Agrupa zonas que se solaparían en pantalla (puro, recibe la proyección). |
| `marcador.ts` | Estilo de los marcadores (forma + color). Lo usan el mapa y la leyenda. |
| `MapaZonas.tsx` | Único archivo que importa MapLibre. Marcadores DOM `<button>`, popup, teclado. |
| `MapaPublico.tsx` | Orquesta los estados: cargando, error con reintento, vacío, listo. |
| `ListaZonas.tsx` | Tabla equivalente al mapa (lector de pantalla, sin tiles, conexión lenta). |
| `tiles.ts` | Proveedor de tiles por entorno, con respaldo. |
| `mapa.css` | Foco, hover y popup (lo que no cabe en estilos en línea). |

## Decisiones que conviene no deshacer

- **Los marcadores nunca se solapan.** Zonas a menos de 64 px se funden en un grupo (círculo oscuro con
  el número de zonas); activarlo acerca el mapa. Sin esto los marcadores quedaban tapados y fallaban
  WCAG 2.5.8. El radio debe ser mayor que el marcador más grande (hay un test que lo vigila).
- **El nivel nunca va solo en el color:** forma (rombo / cuadrado / círculo) + color + texto.
- **Worker de MapLibre con URL explícita** (`setWorkerUrl` en `MapaZonas.tsx`). Sin ella, Turbopack
  rompe la URL que MapLibre calcula con `import.meta.url` y la consola muestra "Worker failed to load"
  en dev y en producción.
- **Gestos cooperativos:** en móvil se mueve el mapa con dos dedos, para no atrapar el scroll de la página.
- **La lista es la fuente completa:** si los tiles fallan se avisa y la tabla sigue funcionando.

## Tiles (el mapa de fondo) en Vercel

Por defecto se usa `tile.openstreetmap.org`, el servidor **comunitario** de OpenStreetMap: su política
de uso no admite tráfico de producción sostenido. Sirve para demo y pruebas, no para un lanzamiento.

Para producción, en Vercel (Project → Settings → Environment Variables):

| Variable | Valor de ejemplo |
|---|---|
| `NEXT_PUBLIC_TILES_URL` | `https://api.maptiler.com/maps/dataviz-light/256/{z}/{x}/{y}.png?key=TU_CLAVE` (o Stadia: `https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}.png?api_key=TU_CLAVE`) |
| `NEXT_PUBLIC_TILES_ATTRIBUTION` | `© MapTiler © OpenStreetMap contributors` (lo exige el proveedor; sin ella se muestra un texto genérico) |

1. La plantilla debe ser `https` y llevar `{z}`, `{x}` y `{y}`; si no, se ignora, se avisa en el log del
   servidor y se usa el proveedor por defecto.
2. La clave es **pública** (va al navegador): restríngela por dominio/origen en el panel del proveedor y
   ponle cuota. Una clave sin restringir se roba y se gasta.
3. **El origen debe coincidir con `ORIGEN_TILES` en `src/lib/csp.ts`** (CSP `img-src` / `connect-src`). Si
   cambias de proveedor y no actualizas la CSP, el navegador bloquea los tiles y el mapa queda sin fondo
   (el aviso de "No se pudo cargar el fondo del mapa" aparece, pero es un fallo de despliegue).
4. Las variables `NEXT_PUBLIC_*` se incorporan al compilar: tras cambiarlas hay que **redesplegar**.
5. El estilo es raster (PNG 256). Con un proveedor de 512 px o vectorial habría que tocar `MapaZonas.tsx`.

El mapa atenúa la cartografía (`raster-saturation`) para que los marcadores sean lo único con color fuerte.

## Pruebas

- Unitarias: `src/components/mapa/__tests__` (`npx vitest run --project unit src/components/mapa`).
- E2E en navegador real: `e2e/publico/mapa.spec.ts` (estados y degradación) y
  `e2e/publico/mapa-calidad.spec.ts` (sin scroll horizontal en toda la matriz, marcadores visibles, sin
  solape y >= 24 px, teclado, lista = marcadores, axe con el detalle abierto, estado vacío). Los tiles se
  interceptan: no dependen de un servidor ajeno.

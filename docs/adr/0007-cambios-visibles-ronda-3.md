# ADR-0007 — Cambios visibles de la Ronda 3 sobre la interfaz v1

Estado: **Aceptado** para (a) (decisión de Cristian, R3.0); **Propuesto** para (b) y (c) hasta que Cristian los confirme · Fecha: 2026-12-15

## Contexto

La regla del proyecto es **solo añadir**: v1 es la interfaz por defecto (`PUENTE_UI=v1`) y todo cambio
visual nuevo entra tras la bandera `PUENTE_UI=v2` (`src/lib/ui-version.ts`). La Ronda 3
(commit `f0ce477`: multiamenaza, persona atrapada y demo sin escrituras) añadió mucho, pero el juez
independiente encontró que **algunos cambios alcanzaron a v1 sin estar tras la bandera**. Este ADR los
enumera con honestidad para que cada uno sea una decisión consciente y no un efecto colateral.

Cómo se enumeró (no de memoria): `HEAD` ya es `f0ce477`, así que `git diff f0ce477..HEAD` está vacío. La
Ronda 3 vive en el rango `1edac0c..f0ce477`. Se revisó `git diff 1edac0c..f0ce477 --diff-filter=M` (34
archivos modificados fuera de `docs/`, 548 inserciones y 124 borrados) y se separó lo que cambia lo que
ve o recibe un visitante con v1 de lo que es solo código, tests o infraestructura.

## Decisión

### (a) Demo: `/api/solicitudes` ya no crea nada y el formulario v1 no simula un caso. Decidido por Cristian

- `POST /api/solicitudes` con `PUENTE_MODO=demo` pasaba de responder **201** (caso de ejemplo creado) o
  **422** (datos personales detectados) a responder siempre **403** con código
  `SOLICITUD_NO_DISPONIBLE_EN_DEMO`. La comprobación va **antes** del límite de uso, de leer el cuerpo y
  de tocar la base (`src/app/api/solicitudes/route.ts`; constantes en `src/core/intake/demo.ts`).
- El formulario v1 (`FormularioSolicitud`) en demo ahora fuerza `sinGuardar = sinGuardarPedido || modoDemo`:
  ya no llama a la API ni muestra "Recibimos tu solicitud" con un caso de ejemplo. Antes solo v2 cortaba el
  envío. El botón dice "Probar la demo" en vez de "Enviar solicitud", y el aviso de demo abre con
  "Esto es una demo: no se guarda nada" y el 123.
- Por qué: un visitante de una demo pública no debe dejar rastro ni creer que alguien lo atenderá
  (invariante 1 del juez). Fuera de demo no cambia nada.
- Qué se pierde: la demo ya no deja recorrer "enviar, confirmación, seguimiento del caso recién creado".
  Queda el seguimiento de ejemplo sembrado (`RUTA_SEGUIMIENTO_DEMO`). Los E2E `victima` e
  `invariantes-demo` se reescribieron a ese comportamiento, y el test que afirmaba que v1 en demo sí
  creaba un caso se invirtió a propósito (`sin-guardar.test.ts`).
- Consecuencia para clientes: cualquier cliente de la API que dependiera del 201 en demo ahora recibe 403.

### (b) Índice de zonas: para incidentes no sísmicos ya no usa la amenaza sísmica (T10.1). Propuesto

- `computarIndicesZona` usaba siempre `ZonaBase.amenaza`, que es la amenaza **sísmica** (NSR-10). Ahora
  solo se lee si el incidente es `SISMO` (`capasDeZona` y `TIPOS_CON_AMENAZA_EN_ZONA_BASE` en
  `src/core/zones/computo.ts`). Para `INUNDACION`, `DESLIZAMIENTO`, `INCENDIO` y `OTRO` la capa se excluye y
  los pesos se renormalizan sobre `impactoEvento` e `ipm`.
- Efecto visible: el **ranking y el color del mapa de zonas cambian** para incidentes no sísmicos. Es
  una corrección: priorizar una inundación con el peligro de un sismo era un dato equivocado. Para
  `SISMO` el resultado es el mismo de antes.
- Efecto en datos: ninguno (no toca el schema; se recalcula en cada corrida).
- Límite que queda: sin capa de amenaza propia por tipo (T10.32, `ZonaAmenaza`) esos incidentes se
  priorizan con menos información que un sismo. Hay que decirlo donde se muestre el índice.
- **No verificado aquí**: la prueba pura (`computo-capa-amenaza.test.ts`) corre sin BD; el cómputo
  completo contra Postgres no se corrió (Docker no está disponible).

### (c) Otros cambios de la Ronda 3 que alcanzan a v1

Cambian lo que ve o recibe un visitante con v1:

1. **`/recursos` mostraba el selector «¿Qué está pasando?» y un `id` nuevo (`guia-sismo`) sin condición.**
   Corregido en la tarea F3: ambos salen solo con `esUiV2()`; con v1 la página es la anterior. Lo fija
   `src/app/(public)/recursos/__tests__/ui-version.test.ts`. Efecto menor: `/recursos/[amenaza]` enlaza a
   `/recursos#guia-sismo`; con v1 el ancla no existe y el enlace lleva al inicio de `/recursos`.
2. **`/sos` (nivel 0, de la Ronda 2) ahora muestra el bloque `EntradasAtrapado`** ("alguien está atrapado" /
   "alguien cerca") sin condición de versión. Se añadió a una página ya publicada. **DECISION PENDIENTE**:
   dejarla visible en v1 (es la ruta de mayor valor vital) o ponerla tras la bandera. No se tocó: queda fuera
   de los archivos de esta tarea y quitar contenido de seguridad exige decisión de Cristian.
3. **`/ayudar/registro` ahora lleva `robots: noindex, nofollow`.** Ya estaba fuera del sitemap
   (`RUTAS_PUBLICAS_NO_INDEXABLES`); ahora además se pide a los buscadores que no la indexen.
4. **`src/lib/sitio.ts`: 7 rutas nuevas en `RUTAS_PUBLICAS_NO_INDEXABLES`** (`/buscar-persona`,
   `/sos/atrapado`, `/sos/atrapado/dictar`, `/sos/atrapado/ubicacion`, `/sos/cerca`, `/recursos/[amenaza]`,
   `/recursos/prepara-tu-telefono`). Son rutas nuevas: no se quita nada del sitemap existente. Efecto: no se
   indexan hasta que su contenido tenga fuente y firma.
5. **`Confirmacion.tsx`: el enlace a `/recursos` pasó de `<a>` a `<Link>`.** Misma ruta y texto; solo
   navegación del lado del cliente.
6. **Aviso de demo en `/solicitar` (v1):** texto nuevo antes del anterior (ver (a)); el aviso previo
   "Demostración: no ingreses datos reales" se conserva.
7. **`PROMESAS_PROHIBIDAS` (`glosario.ts`) crece con 17 frases.** Es una lista de control para los tests de
   superficies: solo hace los tests más estrictos.

Sin efecto en v1 (se anotan para que no se descubran después): las URLs del proyecto reunidas en
`src/content/enlaces-proyecto.ts` (mismas URLs; `apoyo.ts`, `empresas.ts` y `vitrina/enlaces.ts` las
reexportan, y los tiers de Sponsors 3/10/25 USD siguen intactos), `next.config.ts` (traza
`data/fondos.csv` para `/apoyar`), `almacen-seguimiento.ts` (claves de localStorage en una sola fuente),
`enums.ts` (`TIPOS_INCIDENTE`, espejo de Prisma con test de paridad), entradas nuevas en el menú de
`shell-v2` (solo v2), `playwright.config.ts`, utilidades y tests de diseño, y los E2E.

## Consecuencias

- Con `PUENTE_UI=v1`, lo que cambia respecto de la Ronda 2 es: la demo ya no simula casos (a), el ranking de
  zonas de incidentes no sísmicos (b), y (c.2) a (c.4). `/recursos` queda igual a antes (c.1).
- Sin cambios de schema ni de migraciones en esta ronda.
- Nada de esto se ejecutó contra navegador ni base de datos: la enumeración sale de `git diff` y de leer los
  archivos; los tests unitarios corren sin BD.

## Alternativas consideradas

- Poner también (a) y (b) tras `PUENTE_UI`: rechazado para (a), porque Cristian decidió que en demo ninguna
  interfaz guarda. (b) corrige un dato equivocado, no es un cambio de diseño; si Cristian prefiere conservar
  el cálculo anterior en v1, bastaría con que `usaAmenazaDeZonaBase` consulte la bandera.
- Revertir los cambios que alcanzan a v1: contradice la decisión de Cristian en (a) y reintroduce un dato
  equivocado en (b).

## Disparador de revisión

Al decidir el paso de `PUENTE_UI` por defecto a v2 (momento en que (c) deja de importar), o antes si
Cristian resuelve la DECISION PENDIENTE de `/sos`.

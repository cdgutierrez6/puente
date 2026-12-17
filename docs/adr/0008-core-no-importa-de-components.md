# ADR-0008 — `core/` no importa de `components/`; lo compartido vive en `content/`

Estado: **Aceptado** · Fecha: 2026-12-16

## Contexto

`src/core/intake/demo.ts` importaba `TEXTO_NO_REGISTRADA` de `src/components/sos/textos`: una regla de
negocio (el mensaje de la demo) dependía de una pantalla. La dependencia apunta al revés de lo que debe, y
además la frase "no se registró nada" había divergido en tres copias (/sos, el asistente de /solicitar y
la demo), porque ninguna capa tenía un lugar neutral donde dejarla.

## Decisión

1. **`core/` nunca importa de `components/`** (ni `@/components` ni rutas relativas que pasen por
   `components/`). Lo vigila `src/core/__tests__/arquitectura-capas.test.ts`, **sin allowlist**: la deuda
   es cero y no se debe crear una. (Es distinto de core → `lib/`, que sigue congelada y decreciente en
   `arquitectura.test.ts`: allí hay deuda real; aquí no.)
2. **Lo que `core/` y `components/` comparten va en `src/content/`** (textos fijos y datos puros, sin React
   ni IO). `core/` ya importaba de `content/` (`core/demo/guion-90s.ts` → glosario), así que no se abre
   una dirección nueva: `components → core → content`, y `components → content`.
3. `TEXTO_NO_REGISTRADA` se mueve a `src/content/solicitud-no-registrada.ts`. Lo importan /sos, sus
   subrutas, el asistente (`FueraDeColombia`) y `core/intake/demo.ts`. Un test
   (`src/content/__tests__/solicitud-no-registrada.test.ts`) falla si la frase reaparece escrita a mano.

4. **`?pais=` vacío es Colombia** (decisión de seguridad explícita, 2026-12-16): `paisDeParametro("")`
   devuelve `CO`, como la ausencia. Al unificar la función, el vacío había pasado a `XX` (112 y 911): era
   fail-closed pero contradecía al asistente (`paisInicialDesdeParametro`, vacío = Colombia) y le quitaba el 123
   a quien abre un enlace sin valor en Colombia. Cualquier valor con contenido ilegible sigue dando `XX`.
   Lo fijan `pais-parametro.test.ts`, `numero-del-shell.test.ts` y `sos.test.ts` (con `{pais: ""}`).

## Alternativas descartadas

- **Mover el texto a `core/`**: `core/` es lógica de negocio; un texto de interfaz no es una regla. Y las
  pantallas tendrían que importar copy desde la capa de reglas.
- **Que `demo.ts` reciba el texto por parámetro (DI)**: complica una constante pura para evitar una
  carpeta que ya existe para esto.
- **Dejar la copia en `components/` y duplicar en `core/`**: es lo que produjo la divergencia.

## Consecuencias

- Se unificó el texto: las tres copias decían cosas distintas; ahora todas dicen
  "Puente no registró ninguna solicitud: aquí NO se crea ningún caso." (se conservó el énfasis en "NO"
  de la redacción original del asistente) (el asistente de /solicitar lo
  mostraba como "Tu solicitud NO fue registrada en Puente…", ya sin esa variante).
- Una pantalla nueva que necesite la misma frase la importa de `content/`; no la copia.

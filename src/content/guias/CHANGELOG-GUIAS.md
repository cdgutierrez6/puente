# Changelog de las guías de seguridad

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Además de las categorías
habituales hay una propia, **Seguridad vital**: todo cambio de texto de un consejo de prioridad
VIDA (o de cualquier consejo de las fases `atrapado` y `ayudar-a-atrapado`) se anota ahí, con el
id del consejo, la versión nueva y quién lo firmó.

Reglas de este archivo:

- Cambiar el texto de un consejo sube su `version` e **invalida sus firmas** (el hash ya no coincide).
- Los ids de consejo no se reutilizan. Retirar es `estado: "retirada"` + `retiradoMotivo`; no se borra.
- Las etiquetas de publicación son `guias-vX.Y.Z`. Mientras no haya firmas reales, no hay etiqueta.

## [Sin publicar]

### Añadido
- Modelo de contenido de consejos y firmas (T10.4): `tipos.ts`, `fuentes.ts`, `revisiones.ts`,
  `resolver.ts`. `Consejo` con `amenaza` = `TipoIncidente`, fases `atrapado` y `ayudar-a-atrapado`,
  `bloqueos` (`MEDICO`, `JURIDICO`, `EXPERTO_ACUATICO`) y estado `publicada_provisional`.
- Puerta única de renderizado (`resolverConsejos`): no muestra consejos con bloqueos, sin firma
  vigente, de certeza C o D, con fuente fuera de la lista blanca, o con frases prohibidas.
- Invariantes que rompen el build (`__tests__/registro.test.ts`): las 11 de 10b §6.4 más las de T10.4.
- Lista blanca de fuentes (09 §11.3) y lista negra de frases (09 §8.3).

### Seguridad vital
- **0 consejos publicados.** El registro de consejos, de fuentes y de firmas está vacío a propósito:
  los llenan T10.9 y T10.14, y las firmas las ponen personas (aún no hay revisor humano nombrado).
- La única excepción a la firma es `publicada_provisional` (D-13-3), limitada a la tarjeta mínima
  de la fase `atrapado`, prioridad VIDA, con fuente primaria de la UNGRD, y siempre rotulada como
  "sin firma de experto".

# 10 — Diseño UX/UI completo de Puente (web + app, SOS, vitrina para patrocinadores y empresas)

Fecha: 2026-12-15. Fase: SOLO LECTURA de código + diseño. No se tocó código, tests ni `.env`.
Skills aplicadas: `ux-senior` (flujos, wireframes, handoff), `ui-ux-pro-max` (CLI `--design-system`, reglas de accesibilidad/táctil), `web-design-pro-2026` (gate anti-flat, SEO/AEO, mobile/a11y), `immersive-landing` (solo la portada-vitrina; ver §10.1).
Convención: **VERIFICADO** = leí el archivo o medí el valor hoy; **MEDIDO** = calculé con script (ratios de contraste); **PROPUESTA** = decisión de diseño mía; **NO VERIFICADO** = no lo comprobé.
Insumos: informes 01–07 de esta carpeta (se citan por número). Aquí no se repite su contenido; se traduce a pantallas.

> Honestidad previa: **no levanté la app ni vi ninguna pantalla renderizada.** La auditoría de §1 es de código (JSX, clases, textos, tests). Lo que digo de "cómo se ve" es inferencia del markup; antes de aprobar el rediseño hay que hacer capturas reales en 320/390/1280 (ver "Oportunidades de mejora").

---

## 0. Veredicto corto

1. **La base no está mal: está sin carácter.** Hay mucho trabajo de accesibilidad bien hecho (enlace "Saltar", foco doble anillo, objetivos de 44 px, axe en E2E, glosario único, 123 siempre visible). Lo que Cristian siente "frío" es real y se explica: paleta blanco/gris + un rojo que hace *tres trabajos a la vez* (marca, botón principal, alarma), tipografía por defecto (Geist), emojis como iconos, portada = "hero + 3 columnas iguales ×3", y formularios que obligan a escribir.
2. **El problema de fondo es de semántica de color y de flujo, no de "poner más bonito".** Regla central propuesta: **el rojo significa SOLO "riesgo para la vida / emergencia"**; la marca pasa a un azul-verdoso sereno. Así el SOS se distingue de todo lo demás en 0,3 s, incluso con daltonismo (además lleva icono + palabra).
3. **"Sin escribir" es viable hoy casi entero** (país → región → municipio con selects, categorías con iconos, personas con selectores, ubicación de un toque), componiendo el `texto` que el contrato actual exige en una función pura y probada. Cero cambio de API para la primera ola.
4. **Dos portadas con un mismo código:** `PUENTE_MODO=demo` (hoy, público) = **vitrina** que convierte visitas en pruebas y patrocinios; `piloto/produccion` = **portada de la persona afectada** (pedir ayuda arriba, vitrina abajo). Nunca anuncios de patrocinio dentro de SOS ni de "pedir ayuda".
5. **Riesgo mayor del rediseño (nombrarlo):** un rediseño bonito de una pantalla SOS que nadie atiende es *peor* que el actual. El diseño de §5.1 está condicionado al interruptor `SOS_ATENCION` del informe 02: sin turno, la UI lo dice en la primera pantalla.
6. **Migración sin romper nada:** v2 detrás de una bandera de servidor (`PUENTE_UI=v2`), rutas y contratos intactos, tests v1 conservados; v1 solo se retira con las 3 confirmaciones de REGLA #6.0.

---

## 1. Auditoría de la interfaz actual

### 1.1 Inventario de pantallas (VERIFICADO leyendo `src/app/**`)

| Público | Ruta | Archivo | Notas de lectura |
|---|---|---|---|
| Cualquiera | `/` | `(public)/page.tsx` + `content/inicio.ts` | Hero + CTA "Pedir ayuda"/"Ver el mapa", recorrido demo (solo demo), 3 pasos, 3 hechos de confianza, 3 tarjetas de rol, FAQ |
| Cualquiera | `/demo` | `(public)/demo/page.tsx` | Recorrido de 60 s (5 pasos); 404 fuera de demo |
| Afectada | `/solicitar` | `components/solicitar/FormularioSolicitud.tsx` (446 líneas) | `textarea` obligatorio + 5 chips + combobox de municipio (teclear ≥2 letras) + radio "para quién" + (fuera de demo) nombre/teléfono/📍 + checkbox legal; confirmación `Confirmacion.tsx` |
| Afectada | `/seguimiento/[token]` | `app/seguimiento/` | Estado del caso + hilo mediado; noindex, no-referrer |
| Cualquiera | `/mapa` | `(public)/mapa` + `components/mapa/*` | MapLibre + tabla de zonas (k=5) |
| Cualquiera | `/recursos`, `/preguntas-frecuentes`, `/confianza` | `(public)/…` | Líneas de emergencia, FAQ, privacidad y estado del piloto |
| Quiere ayudar | `/ayudar`, `/ayudar/registro` | `(public)/ayudar/…` + `components/ayudar/*` | Mezcla 3 cosas: voluntario/colectivo, donar (guía), buscar familiar; registro por pasos |
| Coordinador | `/ingresar` → `/panel`, `/panel/tablero`, `/panel/zonas`, `/panel/sugerencias`, `/panel/organizaciones`, `/panel/relay/[id]` | `app/panel/**` + `components/panel/*` | Menú colapsable bajo `lg`; tarjetas de caso con acciones; "Ver contacto" auditado |
| Sistema | `not-found`, `error`, `global-error`, `opengraph-image`, `manifest` | `app/*.tsx` | OG = texto + logo sobre blanco; PWA mínima sin service worker |

No existen hoy: `/sos`, `/apoyar`, `/para-empresas`, selector de país/región, modo oscuro/alto contraste, navegación persistente.

### 1.2 Lo que ya está bien y NO se toca (REGLA #6.0: añadir, no quitar)

- Enlace "Saltar al contenido", `scroll-padding-top`, foco de doble anillo, `prefers-reduced-motion` global, piso de 12 px.
- Objetivos ≥44 px, errores por borde + texto (nunca solo color), foco al primer error, `aria-live` en envío, borrador local, `Idempotency-Key`.
- Banda 123 en TODA superficie pública, banner demo persistente, copy honesto ("no reemplaza al 123", "decimos qué falta").
- Glosario único (`content/glosario.ts`: "Tomar caso", no "Reclamar"), respuesta directa AEO de 40–80 palabras, k-anonimato y contacto privado.
- Tokens ya existentes (`--color-marca`, `rounded-tarjeta`, `shadow-elev-*`) y el test que ata `COLOR_MARCA` ↔ CSS.

### 1.3 Hallazgos (qué se siente frío / técnico / confuso)

| # | Hallazgo | Evidencia | Gravedad |
|---|---|---|---|
| H1 | **El rojo `#b91c1c` es marca + CTA + alarma + error + banda del 123.** Todo "grita"; nada destaca. En una emergencia real el SOS no se distingue del botón "Ver el mapa" con borde. | `globals.css --color-marca`; `SafetyBanner bg-red-700`; CTA `bg-red-600`; error `bg-red-50/red-900` | Alta |
| H2 | **Tres bandas fijas antes del contenido** (demo sticky + 123 + simulacro) + cabecera. En 320×568 se come buena parte de la primera pantalla (altura exacta **NO MEDIDA**; los comentarios del propio código ya lo reconocen: "empujaban el botón fuera de la primera pantalla"). | `DemoBanner`, `SafetyBanner`, `SimulacroBanner`, `BandasPublicas` | Alta |
| H3 | **Cabecera = solo el nombre.** Sin navegación para 4 públicos; todo cuelga de la portada o del pie. Quien llega por un enlace no sabe qué más hay. | `CabeceraPublica.tsx` (decisión consciente por espacio vertical) | Media |
| H4 | **Emojis como iconos** (🆘 🗺️ 🔒 ⚖️ 📊 📍 🤍): renderizan distinto por sistema, algunos lectores los leen ("signo de socorro"), y no se pueden tematizar (alto contraste, oscuro). Rompe `no-emoji-icons` de ui-ux-pro-max. | `page.tsx`, `confianza/page.tsx`, `FormularioSolicitud.tsx` | Media |
| H5 | **Formulario = escribir.** `textarea` obligatorio con placeholder-ejemplo; los chips solo *añaden frases* al texto; municipio se teclea (≥2 letras) y solo existe Colombia; teléfono/nombre tecleados; checkbox legal de ~40 palabras. Bajo estrés, con una mano y guantes/mojado, escribir es el cuello de botella. | `FormularioSolicitud.tsx`, `constantes.ts` | **Alta** (pedido explícito de Cristian) |
| H6 | **Portada = el patrón "AI slop" que el gate anti-flat prohíbe:** hero a la izquierda + 3 tarjetas iguales en 3 secciones seguidas; ilustración solo en `lg` (`hidden lg:block`), o sea **en móvil —el uso real— no hay ninguna imagen ni calidez**; grano solo en el hero; sin fotografía humana. Falla el punto 5 del gate (y casi el 2 en móvil). | `(public)/page.tsx` | Media |
| H7 | **Tipografía por defecto (Geist) y un solo peso de jerarquía.** Legible pero genérica; sin escala modular declarada. | `layout.tsx` | Baja-media |
| H8 | **Jerga que sobrevive:** "k-anonimato" en `/confianza`; "hilo mediado", "Tomar caso" (ya definidos en glosario pero sin explicar al estrenar); en el panel, "mis reclamos" (código `filtros.ts`) y estados "Disputado". Para la víctima casi no hay jerga (bien); el resto está en superficies de coordinador/voluntario y de confianza. | `confianza/page.tsx`, `demo/pasos.ts`, `filtros.ts` | Media |
| H9 | **Solo tema claro, fijo** ("no dependemos del modo del sistema"). Defendible a pleno sol, pero sin oscuro (refugio de noche, ahorro de batería OLED) ni alto contraste/`prefers-contrast`. | `globals.css` | Media |
| H10 | **La vitrina no existe:** ni CTA a GitHub Sponsors, ni "Para empresas", ni sandbox, ni OG distintivo; `FUNDING.yml` y el README aún sin confirmar (están en el working tree sin commit). El recorrido `/demo` es bueno pero está enterrado en la portada, tras el hero. | `git status`, `README.md` | **Alta** (objetivo real de Cristian) |
| H11 | **`/ayudar` mezcla tres audiencias** y su "Quiero donar" habla de donar a damnificados; cuando exista `/apoyar` (patrocinar el SOFTWARE) la confusión de "¿a quién va mi dinero?" será el mayor riesgo de confianza. Además afirma "Puente nunca te pedirá dinero…" (hay que conciliarlo; ver §10.3). | `(public)/ayudar/page.tsx` | **Alta** |
| H12 | OG image genérica (logo + eslogan sobre blanco); manifest sin capturas, sin `shortcuts`; iconos rojos. | `opengraph-image.tsx`, `manifest.ts` | Media |
| H13 | **Panel:** auditado solo por código. Tiene lo esencial (tarjetas, filtros, menú). Falta una **cola de SOS** (aún no existe el flujo), indicadores de turno y una densidad "de centro de operaciones" ajustable. No juzgo su estética sin verla. | `components/panel/*` | Media |

---

## 2. Referencias consultadas y límites

- Informes 01 (competidores: Crisis Cleanup = "organización como puerta", Ushahidi, Sahana) y 02 (SOS) ya fijan el *qué*. **No añadí afirmaciones nuevas sobre competidores**: no hice investigación web propia en esta fase. Si se quiere un benchmark visual (capturas de Crisis Cleanup, Ushahidi, Safety Check) hay que hacerlo con navegador y fuentes con URL+fecha: **NO VERIFICADO** hoy.
- Estándares usados (conocimiento estable, no re-consultado hoy): WCAG 2.2 AA (https://www.w3.org/TR/WCAG22/) — 1.4.3, 1.4.11, 2.4.7, 2.4.11, 2.5.7, 2.5.8, 3.3.7, 3.3.8, 4.1.3.
- `ui-ux-pro-max --design-system` recomendó "Accessible & Ethical" (alto contraste, texto ≥16 px, foco 3–4 px, 44×44) y la pareja **Lexend + Source Sans 3**. **Adopto el estilo y las tipografías; rechazo su paleta** (ámbar `#F59E0B` + violeta `#8B5CF6` sobre azul noche): el ámbar compite con "advertencia" y el violeta no significa nada aquí. También rechazo su patrón "Bento Grid" como portada de una herramienta de emergencia (denso, decorativo).

---

## 3. Principios para un usuario bajo estrés (los 12)

1. **Una pantalla, una decisión.** Un pulgar, un verbo grande. Nada de formularios de 7 campos en una vista.
2. **Seleccionar > escribir.** Todo lo que se pueda elegir se elige (país, región, municipio, categoría, personas, ubicación). Escribir es *siempre opcional* y viene al final.
3. **Seguridad de vida primero y siempre:** "Llamar al 123" (o número local) es lo primero que se ve en cualquier flujo de ayuda; Puente es lo segundo.
4. **Honestidad antes que consuelo.** Nunca "ayuda en camino". Estados verídicos ("Guardado en tu teléfono. Aún no se envió."). Si no hay coordinador de turno, se dice.
5. **El rojo es sagrado:** solo emergencia/riesgo de vida. Marca, enlaces y CTA normales usan otro color.
6. **Zona del pulgar:** acciones primarias en el 40 % inferior; sticky inferior con `safe-area`; nada crítico en la esquina superior.
7. **Peso mínimo:** rutas críticas (`/`, `/sos`, `/solicitar`) sin librerías de mapa, sin vídeo, sin tipografía bloqueante. Presupuesto PROPUESTO: ≤ 100 KB de JS gz por ruta crítica y ≤ 150 KB de fuentes (a MEDIR; ver §11.4).
8. **Funciona con poca señal:** estados `Guardado en el teléfono` / `Enviado`; reintento visible; datos de geografía en JSON cacheable (informe 03).
9. **Luz solar y noche:** contraste ≥7:1 en texto principal (MEDIDO §6.2); tema oscuro de bajo brillo y alto contraste disponibles sin cuenta.
10. **Perdonar el error:** cancelar a los 5 s, "Atrás" en cada paso, borrador, nada se pierde por un toque accidental.
11. **Lenguaje de vecino, no de institución:** frases cortas, tuteo, sin siglas en pantalla de víctima (§7).
12. **Una sola promesa verificable por pantalla.** Cada afirmación debe poder comprobarse en el producto (regla ya vigente en `content/inicio.ts`; se mantiene).

---

## 4. Arquitectura de información y navegación

### 4.1 Mapa de navegación por público (PROPUESTA; todas las rutas actuales se conservan)

```
Portada "/"  (modo demo = vitrina · modo piloto/producción = persona afectada primero)
│
├─ NECESITO AYUDA (persona afectada)
│   ├─ /sos                  ← NUEVO. 2 toques (informe 02). Solo con interruptor SOS_ATENCION visible
│   ├─ /solicitar            ← pedir ayuda guiado (wizard, selects). Misma URL, mismo POST
│   ├─ /seguimiento/[token]  ← existente
│   ├─ /mapa                 ← existente (zonas agregadas)
│   └─ /recursos             ← existente (líneas de emergencia por país → informe 04)
│
├─ QUIERO AYUDAR (voluntario/colectivo/donante)
│   ├─ /ayudar               ← se mantiene; se divide visualmente en 3 caminos (§9.8)
│   ├─ /ayudar/registro      ← existente (organización)
│   └─ /apoyar               ← NUEVO: apoyar a PUENTE (el software). Distinto de donar a damnificados
│
├─ ORGANIZACIÓN / COORDINADOR
│   ├─ /ingresar → /panel (casos · tablero · zonas · sugerencias · organizaciones · relay)
│   └─ /panel/sos            ← NUEVO (cola prioritaria, solo con coordinadores de turno)
│
└─ EVALUAR / PROBAR (empresas, medios, patrocinadores)  ← NUEVO grupo
    ├─ /demo                 ← existente (recorrido 60 s)
    ├─ /para-empresas        ← NUEVO
    ├─ /apoyar               ← (también aquí)
    ├─ /confianza            ← existente (privacidad + estado del piloto)
    └─ GitHub, hoja de ruta, libro de fondos (enlaces externos o /apoyar#fondos)
```

### 4.2 Navegación visible

- **Cabecera nueva (PROPUESTA), una fila de 56 px:** logo-puente + nombre · enlaces `Pedir ayuda` · `Mapa` · `Quiero ayudar` · menú (`Más`) con: Recursos, Confianza, Probar la demo, Para empresas, Apoyar. En móvil: logo + botón `Menú` (patrón del panel, `aria-expanded`) y **barra inferior de 4 pestañas** solo en rutas de persona afectada: `Ayuda` · `Mapa` · `Mi caso` · `Llamar`. `Mi caso` aparece solo si hay `puente:seguimiento` en localStorage (ya lo guarda el formulario).
- **Reglas:** el `aria-label="Puente: ir al inicio"` y el `<header>` se conservan (los exige un test). La banda del 123 deja de ser una barra de color pleno: se vuelve **compacta de 40 px con botón-píldora** (el mismo texto y `tel:123`); en rutas SOS/solicitar se incrusta como primera fila de la tarjeta principal para ahorrar una banda.
- **Fusión de bandas (PROPUESTA):** demo + simulacro se combinan en **una** banda de contexto ("Versión de demostración · datos de ejemplo"), conservando `role="region" aria-label="Aviso de versión de demostración"` y su texto clave (tests lo exigen).

### 4.3 Dos portadas, un código

| Condición | Portada | Orden de secciones |
|---|---|---|
| `PUENTE_MODO=demo` (hoy) | **Vitrina** | 1) Héroe puente + 3 CTA (Probar la demo · Apoyar en GitHub Sponsors · Para empresas) y, debajo, enlace discreto "¿Necesitas ayuda de verdad? Llama al 123" · 2) Demo en 60 s embebida · 3) Qué es (respuesta directa) · 4) Cómo funciona · 5) Confianza (hechos verificables) · 6) Para quién · 7) Código abierto y apoyo · 8) FAQ |
| `piloto`/`produccion` | **Persona afectada** | 1) Héroe "¿Qué necesitas?" con `Llamar al 123` y `Pedir ayuda` (+ `SOS` si hay turno) · 2) Cómo funciona · 3) Mapa vivo · 4) Confianza · 5) "Quiero ayudar" · 6) pie con Apoyar/Empresas pequeño |

Una visita real de una víctima a la demo no debe perderse: en vitrina, la fila `¿Necesitas ayuda de verdad?` + banda del 123 siempre arriba (invariante ya vigente y probado: `expect123Visible`).

---

## 5. Flujos

### 5.1 Flujo SOS (≤ 2 toques) — reconcilia informe 02 §11 con "≤2"

El informe 02 tenía S1→S2→S3(confirmar)→S4(cuenta atrás)=3 decisiones. Para cumplir "≤2 toques" **sin** quitar garantías: se mueve el consentimiento al propio botón y los detalles pasan a **después** del envío.

```
 TOQUE 1  Botón SOS (fijo, esquina inferior derecha, en rutas públicas) ──► /sos  (S1)
          (alternativa sin JS: enlace /sos y enlace tel:123 en HTML)

 S1 "¿Estás en peligro ahora?"
     [ LLAMAR AL 123 ]            ← botón 1, el más grande. tel:  (número local, informe 04)
     [ Avisar a Puente dónde estoy ]  ← botón 2, con la frase de consentimiento DEBAJO,
                                       a la vista antes del toque (texto de abogado)
     Si SOS_ATENCION = SIN_TURNO: botón 2 = "Dejar aviso (lo verá un coordinador cuando
     haya turno)" + botón "Compartir mi ubicación con alguien de confianza"

 TOQUE 2  "Avisar a Puente…" → el navegador pide permiso de ubicación (no cuenta como toque)
          → S4: cuenta atrás de 5 s con CANCELAR gigante → envío (POST /v1/sos | idempotencia)
          → S5 estado + "Cuéntanos más (opcional)": personas (1,2,3,4,5+), ¿alguien herido? Sí/No,
            "¿Es un niño o adulto mayor?" — todo con botones, enviado como actualización
```

Reglas (todas de informe 02, aquí en forma de UI):
- Disparo **solo táctil**; nunca por botón físico ni agitar. Sin CAPTCHA.
- Precisión: ≤50 m = pin; 50–500 m = círculo "aproximada"; >500 m o sin GPS = **degrada a selects País/Región/Municipio** (S2b) sin teclear.
- Copy de estado **verídico**: `EN_COLA_LOCAL` = "Guardado en tu teléfono. Aún no se envió." Prohibido: "ayuda en camino", "estás a salvo", plazos.
- Plus Code visible y dictable en S5 ("Tu código: 8FVC+2V — dicta este código si llamas").
- **Condición de lanzamiento:** el botón SOS flotante **no se renderiza** hasta que exista un `SOS_ATENCION` definido (informe 02 §9, decisión P1). Hasta entonces `/sos` solo ofrece 123 + compartir con contacto de confianza (Nivel 0).
- Sin patrocinio, sin publicidad, sin enlaces a `/apoyar` en ninguna pantalla S1–S5 (invariante-test, §11.5).

### 5.2 Flujo "Pedir ayuda" guiado (reemplaza escribir por elegir)

Misma ruta `/solicitar`, mismo `POST /api/solicitudes` (campos: `texto`, `codMpio`, `viaIntake`, `canal`, `consentimiento`, `contacto?`, `latExacta?`, `lngExacta?`). **Un paso por pantalla**, barra "Paso 2 de 6", botón `Atrás`, borrador local (reutiliza `borrador.ts`).

| Paso | Pregunta | Control (sin teclear) | Notas |
|---|---|---|---|
| 0 | (aviso) "¿Hay riesgo para la vida AHORA?" | 2 botones: `Sí → /sos` · `No, sigo` | Una línea; no es un paso numerado |
| 1 | ¿Dónde estás? — País | `select` nativo (≤50 opciones) o combobox con filtro (lista larga); **preseleccionado** por zona horaria/idioma del navegador, sin red | Solo Colombia habilita el envío mientras `Caso.codMpio` sea CHAR(5) (informe 03, decisión pendiente). Otro país → pantalla honesta: "Puente aún no atiende en {país}. Llama al {número local}." + `/recursos` |
| 2 | Departamento / región (etiqueta según país: Departamento, Estado, Provincia, Condado…) | `select` / combobox | Etiqueta desde el catálogo geo, no hardcodeada |
| 3 | Municipio | `select` / combobox con filtro **sin tildes** | Reutiliza `buscarMunicipios`. Botón secundario `Usar mi ubicación` (un toque: resuelve **localmente** a municipio; nunca envía coordenadas a terceros, informe 03). Salida obligatoria `No encuentro mi lugar` → pide solo "barrio o vereda" opcional y envía a revisión humana |
| 4 | ¿Qué necesitas? | **Fichas con icono** multi-selección: Agua · Comida · Salud/Medicinas · Refugio · Rescate/Atrapados · Higiene · Comunicarme · Otro | Mapean 1:1 al enum `CategoriaNecesidad` (RESCATE_BUSQUEDA, MEDICO, AGUA_POTABLE, ALIMENTOS, REFUGIO, HIGIENE, COMUNICACION, OTROS). Si elige Rescate/Atrapados → aparece aviso 123 inline |
| 5 | ¿Quiénes son? | Contadores `−/+` (personas) y casillas: Niños · Adultos mayores · Embarazadas · Heridos · Discapacidad | Mapean a los flags de `ItemDeAyuda`. Hoy el API solo recibe `texto`: se **compone** (§5.3); aditivo futuro: campo `estructurado` en `/api/v1` |
| 6 | Revisa y envía | Resumen en lenguaje natural + `Para mí/mi familia` · `Para otra persona` + (fuera de demo) teléfono/nombre **opcionales** con teclado numérico + consentimiento | Botón final se llama **`Enviar solicitud`** (nombre accesible ya probado). Campo libre `Algo más que quieras contar (opcional)` colapsado |

Después de enviar: pantalla de confirmación (§9.4) idéntica en contrato (foco al `h1`, `role=status`, enlace al seguimiento).

### 5.3 Cómo se cumple el contrato `texto` sin escribir (PROPUESTA técnica)

Función pura `componerTexto(sel)` en `src/components/solicitar/` (testeable sin DOM):
`"Necesitamos agua y refugio. Somos 4 personas, con niños y un adulto mayor. Ubicación: municipio de Pereira."`
- Longitud ≪ 2000; sin dígitos de teléfono: **nunca** inserta el número de personas como cadena que parezca teléfono (el servidor rechaza con 422 teléfonos en el texto; hay que probar `Somos 12 personas` y `Somos 3 personas` contra ese filtro — **riesgo concreto**, test obligatorio).
- El triage por reglas ya entiende palabras clave ("agua", "refugio", "rescate"); la frase compuesta usa **exactamente** las frases de `ATAJOS` para no alterar la prioridad calculada (test de equivalencia: mismas categorías que el flujo actual con el mismo atajo).

---

## 6. Sistema visual

### 6.1 Dirección (resultado de aplicar los 5 puntos del gate anti-flat)

Concepto: **"un puente que se completa"** — tablones cálidos que conectan dos orillas. Calma + dignidad, no alarma ni caridad lastimera. Fondo "papel" cálido (no blanco clínico), tinta casi negra, **un acento** (azul-verdoso profundo) y **rojo exclusivo de emergencia**; un ocre cálido como tercer color solo para destacar (donaciones/calidez).

| Gate | Cómo se cumple |
|---|---|
| 1 Depth | Se conservan `--shadow-elev-1/2/3`; se añade `--shadow-elev-4` solo para el SOS y la barra inferior |
| 2 Textura | Grano SVG `feTurbulence` bajo (≤4 %) en héroe y pie (en todas las pantallas, no solo `lg`) + trazo de "arco de puente" como motivo repetido |
| 3 Motion | 2 movimientos de <300 ms: (a) el arco del puente "se cierra" al cargar el héroe; (b) la ficha elegida hace "pop" de 120 ms. Todo bajo `prefers-reduced-motion` (ya global) |
| 4 Escala tipográfica | Escala 1,25× (§6.3) + `text-wrap: balance` en títulos |
| 5 No-template | Portada asimétrica (héroe 60/40 con ilustración visible en móvil encima del texto, no oculta), sección "Demo" a sangre completa, sin 3 columnas iguales consecutivas |

### 6.2 Paleta con contraste MEDIDO hoy (script WCAG; claro / oscuro / alto contraste)

| Uso | Color | Contraste medido | Cumple |
|---|---|---|---|
| Texto principal sobre papel `#FBF8F3` | `#1B1B18` | 16,29:1 | AAA |
| Texto secundario sobre papel | `#4A4740` | 8,75:1 (sobre hueso `#F1ECE3`: 7,87:1) | AAA |
| Marca (enlaces, botón primario) sobre papel | `#0B5563` | 7,95:1; blanco sobre marca 8,42:1; hover `#08404B` 11,38:1 | AAA |
| **Emergencia** (botón SOS, 123) con texto blanco | `#B42318` | 6,57:1; sobre papel 6,21:1; variante profunda `#8F1B12` 9,00:1 | AA+ |
| Éxito `#166534` / Aviso texto `#7A4A00` sobre `#FFF1D0` / Info `#1D4F91` | — | 6,73 / 6,68 / 7,68:1 | AA+ |
| Borde de control `#6B665C` sobre papel (UI ≥3:1) | — | 5,39:1 | AA |
| Acento cálido `#F2B84B` con tinta `#1B1B18` | — | 9,64:1 | AAA |
| **Oscuro:** texto `#F3EFE8` / suave `#BDB7AA` sobre `#12130F` | — | 16,28 / 9,34:1 | AAA |
| Oscuro: marca clara `#5CC2D4` sobre fondo; tinta `#0A1F24` sobre ella | — | 8,99 / 8,20:1 | AAA |
| Oscuro: SOS blanco sobre `#D92D20`; texto rojo `#FF8A80` sobre fondo | — | 4,83 / 8,17:1 | AA |
| **Alto contraste:** negro/blanco 21:1; marca `#00424D` 11,13:1; emergencia `#8A0F0F` 9,74:1 | — | — | AAA |
| *(referencia actual)* marca `#b91c1c` sobre blanco / gris texto remapeado `#6b7280` sobre `#f9fafb` | — | 6,47 / **4,63:1** | AA justo |

Nota: el remapeo global `--color-gray-500/400` de `globals.css` existe para sostener AA en páginas viejas; **no se borra** hasta migrar cada página (REGLA #6.0). Daltonismo: marca (azul-verde) y emergencia (rojo) no dependen del tono para distinguirse: el SOS lleva **icono de teléfono/alerta + la palabra "SOS"/"Llamar"** y el rojo es además el más oscuro/saturado de la página.

### 6.3 Tipografía

- **Títulos y botones:** Lexend (variable, `next/font/google`, autoalojada; la CSP actual ya permite `font-src 'self'`). Diseñada para legibilidad de lectura.
- **Cuerpo:** Source Sans 3 (variable). **Alternativa de peso mínimo si se mide mal en 2G:** una sola familia (Lexend) + `system-ui` de respaldo. Decisión por medición (§11.4); **no afirmo tamaños de archivo** (NO VERIFICADO).
- `font-display: swap`; en `/sos` y `/solicitar` precargar solo cuerpo, resto con respaldo del sistema.
- Escala (base 17 px móvil/18 px escritorio, razón 1,25): `xs 12 · sm 14 · base 17 · lg 21 · xl 26 · 2xl 33 · 3xl 41 · 4xl 52`. Interlineado 1,55 cuerpo / 1,15 títulos. Medida 45–72ch. Inputs ≥16 px (evita zoom iOS). Piso 12 px se mantiene.
- Números de teléfono y códigos: `font-variant-numeric: tabular-nums`; Plus Code en `font-mono` (Geist Mono ya cargada).

### 6.4 Iconografía

- **Prohibidos emojis como icono** (H4). Conjunto propio de ~24 SVG en línea (24×24, trazo 2, `currentColor`, `aria-hidden` salvo icono solo): teléfono, SOS/alerta, agua (gota), comida, salud (cruz), refugio (casa), rescate (cuerda/mano), higiene, mensaje, mapa, pin, ubicación, personas, niño, mayor, embarazada, herido, candado, escudo, corazón, GitHub, código, check, advertencia. Se pueden dibujar a partir de Lucide (licencia ISC; **verificar LICENSE al copiar y conservar el aviso**) o ser propios; no añadir dependencia (`lucide-react`) sin justificarla (regla de constraints).
- Componente `<Icono nombre="agua" />` + `<IconoFicha>`; test que falla si aparece un emoji de la lista en `src/**/*.tsx` (excepción `Confirmacion` 🤍 se sustituye por corazón SVG).
- Ilustración: familia de **8–10 escenas vectoriales** (puente, manos que conectan, mapa con zonas, teléfono con aviso, coordinador con tablero) en paleta de marca; **sin fotos de stock ni de víctimas** (dignidad + "Do No Harm" + CSP/peso).

### 6.5 Tamaños táctiles y espaciado

- Objetivo mínimo **48×48** en rutas de ayuda (WCAG pide 24 px en 2.5.8; el repo ya usa 44; se sube porque hay mojado/guantes/temblor); separación ≥8 px entre objetivos.
- Botón principal de flujo: alto 56–64 px, ancho completo, sticky inferior con `padding-bottom: max(12px, env(safe-area-inset-bottom))`.
- Cuadrícula de 4 px; radios: `tarjeta 16`, `control 12`, `ficha 20`, **SOS circular o cápsula 999**; algún borde recto deliberado (barra de contexto) para romper el "todo redondeado".

### 6.6 Tokens Tailwind 4 (PROPUESTA; ADITIVOS a `globals.css`, nada se elimina)

```css
/* Se AÑADE en un bloque nuevo; los tokens actuales (--color-marca etc.) siguen vigentes en v1. */
@theme {
  /* papel y tinta */
  --color-papel: #fbf8f3;   --color-hueso: #f1ece3;
  --color-tinta-2: #1b1b18; --color-tinta-suave-2: #4a4740;
  --color-linea: #6b665c;   --color-linea-suave: #d9d2c4;
  /* marca (v2) y emergencia: SEMÁNTICOS, no por tono */
  --color-accion: #0b5563;  --color-accion-hover: #08404b;
  --color-emergencia: #b42318; --color-emergencia-profundo: #8f1b12;
  --color-calido: #f2b84b;
  --color-ok: #166534; --color-aviso: #7a4a00; --color-aviso-fondo: #fff1d0; --color-info: #1d4f91;
  /* tipografía */
  --font-display: var(--font-lexend), system-ui, sans-serif;
  --font-sans: var(--font-source), system-ui, sans-serif;
  --text-base: 1.0625rem;
  --shadow-elev-4: 0 4px 6px rgb(10 10 10 / .12), 0 14px 28px -6px rgb(10 10 10 / .28);
}
/* Temas por atributo (cookie leída en el layout dinámico: sin script en línea, compatible con la CSP con nonce) */
html[data-tema="oscuro"] { --color-papel:#12130f; --color-hueso:#1c1d18; --color-tinta-2:#f3efe8;
  --color-tinta-suave-2:#bdb7aa; --color-accion:#5cc2d4; --color-emergencia:#d92d20; color-scheme: dark; }
html[data-contraste="alto"] { --color-papel:#fff; --color-tinta-2:#000; --color-accion:#00424d;
  --color-emergencia:#8a0f0f; --color-linea:#000; }
@media (prefers-contrast: more) { html:not([data-contraste]) { /* mismas variables que "alto" */ } }
```
Utilidades resultantes (`bg-papel`, `text-accion`, `bg-emergencia`, `rounded-ficha`): un valor, un lugar. El test existente `sitio.test.ts` (coincidencia `--color-marca` ↔ `COLOR_MARCA`, contraste ≥4,5) se **extiende** con los tokens nuevos; no se reemplaza.

Selector de tema: botón `Apariencia` en el menú (Claro · Oscuro · Alto contraste · Automático). Por defecto **claro** (pleno sol), respeta `prefers-color-scheme`/`prefers-contrast` solo si el usuario eligió "Automático". Se guarda en cookie (no localStorage) para renderizar el atributo en servidor sin parpadeo.

### 6.7 Componentes clave (contratos, para `frontend-senior`)

| Componente | Responsabilidad / contrato | A11y y estados |
|---|---|---|
| `BotonSOS` | FAB (≥72 px) / botón en S1; props `{atencion: "ACTIVA"|"SIN_TURNO"}`; no se monta sin definición | Nombre accesible "SOS: pedir ayuda urgente"; `tel:` hermano; foco visible; sin animación de pulso si `reduced-motion` |
| `SelectorLugar` | País → región → municipio (§5.2); fuente de datos del informe 03; salida "No encuentro mi lugar" | `<select>` nativo ≤~50 opciones; combobox ARIA 1.2 (patrón ya probado en `ComboboxMunicipio`) si más; filtro sin tildes; anuncio de resultados; 320 px |
| `FichaCategoria` | Botón-conmutador (icono + etiqueta) con `aria-pressed`; mínimo 96×88 | Estado marcado = borde grueso + check (no solo color) |
| `Paso` / `BarraPasos` | Contenedor de un paso, foco al `h2` del paso al cambiar; "Paso 2 de 6" en texto | `aria-live` polite para el cambio de paso |
| `ContadorPersonas` | `−/+` con valor leído; mantener pulsado NO requerido (2.5.7) | `role="group"`, botones con nombre |
| `TarjetaCaso` (panel) | Se conserva; se añade franja de prioridad con icono + texto, chip de antigüedad y ZONA | Contraste 4,5+ en chips; no se pierde ninguna acción |
| `EstadoVacio` | Icono + frase humana + 1 acción ("Aún no hay casos en tu zona. Cambiar zona") | `role="status"` |
| `ErrorInline` / `ErrorPagina` | Mensaje en palabras + qué hacer + reintentar; nunca solo rojo | `role="alert"`; foco al primer error (ya existe) |
| `BarraEmergencia` | Reemplaza visualmente a `SafetyBanner` con **el mismo texto, `tel:` y `role="region" aria-label="Aviso de seguridad"`** | Contraste blanco sobre `emergencia` 6,57:1 |
| `InsigniaDemo` | Marca "[Ejemplo]" y "DEMO" consistentes | Texto, no solo color |

---

## 7. Microcopy en español cálido y claro

Reglas: tuteo; frases ≤18 palabras; verbo primero en botones; sin siglas ni anglicismos en pantalla de víctima; sin promesas de tiempo; mismo término en todas partes (el glosario único se **amplía**, no se reemplaza).

### 7.1 Glosario público nuevo (se añade a `content/glosario.ts`)

| En código / interno | En pantalla de persona afectada | En pantalla de voluntario/organización | En pantalla de coordinador |
|---|---|---|---|
| k-anonimato (K=5) | "El mapa solo muestra zonas con varias familias, nunca una casa." | Igual | "Zona visible: ≥5 casos" |
| reclamar / reclamo | — | "Encargarme de este caso" | "Tomar caso" (se mantiene) |
| hilo mediado / relay | "Conversación segura: tu teléfono no se comparte." | "Hablar con la persona sin ver su teléfono" | "Hilo mediado" |
| triage | "Revisamos qué es lo más urgente." | — | "Prioridad" |
| PII / contacto | "Tus datos de contacto" | — | "Contacto (auditado)" |
| token de seguimiento | "Tu enlace privado" | — | — |
| caducaPiiAt | "Borramos tus datos de contacto a los {n} días." | — | — |

### 7.2 Antes → después (muestras; lista completa en el handoff)

| Dónde | Hoy | Propuesta |
|---|---|---|
| Héroe (persona) | "Ayuda que llega a quien la necesita." | "Cuéntanos qué necesitas. Una persona lo revisa." |
| Botón principal | "🆘 Pedir ayuda" | `Pedir ayuda` (icono SVG) — conserva el nombre accesible |
| Pregunta municipio | "Municipio *" + teclear | "¿En qué municipio estás?" `Elegir…` |
| Error de municipio | (mensaje de validación) | "Elige tu municipio de la lista para seguir." |
| Estado vacío mapa | "Aún no hay zonas para mostrar" | "Todavía no hay zonas con suficientes casos para mostrar. Es por tu privacidad." |
| Confirmación | "Recibimos tu solicitud 🤍 … Prioridad: Alta — …" | "Recibimos tu solicitud. Una persona la va a revisar. Guarda este enlace: es solo tuyo." (la prioridad se muestra como "Urgente"/"Normal", sin el nivel interno) |
| SOS sin turno | — | "Ahora mismo no hay un coordinador de turno. **Llama al 123.** Si quieres, deja tu aviso y lo verá alguien cuando haya turno." |
| Offline | — | "Guardado en tu teléfono. Aún no se envió. Lo intentamos de nuevo cuando haya señal." |
| Privacidad | "k-anonimato" | ver glosario |
| Panel filtro | "mis reclamos" | "Mis casos" |
| /apoyar | — | "Apoya el código. No pagas por usar Puente: nadie paga por pedir ayuda." |

**Palabras prohibidas en superficies de persona afectada** (test de lista negra): `k-anonimato`, `PII`, `triage`/`triaje`, `token`, `reclamo`, `payload`, `idempotente`, `endpoint`, "pronto llegará", "en camino", "a salvo", "garantizamos". Tono con niños/duelo: sin exclamaciones, sin emojis.

---

## 8. Accesibilidad (WCAG 2.2 AA como piso; AAA en texto principal)

| Criterio | Cómo se cumple en v2 | Verificación |
|---|---|---|
| 1.4.3 / 1.4.6 Contraste | Tabla §6.2; texto principal ≥7:1 | Test unitario sobre tokens (extiende `sitio.test.ts`) + axe E2E (ya existe) |
| 1.4.1 / 1.4.11 | Estados nunca solo por color: icono + texto + borde; foco con doble anillo (se mantiene) | axe + revisión manual |
| 1.4.4 / 1.4.10 | Zoom 200 % y reflow 320 px sin scroll horizontal | `expectSinScrollHorizontal` (ya existe) en la matriz 320→1920 |
| 2.4.1, 2.4.7, 2.4.11 | "Saltar", foco visible, sticky no tapa foco (`scroll-padding-top`/`bottom` ajustado a la barra inferior nueva) | E2E de teclado |
| 2.5.7 | Contadores `−/+`; nada requiere arrastrar | revisión |
| 2.5.8 | 48 px en rutas de ayuda | test que recorre botones/controles y mide |
| 3.3.7 Entrada redundante | País/región ya elegidos se conservan al volver; borrador | E2E |
| 3.3.8 Auth accesible | `/ingresar` sin puzzle; permite pegar contraseña (ya) | revisión |
| 4.1.3 | Cambios de paso/estado en `role=status`/`aria-live` | E2E con roles |
| Lector de pantalla | Un `h1` por pantalla; `h2` por paso; `fieldset+legend` en fichas y casillas; fichas con `aria-pressed` y estado leído ("Agua, seleccionado"); SOS con nombre largo claro; cuenta atrás anunciada cada segundo solo si el usuario activó "anunciar" (si no, un único "Enviando en 5 segundos. Botón Cancelar disponible") | Pruebas manuales con TalkBack (Android) y VoiceOver (iOS) — **no ejecutadas aún** |
| Daltonismo | Paleta de mapa con prioridad por **forma+etiqueta** (ya hay tabla de zonas) además de color; simulación protanopia/deuteranopia/tritanopia en las capturas del gate | revisión |
| Cognitiva | 1 decisión por pantalla, lenguaje simple, iconos con etiqueta, sin límites de tiempo (salvo cancelación SOS de 5 s, que **solo retrasa**, no bloquea) | — |
| `prefers-reduced-motion` | Global (existe) + todo motion nuevo dentro | test estático |
| Idioma | `lang="es-CO"` hoy; con i18n (informe 04) `lang` por ruta y `dir="rtl"` solo con gate propio para árabe | test |

---

## 9. Wireframes textuales (8 pantallas principales + 2 de vitrina)

Anchura de referencia 360 px. `[ ]` = botón, `( )` = ficha, `▼` = select, `░` = textura. Los textos son copy PROPUESTO.

### 9.1 Portada — modo VITRINA (`PUENTE_MODO=demo`)

```
┌ Banda demo (1 línea) "Demostración · datos de ejemplo" ┐
│ ☎ ¿Necesitas ayuda de verdad? Llama al 123   [Llamar] │  ← 40 px, siempre
├────────────────────────────────────────────────────────┤
│ ≡  ⌒ Puente                     [Apoyar]               │ cabecera 56 px
│ ░░  ARCO DE PUENTE (SVG, se cierra al cargar) ░░░░░░░░ │
│  Conectamos a quien necesita ayuda con quien puede     │
│  darla — en un desastre.                               │
│  Código abierto · hecho en Colombia                    │
│  [ ▶ Probar la demo (60 s) ]   ← primario, acento      │
│  [ ♥ Apoyar en GitHub Sponsors ]  ← secundario, cálido │
│  [ Para empresas ]              ← terciario, texto     │
├────────────────────────────────────────────────────────┤
│ DEMO EN 60 s (a sangre completa, 5 pasos con progreso) │
│ ① Pide ayuda ② Mira el mapa ③ Entra como coord. …      │
│ [ Empezar el recorrido ]                               │
├────────────────────────────────────────────────────────┤
│ Qué es (respuesta directa 40–80 palabras)              │
│ Cómo funciona: ruta vertical con el puente a un costado│
│ (NO 3 tarjetas iguales)                                │
├────────────────────────────────────────────────────────┤
│ Confianza (hechos verificables, cada uno con enlace):  │
│  • Contacto privado y auditado  → /confianza           │
│  • Mapa sin casas (varias familias por zona)           │
│  • Licencia MIT · tests públicos en CI (enlace)        │
├────────────────────────────────────────────────────────┤
│ ¿Para quién? ▸ Personas ▸ Organizaciones ▸ Empresas    │
├────────────────────────────────────────────────────────┤
│ Apoya el proyecto (mini-/apoyar) · Hoja de ruta        │
│ FAQ · Pie con licencias y enlaces                      │
└────────────────────────────────────────────────────────┘
```

### 9.1b Portada — modo PERSONA AFECTADA (`piloto`/`produccion`)

```
┌ ☎ ¿Riesgo para la vida? Llama al 123  [Llamar] ┐
│ ≡  ⌒ Puente                                    │
│  ¿Qué necesitas?                               │
│  Cuéntanos. Una persona lo revisa.             │
│  [ Pedir ayuda ]      (acento, 64 px)          │
│  [ Ver el mapa ]                               │
│  (si hay turno)  ⬤ SOS  flotante inferior der. │
│ Cómo funciona (3 pasos verticales, con iconos) │
│ Mapa vivo (miniatura sin MapLibre: imagen/ SVG)│
│ Tu privacidad (3 frases)                       │
│ Quiero ayudar ▸   · pie: Apoyar · Empresas     │
└────────────────────────────────────────────────┘
```

### 9.2 `/sos` — S1 (≤2 toques)

```
┌ Atrás  ·  Puente ───────────────────────────┐
│          ¿Estás en peligro ahora?           │
│  ┌─────────────────────────────────────┐    │
│  │  ☎  LLAMAR AL 123                   │    │ rojo emergencia, 80 px
│  └─────────────────────────────────────┘    │
│  ┌─────────────────────────────────────┐    │
│  │  ⌖  Avisar a Puente dónde estoy     │    │ acento, 72 px
│  └─────────────────────────────────────┘    │
│  Al tocar, Puente usa tu ubicación solo     │
│  para coordinar tu ayuda. La borramos al    │
│  cerrar tu caso. Ver detalles               │
│  Puente no reemplaza la línea de emergencias│
│  y no garantiza respuesta.                  │
│  (sin turno) Ahora no hay coordinador de    │
│  turno. [Compartir mi ubicación con alguien]│
└─────────────────────────────────────────────┘
```
S4 (cuenta atrás): círculo 5→0 + `[ CANCELAR ]` 80 px + "Se envía en 5 s". S5: estado verídico + Plus Code + "Cuéntanos más (opcional)" (fichas de personas/herido) + `Llamar al 123`.

### 9.3 `/solicitar` — paso "¿Dónde estás?" (3 de 6)

```
┌ ← Atrás            Paso 3 de 6 ▓▓▓░░░ ┐
│  ¿En qué municipio estás?              │
│  País           ▼ Colombia             │
│  Departamento   ▼ Risaralda            │
│  Municipio      ▼ Elegir…              │
│  [ ⌖ Usar mi ubicación (un toque) ]    │
│  ¿No encuentras tu lugar? Toca aquí.   │
│ ───────────────────────────────────── │
│ [ Siguiente ]  (sticky inferior)       │
└────────────────────────────────────────┘
```
Paso 4 (categorías): rejilla 2×4 de `FichaCategoria`; paso 5: contadores y casillas; paso 6: resumen en lenguaje natural + `Enviar solicitud`.

### 9.4 Confirmación

```
 ✓  Recibimos tu solicitud           ← h1 enfocado, role=status
 Una persona la va a revisar. No podemos decirte cuándo.
 [ Guardar mi enlace privado ]  [ Copiar ]  [ Compartir con mi familia ]
 Mientras esperas: ● Protégete de réplicas ● Ahorra batería ● Guía de seguridad
 (críticos) Si el peligro es AHORA → [ Llamar al 123 ]
 (demo) Es una demostración: tu caso es de ejemplo y nadie irá a ayudarte.
 [ Abrir mi seguimiento ]
```

### 9.5 Seguimiento (`/seguimiento/[token]`)

```
 Seguimiento de tu caso                 ← h1 (se conserva)
 ● Recibido ─ ○ Revisado ─ ○ Con una organización ─ ○ Cerrado   (lista "Estado de tu caso")
 Lo último: "Una organización de tu zona vio tu caso." hace 12 min
 Conversación segura (tu teléfono no se comparte)
 [ mensajes ]        [ Escribe o elige: "Sigo igual" · "Ya no necesito" · "Cambió algo" ]
 [ Actualizar mi ubicación ]   [ Llamar al 123 ]
```
Respuestas rápidas = botones (sin teclear).

### 9.6 `/mapa`

```
 Mapa de zonas        [ Mapa | Lista ]  ← conmutador; la lista es la vista por defecto en 2G
 País ▼  Región ▼   Filtros: ( Rescate )( Agua )( Salud )…
 ┌ mapa (MapLibre solo aquí) ┐   Leyenda con forma+color
 "Solo se muestran zonas con varias familias, por tu privacidad."
 Tabla de zonas, desplazable (se conserva con su nombre accesible)
```

### 9.7 Quiero ayudar (`/ayudar`) y registro

```
 Quiero ayudar
 ┌ Soy una organización ┐ ┌ Quiero apoyar el proyecto ┐ ┌ Busco a un familiar ┐
 │ Registrar mi org.    │ │ Es para el CÓDIGO de      │ │ Cruz Roja 132, ICBF │
 │ [Registrar]          │ │ Puente → /apoyar          │ │ 141                 │
 └──────────────────────┘ │ NO es una donación a      │ └─────────────────────┘
 Donar a damnificados:    │ damnificados              │
 guía honesta (se mantiene)└──────────────────────────┘
```
Registro: pasos con `IndicadorPasos` (se conserva) + selects de zonas con `SelectorLugar`.

### 9.8 Panel del coordinador (`/panel`)

```
 Coordinación · Puente      Turno: ● EN TURNO (tú) · Zona: Risaralda ▼
 ┌ SOS pendientes (2) ──────────────── [ Abrir cola ] ┐  ← solo si SOS_ATENCION=ACTIVA
 Filtros: Prioridad ▼  Estado ▼  Municipio ▼  [Mis casos]
 ┌ Caso  ▌URGENTE  Pereira · hace 8 min ─────────────┐
 │ agua · refugio · 4 personas (niños) · ✓ verificado │
 │ [ Tomar caso ]  [ Más acciones ▾ ]                 │
 └────────────────────────────────────────────────────┘
```
Densidad ajustable (cómoda/compacta), franja de prioridad con icono + texto, sin perder las acciones ni el flujo "Ver contacto" auditado.

### 9.9 `/apoyar` (vitrina)

```
 Apoya Puente
 "Puente es código abierto. Tu apoyo mantiene el software; no se cobra a nadie por pedir ayuda."
 ⚠ Esto NO es una donación a damnificados.  → Si quieres donar a damnificados: /ayudar#donar
 [ ♥ Patrocinar en GitHub Sponsors ]  (github.com/sponsors/cdgutierrez6)
 Niveles: 3 USD · 10 USD · 25 USD (+ monto personalizado + nivel Organización)
 En qué se usa (COSTO REAL: pedir a Cristian) · Libro de fondos público (CSV) · Informe trimestral
 Meta pública: barra con cifra REAL del Sponsors (no inventada)
 Otras formas: estrella en GitHub · reportar un problema · traducir · patrocinio empresarial
 Transparencia: quién decide, a dónde va, qué NO se promete
```

### 9.10 `/para-empresas`

```
 Prueba Puente en tu organización
 ① Probar en 1 clic (/demo, datos sintéticos) ② Sandbox efímero ③ Autoalojar (guía + Docker)
 [ Probar la demo ]  [ Hablar con nosotros ]  [ Ver el código ]
 Para quién (HIPÓTESIS a validar, no clientes): municipios · ONG · aseguradoras · universidades
 Qué NO es: no atiende emergencias; no vendemos datos; el patrocinio no da acceso a casos
 Seguridad y privacidad: resumen + enlace a /confianza; estado honesto del piloto
 Licencia MIT · Pruebas en CI (enlace) · SECURITY.md · Hoja de ruta
```

---

## 10. La vitrina: portada, /apoyar, /para-empresas, Open Graph, README

### 10.1 `immersive-landing` aplicado con criterio (Discovery de 5 líneas, esperando ok de Cristian)

1. **Concepto:** "un puente que se completa" — scroll = construir el puente entre dos orillas (persona ↔ ayuda).
2. **Rubro + emoción:** civic-tech humanitario; confianza + esperanza serena (no urgencia).
3. **Arquetipo recomendado: C (CSS/SVG, sin vídeo ni WebGL)**, **solo en el héroe de la portada-vitrina** (modo demo). Razón: la ruta crítica de una emergencia no puede cargar vídeo ni three.js; el vídeo B generaría costo en Veo/Flow (necesita OK de Cristian y puntos) y el 3D rompería el presupuesto de JS.
4. **Paleta + tipo:** §6 (acento azul-verdoso, calidez ocre, Lexend + Source Sans 3).
5. **Beats:** (1) orilla vacía → (2) tablones aparecen con el scroll → (3) las dos orillas se unen → (4) CTA. La **transición diegética** son los tablones del puente (no humo ni partículas genéricas).

Invariantes de la skill respetados: progreso 0→1 **suavizado y reversible** (animación = función pura del scroll, vía `animation-timeline: scroll()` con *fallback* estático cuando no hay soporte — **soporte por navegador NO VERIFICADO, usar `@supports`**); `prefers-reduced-motion` = puente completo estático; contenido y CTA visibles sin scroll; sin `history.scrollRestoration` forzado (la portada no necesita). **No aplica** a `/sos`, `/solicitar`, `/seguimiento`, panel (calma y velocidad). Preloader temático: **omitido** (rompería LCP; la skill lo permite ≤300 ms en D; aquí cero).

### 10.2 Convertir visitas en patrocinio y pruebas

Funnel: Visita → "Probar la demo" (acción de bajo riesgo) → *aha* (ve el mapa y el panel con casos de ejemplo) → CTA contextual al final del recorrido: `Apoyar en GitHub Sponsors` / `Para empresas`. Reglas:
- Primario = probar (no pedir dinero primero); secundario = apoyar; terciario = empresas.
- **Pasos del recorrido llevan al final un paso 6 "Si te sirvió"** (no cambia los 5 existentes; es aditivo y solo en vitrina).
- Cada cifra visible es verificable o marcada "ejemplo": no hay testimonios ni logos ni "impacto". Hechos mostrables hoy: licencia MIT; tests y CI con enlace al workflow (cifras 1149/146/242 **a recontar el día de publicar**; nunca hardcodeadas en JSX: se leen de un archivo generado por CI o se omiten).
- Eventos de medición sin PII: clic a Sponsors, clic a demo, fin de recorrido (analítica propia mínima; **decisión pendiente**: sin cookies de terceros).

### 10.3 `/apoyar`: separar "apoyar el software" de "donar a damnificados" (riesgo de confianza #1)

- Encabezado y primera línea lo dicen; recuadro de advertencia permanente; enlace cruzado a `/ayudar#donar`.
- **Conciliación con la frase actual de `/ayudar`** ("Puente nunca te pedirá dinero ni datos de pago"): se reformula a "**Puente nunca te pedirá dinero para atenderte, buscar a alguien ni por mensaje.** El único apoyo al proyecto es voluntario, va por GitHub Sponsors (github.com/sponsors/cdgutierrez6) y no tiene nada que ver con tu caso." Esto cambia texto probado → ver tabla §11.3.
- `/apoyar` **no lleva formularios de pago ni datos**: solo enlace externo a GitHub (la CSP actual `form-action 'self'` y `connect-src` no cambian; **no incrustar widgets ni imágenes de shields.io** en el sitio, `img-src` no lo permite; los badges van solo en el README).
- Niveles: se **conservan 3/10/25 USD** (REGLA #6.0) y se *sugiere añadir* monto libre + nivel Organización (informe 07). Precios = decisión de Cristian.
- Tabla "En qué se usa" y meta: **no inventar cifras** — se necesita el costo real de infraestructura (placeholder `[PEDIR A CRISTIAN]`). Libro de fondos: CSV público en el repo, actualizado trimestralmente.
- Texto de reconocimiento a patrocinadores: nunca promete acceso a casos ni influencia en operación (Do No Harm, informe 07 §8).

### 10.4 `/para-empresas`

Estructura en §9.10. Contenido: evaluación en 3 caminos (demo en 1 clic; sandbox efímero **sin PII**; autoalojado con guía), "Evalúa Puente en 1 hora" como enlace a doc, sectores como **hipótesis** rotuladas, CTA de contacto (correo/Discussions de GitHub; **canal por definir**), enlace a `SECURITY.md`/`CONTRIBUTING`. Cero logos de terceros sin autorización.

### 10.5 Imagen Open Graph (1200×630) — spec para `opengraph-image.tsx` (`next/og`)

- Variante base: fondo papel `#FBF8F3` con grano sutil; **arco de puente** a sangre en la mitad derecha (trazo acento `#0B5563`, tablón ocre `#F2B84B`); a la izquierda: logo + "Puente" (Lexend 800) + eslogan ≤8 palabras ("Ayuda que llega a quien la necesita.") + línea pequeña "Código abierto · MIT". Texto ≥40 px (legible a 600 px de ancho en WhatsApp/LinkedIn), contraste ≥7:1.
- Variantes por ruta: `/apoyar` ("Apoya el código de Puente"), `/para-empresas` ("Prueba Puente en tu organización"), `/demo` ("Recorre Puente en 60 s"). Una sola función con `searchParams`/archivo por ruta; sin datos personales ni cifras de impacto.
- Restricción técnica: `next/og` necesita la fuente como `ArrayBuffer` (Lexend en `.ttf/.woff` local en `public/` o `src/assets/`; **no cargar de Google Fonts en runtime**).
- Además: `alt` en español, `twitter:card summary_large_image` (ya en `layout.tsx`); manifest con `screenshots` y `shortcuts` (Pedir ayuda, Mapa) y **iconos regenerados** si cambia la marca (ver decisión §12).

### 10.6 Estilo del README (`README.md`)

Orden (informe 07 §5 + este diseño): 1) banner = arte del OG (imagen en `docs/img/`) · 2) una línea de valor + badges **solo reales** (CI, licencia, Sponsors) · 3) botones-enlace: **Probar la demo · Apoyar · Para empresas** · 4) GIF/MP4 corto (8–12 s) del recorrido **con datos de ejemplo** · 5) "Qué es / qué NO es" (no es línea de emergencia) · 6) Capturas lado a lado móvil/escritorio, modo claro y oscuro · 7) Auto-alojamiento en 5 comandos / botón Deploy · 8) Principios (Do No Harm, privacidad) · 9) Hoja de ruta y estado honesto · 10) Cómo contribuir/Seguridad · 11) Financiación y transparencia · EN y ES, **EN primero arriba** para alcance (decisión de Cristian). Sin emojis decorativos en títulos (coherencia con H4); el actual `# 🌉 Puente` pasa a imagen.

---

## 11. Plan de migración visual SIN romper tests ni contratos

### 11.1 Estrategia

1. **Bandera de servidor `PUENTE_UI` (`v1` por defecto, `v2` opt-in).** Se lee en componentes servidor del layout dinámico (ya es por-petición). Cada pantalla tiene `…V2.tsx`; la página elige. v1 = código actual intacto.
2. **Rutas, nombres accesibles y contratos API NO cambian** en v2: `/solicitar`, `/seguimiento/[token]`, `POST /api/solicitudes`, `/api/municipios`, `/api/mapa`, `Idempotency-Key`, `PII`/`k=5`. Rutas nuevas son aditivas.
3. **E2E v2 como proyecto Playwright adicional** (`e2e/v2/`) con su servidor `PUENTE_UI=v2`; el CI corre v1 (hoy) y v2. Cuando v2 esté verde y aprobado por Cristian, `PUENTE_UI=v2` pasa a ser el valor por defecto **y v1 queda como respaldo un release**. **Eliminar v1 = decisión pendiente de Cristian (REGLA #6.0, 3 confirmaciones).**
4. Cada PR ≤ ~400 líneas de diff real; orden en §11.2.

### 11.2 Fases (T1 salvo F5)

| Fase | Entrega | Riesgo | Depende de |
|---|---|---|---|
| F0 | Tokens aditivos, fuentes, `<Icono>`, `BarraEmergencia`, test de lista negra de emojis/jerga | Bajo | Aprobación de dirección visual y decisión de color |
| F1 | Portada vitrina + `/apoyar` + `/para-empresas` + OG + manifest | Medio (texto probado) | Costos reales, canal de contacto |
| F2 | Wizard `/solicitar` v2 + `componerTexto` + `SelectorLugar` (CO) | **Alto** (formulario crítico, 422 de teléfono) | Informe 03 (datos geo) |
| F3 | Seguimiento/confirmación/mapa v2, respuestas rápidas | Medio | — |
| F4 | `/sos` + `BotonSOS` + `/panel/sos` | **Alto/T2** (schema, abogado, turno humano) | Informe 02 P1–P5, `/sdd` |
| F5 | Panel restyle, modo oscuro/alto contraste, i18n por olas | Medio | Informe 04 (next-intl + `proxy.ts`) |

### 11.3 Tests existentes que tocan texto/selectores que cambiarán (lista exhaustiva de lo que leí)

| Test | Qué fija hoy | ¿Se rompe en v2? | Acción (sin borrar cobertura) |
|---|---|---|---|
| `(public)/__tests__/paginas.test.ts` — home | Regex `href="/solicitar"…>🆘 Pedir ayuda` y `…🗺️ Ver el mapa`; 1 solo `<h1>`; textos "Cómo funciona", "Por qué puedes confiar", "¿Cuál es tu caso?", "Dudas frecuentes", "no reemplaza al 123"; ≥4 `<details`; enlace `/confianza#estado-del-piloto`; "Recorre Puente en 60 segundos" (solo demo); `<main id="contenido"` literal; sin `text-[10px/11px]` | **Sí** (emojis, títulos) | Mantener el test v1 con bandera `v1`; escribir `paginas.v2.test.ts` con los **mismos invariantes semánticos** (un h1, ≥4 details, main#contenido, enlaces) sin emojis; si se conserva "Por qué puedes confiar" y "Dudas frecuentes" como `h2`, esas aserciones pasan tal cual |
| mismo archivo — `/confianza`, `/demo`, `tel:` y a11y estática | ancla, 404 fuera de demo, sin 10–11 px | No (si se respetan) | Se conservan |
| `solicitar/__tests__/componentes.test.ts` | contador `0/2000`, 5 chips `>Agua</button>…`, `role=combobox`, `aria-autocomplete`, ids `nombre`/`telefono`, "Usar mi ubicación", "Demostración: no ingreses datos reales.", `sticky bottom-0`, `safe-area-inset-bottom`, `aria-live`, ≥8 `min-h-11`, `Confirmacion` (status, h1 enfocable, alerta CRITICO, Copiar enlace, "ejemplo") | **Sí** (v2 no tiene `textarea` ni contador por defecto) | v1 intacto; v2 con su propio test. **Conservar** como invariantes: `role=status`, h1 enfocable, alerta 123 en crítico, copiar enlace, aviso demo, sticky+safe-area, aria-live |
| `e2e/publico/victima.spec.ts` | `#texto`, chips Agua/Comida, combobox "Municipio", listbox "Municipios sugeridos", checkbox demo, botón **"Enviar solicitud"**, h1 "Recibimos tu solicitud", texto "tu caso es de ejemplo, nadie irá a ayudarte", link "Abrir mi seguimiento", "Seguimiento de tu caso", lista "Estado de tu caso", "Todavía ninguna organización ha abierto una conversación contigo", borrador "Recuperamos lo que habías escrito." / "Empezar de nuevo", `#texto-error`/`#municipio-error`, 422 por teléfono en texto | **Sí** en pasos (wizard) | Crear `e2e/v2/victima.v2.spec.ts` con el mismo guion de negocio (pedir → confirmar → seguimiento → sin teléfonos filtrados → borrador → enviar vacío marca error) sobre el wizard. Conservar **idénticos**: "Enviar solicitud", h1 de confirmación, aviso demo, "Abrir mi seguimiento", "Seguimiento de tu caso", `registrarRespuestas/expectSinTelefonos`. El 422 del teléfono se prueba en **la caja opcional "Algo más"** |
| `e2e/publico/accesibilidad.spec.ts` | axe en `/`, `/solicitar` (con errores y con desplegable), `/mapa`, seguimiento demo, `/demo`, `/confianza`, `/ingresar` en móvil+escritorio | Sí (otro DOM) | Se ejecuta tal cual contra v2, **más** las rutas nuevas; sin bajar el umbral (serious/critical) |
| `e2e/support/matriz.ts` (`RUTAS_PUBLICAS`, matriz 320→1920), `responsive.spec.ts`, `invariantes-demo.spec.ts` | cada ruta pública: banner demo + 123, sin scroll horizontal, sin teléfonos | Aditivo | **Añadir** `/apoyar`, `/para-empresas` (y `/sos` cuando exista); el invariante "123 + banner" aplica a ellas |
| `navegacion-y-errores.spec.ts` | enlace "Saltar al contenido"; `banner` > link `/ir al inicio/`; botón "Enviar solicitud" | No si se conservan | Conservar `aria-label="Puente: ir al inicio"`, `<header>`, enlace Saltar |
| `NavegacionPublica.test.ts` | `Saltar al contenido`, `sr-only focus:not-sr-only`, TODO `<main>` con `id="contenido"` (≥10), cabecera con `aria-label`, orden de bandas | Cuidado | La cabecera v2 sigue siendo `CabeceraPublica` o hereda esas aserciones; **todo `<main>` nuevo con `id="contenido"`** |
| `DemoBanner.test.ts` + e2e `REGION_BANNER` | sticky, 123, enlace a estado del piloto, `region` "Aviso de versión de demostración", no consulta BD | Si se fusiona con simulacro | Conservar `role/aria-label`, `sticky`, 123 y enlace; el simulacro se **añade** como segunda línea, no sustituye |
| `superficies-publicas.test.ts` | toda ruta pública lleva 123 + aviso demo; `global-error` conserva 123; rutas del sitemap existen; inventario | Aditivo | Registrar rutas nuevas en `lib/sitio.ts`; `/apoyar` y `/para-empresas` dentro del layout `(public)` |
| `lib/__tests__/sitio.test.ts` | `--color-marca` ≡ `COLOR_MARCA`, contraste ≥4,5 sobre blanco, `theme_color` del manifest | **Sí si cambia la marca** | Cambiar `COLOR_MARCA` y `--color-marca` en el MISMO PR; el test sigue válido (8,42:1) |
| `ayudar/__tests__/ayudar.test.ts` | texto de `/ayudar` (donar, no pedirá dinero) | Sí al reformular | Actualizar la aserción con el texto nuevo del §10.3 (cambio deliberado, no cobertura perdida) |
| `e2e/publico/recorrido-demo.spec.ts` | `/demo`, 5 pasos, botones "Siguiente"/"Saltar"/"Volver al recorrido", "Entrar como coordinador de ejemplo", heading "Tomar caso y abre el hilo" | No | El paso 6 "Si te sirvió" es **aditivo** (tests usan `TITULOS_DE_PASOS`: revisar si cuenta pasos con `toHaveCount`) |
| `components/panel/__tests__/*`, `e2e/panel/*` | "Tomar caso", "Ver contacto", "Más acciones", menú "Menú", diálogos "¿Liberar esta necesidad?", "¿Reiniciar el demo?" | No (F5 solo estilos/clases) | Restyle por tokens; **no cambiar textos accesibles**; el renombrado "mis reclamos"→"Mis casos" toca `FiltrosCasos` (verificar aserciones) |
| `e2e/meta/mutaciones.spec.ts`, `stryker` | páginas rotas a propósito | No | Re-ejecutar tras F0 para confirmar que los invariantes siguen pudiendo fallar |
| `headers.test.ts` / CSP | `font-src 'self'`, `img-src` con tiles, sin dominios externos | No si fuentes autoalojadas y sin widgets | Mantener; test nuevo: ningún `<img src="https://…">` ni iframe externo en `src/app` |

Pruebas **nuevas** (invariantes que deben ser build roja, de informe 02 + este diseño): (1) `/sos` muestra `tel:` antes que cualquier acción de Puente; (2) el texto "no reemplaza a la línea de emergencias" en S1; (3) ninguna cadena de estado contiene "en camino|a salvo|garantiz"; (4) cero enlaces a `/apoyar` ni a GitHub Sponsors en `/sos`, `/solicitar`, `/seguimiento`; (5) lista negra de jerga/emoji en superficies de persona afectada; (6) tokens: cada par texto/fondo declarado ≥ su umbral; (7) `componerTexto` nunca produce algo que el servidor rechace como teléfono; (8) objetivos táctiles ≥48 px en rutas de ayuda; (9) el rojo `--color-emergencia` solo se usa en componentes `BotonSOS`/`BarraEmergencia`/errores críticos (test de grep).

### 11.4 Medición antes de decidir (no asumir)

Antes de F0: capturas reales (320×568, 390×844, 1280×800, claro/oscuro) de v1; medir altura ocupada por bandas y LCP/INP/CLS en Slow 4G con CPU throttling; tamaño real de Lexend/Source Sans 3 subsetted; base para el presupuesto de §3.7.

### 11.5 App (PWA / TWA) y consistencia

Mismo código y mismos tokens (informe 05: PWA offline-first + TWA). Para la "app": `theme_color`/`background_color` del manifest = tokens; iconos maskable regenerados; `display: standalone`; `shortcuts` a `/sos` (solo con turno) y `/solicitar`; splash con el arco del puente. En iOS: instalar desde Safari ("Añadir a pantalla"); sin promesas de segundo plano (informe 02/05). Una UI nativa separada solo si un piloto lo exige.

---

## 12. Decisiones pendientes de Cristian (nada de esto se hace sin su sí)

1. **Color de marca:** (A, recomendado) marca azul-verdoso `#0B5563` y rojo solo emergencia; (B) conservar el rojo de marca `#b91c1c` y añadir un "rojo SOS" más oscuro con icono fijo; (C) otro. Cambiar la marca implica `COLOR_MARCA`, `--color-marca`, iconos/manifest/OG. **No es "borrar core", pero es identidad: confirmar.**
2. **Tipografía:** Lexend + Source Sans 3, o solo Lexend (menos peso), o conservar Geist.
3. **Bandera `PUENTE_UI`** y fecha para hacer v2 el defecto; **retirar v1 = REGLA #6.0 (3 confirmaciones)**.
4. **Portada vitrina en demo** (CTA a Sponsors y Empresas por encima de "Pedir ayuda") — recomiendo sí porque el objetivo real es difundir; fuera de demo se invierte el orden.
5. **¿Publicar el botón SOS?** Solo con coordinadores de turno (informe 02 P1). Hasta entonces `/sos` en Nivel 0.
6. **Wizard sin `textarea` por defecto** (campo libre colapsado "Algo más"): cambia el flujo probado; confirmar.
7. **Precios/tiers y entidad receptora** (informe 07): se conservan 3/10/25; ¿monto libre, tier Organización?
8. **Canal de contacto para empresas** (correo, Discussions, formulario externo) y **costo real** para `/apoyar`.
9. **Analítica mínima** (clics de CTA) sí/no y con qué herramienta.
10. **Idioma del README** (EN primero o ES primero).

## 13. Riesgos

- **SOS sin atención humana** (el mayor): un botón bonito crea expectativa. Mitigación: `SOS_ATENCION`, copy verídico, invariantes-test.
- **Confusión "patrocinar software" vs "donar a víctimas"** → estafa percibida. Mitigación §10.3; revisión legal del texto.
- **Wizard de 6 pasos más lento que un textarea para quien sabe qué quiere.** Mitigación: botón "Escribir en vez de elegir" que abre el modo v1 (conserva el formulario actual como alternativa) — **aditivo**.
- **`componerTexto` puede disparar el filtro de teléfonos del servidor** o cambiar la prioridad del triage; hay tests obligatorios.
- **Tipografía y fuentes en 2G**: puede ser contraproducente; medir (§11.4).
- **Doble mantenimiento v1/v2** durante la transición: acotar con fecha.
- **Revisión humana de traducciones** (informe 04) antes de activar idiomas con copy de seguridad.
- **Lo que no pude verificar**: renderizado real, soporte de `animation-timeline` por navegador, licencia/tamaño exactos de fuentes e iconos, pruebas con lector de pantalla, contenido real de `/recursos` y `/confianza` en pantalla.

## 14. Oportunidades de mejora (de esta investigación)

1. **Antes de aprobar nada:** capturas de v1 en 3 viewports + una pasada con VoiceOver/TalkBack; cuesta ~2 h y evita rediseñar a ciegas.
2. **Prototipo del wizard en 1 día** (F2 sin conectar a la BD) para probarlo con 5 personas reales (incluida una mayor de 60 años) antes de invertir en F0–F1.
3. **Quick win de bajo riesgo ya:** fusionar las bandas demo+simulacro, subir objetivos a 48 px en `/solicitar`, sustituir los emojis por SVG y corregir `/ayudar` ("donar" vs "apoyar") — mejora lo que Cristian percibe sin tocar el flujo.
4. **Grabar el GIF/MP4 de 10 s del recorrido de demo** para README/OG y Show HN cuando F1 esté lista (con datos de ejemplo, sin PII).

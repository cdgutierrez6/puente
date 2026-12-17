# 11 — Arquitectura, seguridad y privacidad: SOS, geografía mundial, API v1, demo vs real

Fecha: 2026-12-15 · Rama `feat/puente-produccion` · Fase: SOLO LECTURA de código + búsqueda web.
Skills aplicadas: `arquitecto-senior`, `senior-security-auditor`, `backend-senior`, `legal-advisor:legal-advisor`.
Esto es un **diseño propuesto**, no código ni migración. No es asesoría jurídica (ver §12).

> **Regla #6.0.** Todo aquí es AÑADIR. Nada se borra ni renombra. Cada punto que reduciría algo existente
> está marcado **DECISIÓN PENDIENTE de Cristian (requiere 3 confirmaciones)**.

---

## 0. Veredicto corto (lo que cambia decisiones)

1. **El SOS es una puerta de entrada nueva (`AlertaSOS`), no un `Caso` más.** Tiene otro ciclo de vida, otra
   retención (días, no semanas), otro riesgo y otra pregunta operativa: *quién lo ve*. Se **promueve** a
   `Caso`+`ItemDeAyuda` solo cuando un humano lo confirma, y así reutiliza reclamo, relay mediado, reveal y
   auditoría que ya existen (1149+146+242 tests). Es lo que menos código nuevo y menos superficie de PII crea.
2. **El SOS jamás pasa por la IA.** Triage por reglas deterministas. Esto quita al SOS de la dependencia del DPA
   con Anthropic (bloqueante de DEUDA.md) y elimina una transferencia internacional de la dato más sensible.
3. **Un SOS nunca se rechaza por abuso; se ordena.** Sin captcha, sin bloqueo. El abuso baja prioridad en la cola,
   no impide el envío. Esto es una **excepción deliberada** a la política `alFallar: "cerrar"` que usa
   `/api/solicitudes` (§2.7) y debe quedar como invariante con test.
4. **Demo y real = dos proyectos Vercel + dos proyectos Neon + una marca de despliegue en la BD** que el arranque
   compara con `PUENTE_MODO` (§6). Hoy el único freno es una variable de entorno; la falla realista es pegar la
   `DATABASE_URL` equivocada, y eso hoy no lo detecta nadie.
5. **Hallazgo que corrige la premisa del encargo:** en Vercel Hobby el límite de duración de función hoy es
   **300 s** (default y máximo), no 10 s (fuente §8). Lo que SÍ muerde en Hobby: cron **una vez al día con
   precisión de ±59 min**, **1 M de invocaciones/mes**, **logs de runtime de 1 hora**, y la cláusula de uso
   no comercial (**NO VERIFICADO** en la fuente primaria; ver §8). El polling del panel de SOS rompe el tope de
   invocaciones en Hobby con pocos coordinadores (cuenta en §3.3).
6. **Hoy nadie atiende un SOS.** Ningún diseño técnico arregla eso. Por eso el interruptor `SOS_ATENCION` y el
   Nivel 0 (123 + compartir + Plus Code) son parte de la arquitectura, no del copy.

---

## 1. Modelo de datos — geografía mundial (aditivo)

### 1.1 Estado actual (leído en `prisma/schema.prisma`)

`Departamento(codDane Char(2))` → `Municipio(codDane Char(5), lat/lng Float?)`; `Caso.codMpio Char(5) NOT NULL`
con FK `Restrict`; `ZonaBase.codMpio` PK 1:1 con `Municipio`; `ZonaVulnerabilidad(incidenteId, codMpio)`;
`Organizacion.zonaCoberturaCodMpio String[]`; `OfertaAyuda.zonaCodMpio String[]`. Todo está soldado a DANE.

### 1.2 Diseño (opción A del informe 03, confirmada)

Tablas **nuevas**; las existentes no se tocan. Las columnas `Float lat/lng` de `Municipio` se conservan.

```prisma
// NUEVO — procedencia y licencia por carga. Una fila por (fuente, versión).
model GeoFuenteRelease {
  id          String   @id @default(uuid()) @db.Uuid
  fuente      GeoFuente              // GEONAMES | DANE_DIVIPOLA | MANUAL
  version     String                 // fecha del snapshot o versión DANE
  licencia    String                 // "CC-BY-4.0", "CC-BY-SA-4.0"... (texto, no inferido)
  atribucion  String
  urlFuente   String
  sha256      String                 // del archivo crudo; reproducibilidad del ETL
  obtenidoEn  DateTime
  unidades    GeoUnidad[] @relation("CreadaEn")
  @@unique([fuente, version])
  @@map("geo_fuente_release")
}

// NUEVO — una unidad administrativa, de país (nivel 0) a ADM3.
model GeoUnidad {
  id              String   @id @default(uuid()) @db.Uuid   // estable; jamás se reutiliza
  paisIso2        String   @db.Char(2)
  nivel           Int      @db.SmallInt                     // 0 país · 1 ADM1 · 2 ADM2 · 3 ADM3 (CHECK 0..3)
  parentId        String?  @db.Uuid
  ruta            String                                    // "CO/05/05001": ancestros, para roll-up y prefijos
  fuente          GeoFuente
  fuenteId        String                                    // geonameid o codDane; id de la FUENTE
  codigoLocal     String?                                   // admin1/admin2 code de la fuente
  nombre          String
  nombreAscii     String?
  lat             Float?                                    // centroide; Float, igual que Municipio
  lng             Float?
  poblacion       Int?
  legacyCodDane   String?  @unique @db.Char(5)              // 1:1 con Municipio.codDane (solo Colombia, nivel 2)
  validoDesde     DateTime @default(now())
  validoHasta     DateTime?                                 // se MARCA, nunca se borra la fila
  reemplazadaPorId String? @db.Uuid
  creadaEnReleaseId String @db.Uuid
  vistaEnReleaseId  String @db.Uuid                         // último release donde aún aparece

  parent    GeoUnidad?  @relation("Jerarquia", fields: [parentId], references: [id], onDelete: Restrict)
  hijos     GeoUnidad[] @relation("Jerarquia")
  nombres   GeoUnidadNombre[]
  creadaEn  GeoFuenteRelease @relation("CreadaEn", fields: [creadaEnReleaseId], references: [id])

  @@unique([fuente, fuenteId])
  @@index([paisIso2, nivel])
  @@index([parentId])
  @@index([ruta(ops: raw("text_pattern_ops"))])             // prefijos: WHERE ruta LIKE 'CO/05/%'
  @@map("geo_unidad")
}

model GeoUnidadNombre {                                     // nombres alternos por idioma (GeoNames alternateNames)
  unidadId String @db.Uuid
  idioma   String @db.VarChar(8)
  nombre   String
  preferido Boolean @default(false)
  unidad   GeoUnidad @relation(fields: [unidadId], references: [id], onDelete: Cascade)
  @@id([unidadId, idioma, nombre])
  @@map("geo_unidad_nombre")
}

// NUEVO — cobertura de organización por unidad (reemplaza SOLO en uso futuro a zonaCoberturaCodMpio[]).
model OrganizacionCobertura {
  organizacionId String @db.Uuid
  geoUnidadId    String @db.Uuid
  @@id([organizacionId, geoUnidadId])
  @@index([geoUnidadId])
  @@map("organizacion_cobertura")
}
```

Cambios sobre tablas existentes: **una sola columna nullable** — `Caso.geoUnidadId Uuid?` (FK `SetNull`, índice).
Nada más. `Caso.codMpio`, `Municipio`, `ZonaBase`, `ZonaVulnerabilidad` y los arrays de cobertura **quedan como están**.

### 1.3 Reglas de coexistencia con DANE (una sola fuente de verdad por dato)

- **Colombia nivel 1-2 sale de DANE, no de GeoNames.** El ETL genera `geo_unidad` desde `Departamento`/`Municipio`
  (`fuente=DANE_DIVIPOLA`, `legacyCodDane = codDane`, centroide copiado de `Municipio.lat/lng`). GeoNames aporta
  solo el nivel 0 de CO. Así no hay dos "Medellín". Test: `∀ Municipio ⇒ ∃! GeoUnidad con legacyCodDane` y
  centroides iguales (invariante = build roja).
- **Backfill idempotente** `Caso.geoUnidadId` desde `legacyCodDane` (un `UPDATE ... WHERE geo_unidad_id IS NULL`).
- **Sin reutilizar ids**: una unidad que desaparece de una fuente recibe `validoHasta` y `reemplazadaPorId`; los
  `Caso`/`AlertaSOS` antiguos siguen apuntando a una fila que existe (nunca FK colgante).
- **Roll-up para k-anonimato (ADR-0002 intacto, K=5):** si una unidad tiene < K casos, el mapa agrega al
  padre por `ruta`. El `HAVING count(*) >= 5` se mantiene en SQL. Fuera de Colombia el mapa usa el centroide de
  ADM1/ADM2 (nunca coordenadas del caso). El K=5 no es comparable entre unidades de tamaños muy distintos (ya
  señalado en el informe 03): se valida con `senior-security-auditor` antes de abrir el mapa a otros países.
- **Licencia por fila**, no por archivo: el JSON servido incluye `release` y la atribución se muestra en la UI.
  Fuentes ODbL/GPL/no comercial quedan fuera del artefacto servido (informe 03).
- **Servir** como JSON estático versionado por país (shards por ADM1 si > ~1.500 filas); la BD es fuente de
  verdad y validación (el servidor rechaza un `geoUnidadId` inexistente). `/api/municipios` no cambia.

### 1.4 DECISIÓN PENDIENTE de Cristian (requiere 3 confirmaciones)

**Relajar `Caso.codMpio` (NOT NULL, FK Restrict, Char(5)) para casos fuera de Colombia.** Es un cambio de contrato
de la tabla central y de ~todos los tests de integración. Dos caminos, ninguno recomendado "por inercia":
- **(i) Recomendado para el piloto: no relajarla.** `Caso` sigue siendo solo-Colombia; el selector mundial alimenta
  `AlertaSOS` y la demo. Fuera de CO el SOS llega a la cola del coordinador pero **no se promueve** a `Caso` ni
  se asigna a organizaciones (honesto: no hay organizaciones vetadas fuera de CO).
- **(ii)** Hacer `codMpio` nullable + CHECK `(cod_mpio IS NOT NULL OR geo_unidad_id IS NOT NULL)`. Reduce una garantía
  (todo caso tiene municipio DANE) → decisión de producto.

---

## 2. `AlertaSOS` — entidad, privacidad, abuso

### 2.1 Por qué entidad aparte (opciones evaluadas)

| Opción | Pro | Contra | Veredicto |
|---|---|---|---|
| A. Un `Caso` con urgencia `CRITICO_VIDA` | Cero tablas | `Caso.codMpio NOT NULL`, TTL de semanas, `Consentimiento`, triage con IA, `ItemDeAyuda` obligatorio: el SOS es un dato de segundos con ubicación exacta; mezclarlo contamina el modelo y los tests de purga | Descartada |
| B. `AlertaSOS` aparte + promoción a `Caso` por humano | Retención propia (7 d), cola propia, sin IA, reutiliza reclamo/relay/reveal al promover | 2 tablas nuevas, una transición explícita | **Elegida** |
| C. Servicio externo de alertas | Aislamiento fuerte | Segundo sistema que operar con un solo mantenedor | Descartada (disparador: ≥2 equipos) |

### 2.2 Esquema (Prisma, propuesta). Enums **nuevos**; no se añaden valores a `CanalReporte`/`ViaIntake` (evita tocar `enums-prisma-parity.test.ts`).

```prisma
enum SosEstado {
  RECIBIDA            // en la BD; ningún humano la ha visto
  EN_REVISION         // un coordinador la abrió/tomó
  CONTACTO_INTENTADO  // se intentó llamar
  DERIVADA            // promovida a Caso (casoId) → relay/reclamo existentes
  ESCALADA_123        // coordinador (con autorización de la persona) llamó/guió al 123
  CERRADA
  CANCELADA_USUARIO   // la persona canceló (≤5 s) o marcó "fue un error"
  DUPLICADA
  DESCARTADA          // solo humano; la persona ve "cerrada", jamás "falsa alarma"
}
enum SosCanal { WEB_PWA  APP_TWA  SMS_MANUAL  VOZ_COORDINADOR }  // SMS/VOZ: lo registra un humano
enum SosPrecision { PRECISA  APROXIMADA  SIN_PIN  MANUAL }       // ≤50 m · 50–500 m · >500 m · selects/Plus Code tipeado
enum SosEventoTipo { CREADA UBICACION_ACTUALIZADA VISTA TOMADA CONTACTO_INTENTADO CONTACTO_OK
                     UBICACION_REVELADA ESCALADA_123 DERIVADA CERRADA CANCELADA DUPLICADA DESCARTADA
                     PII_PURGADA ESCALAMIENTO_TURNO }

model AlertaSOS {
  id                 String       @id @default(uuid()) @db.Uuid
  estado             SosEstado    @default(RECIBIDA)
  canal              SosCanal
  // Tiempos: el del dispositivo NO es confiable; se guardan ambos.
  creadaEn           DateTime     @default(now())      // servidor
  capturadaEnCliente DateTime                         // reloj del dispositivo (acotado: ver §5)
  // Ubicación mínima
  paisIso2           String?      @db.Char(2)
  geoUnidadId        String?      @db.Uuid            // elegido por la persona con selects (nunca texto libre)
  precision          SosPrecision
  precisionM         Int?                              // radio de incertidumbre, en claro (no sensible solo)
  ubicacionCifrada   String?                           // AES-256-GCM: {lat,lng,fuente,capturadaEn}; ver §2.4
  // Contacto (todo opcional; sin teléfono la alerta igual entra)
  telefonoCifrado    String?
  nombreCifrado      String?
  mensajeCifrado     String?                           // ≤280 car.; opcional
  situacion          String[]                          // preset cerrado: HERIDOS, ATRAPADO, SIN_AGUA, NINOS, ...
  esPorTercero       Boolean      @default(false)      // si true, la ubicación es la del REPORTANTE, no la víctima
  // Abuso / cola (sin PII)
  riesgoAbuso        Int          @default(0) @db.SmallInt   // 0..100, SOLO ordena la cola
  señalesAbuso       Json?                             // códigos, nunca valores
  prioridadCola      Int          @default(0)
  dedupeHash         String?                           // HMAC con PII_INDEX_KEY (ver §2.6); nunca el teléfono
  duplicadaDeId      String?      @db.Uuid
  version            Int          @default(0)          // concurrencia optimista al tomar
  // Seguimiento sin cuenta (mismo patrón que Caso.seguimientoTokenHash)
  seguimientoTokenHash String     @unique
  // Consentimiento versionado (cierra la brecha de DEUDA.md "sin versión/alcance")
  consentimientoVersion String
  consentimientoTextoSha256 String
  consentimientoEn   DateTime
  // Atención humana
  atendidaPorId      String?      @db.Uuid
  tomadaEn           DateTime?
  cerradaEn          DateTime?
  motivoCierre       String?                           // enum cerrado en código; sin texto libre con PII
  casoId             String?      @unique @db.Uuid     // si se promovió
  incidenteId        String?      @db.Uuid
  esSimulacro        Boolean      @default(false)      // copiado de PUENTE_MODO/incidente; congelado
  // Retención
  caducaPiiAt        DateTime
  piiPurgadoEn       DateTime?

  eventos AlertaSOSEvento[]
  @@index([estado, prioridadCola(sort: Desc), creadaEn])   // la cola
  @@index([caducaPiiAt])                                    // barrido de purga
  @@index([dedupeHash, creadaEn])
  @@index([geoUnidadId])
  @@map("alerta_sos")
}

// Auditoría APPEND-ONLY y SIN PII (solo códigos e ids). Sobrevive a la purga de la alerta.
model AlertaSOSEvento {
  id        String        @id @default(uuid()) @db.Uuid
  alertaId  String        @db.Uuid
  tipo      SosEventoTipo
  actorId   String?       @db.Uuid     // User coordinador; null = sistema/persona
  creadoEn  DateTime      @default(now())
  detalle   Json?                      // {motivo:"...", ip_hash?:no}; JAMÁS coordenadas ni teléfono
  alerta    AlertaSOS     @relation(fields: [alertaId], references: [id], onDelete: Restrict)
  @@index([alertaId, creadoEn])
  @@index([actorId, creadoEn])         // detección de cosecha por coordinador
  @@map("alerta_sos_evento")
}
```

Notas de diseño:
- **No se persiste la IP** (coherente con 02-sos §11.5). El abuso por IP vive en `rate_limit` (efímero, ya hasheado
  por `acotarClave`). Se guarda solo `riesgoAbuso` (número) y códigos de señal.
- `onDelete: Restrict` en el evento: el log no se pierde por accidente; la purga **anula columnas de PII**, no borra la fila
  (mismo patrón que `Caso.piiPurgadoEn`).
- **Append-only a nivel de BD** (Prisma no lo expresa; va en la migración SQL): trigger `BEFORE UPDATE OR DELETE ON
  alerta_sos_evento` que lanza excepción. Un test de integración intenta `UPDATE`/`DELETE` y espera fallo.
- Migración **idempotente y reversible** (`CREATE TABLE IF NOT EXISTS`, `CREATE TYPE` guardado con `DO $$ ... EXCEPTION WHEN
  duplicate_object`, `down` documentado: `DROP TABLE alerta_sos_evento, alerta_sos; DROP TYPE ...`). Va en **dos merges**
  (DEUDA: carrera migración/despliegue): primero la migración aditiva, después el código.
- Cambio de schema = **T2** → pasa por `/sdd`.

### 2.3 Quién la ve y por cuánto tiempo

| Actor | Ve | Cuándo | Plazo |
|---|---|---|---|
| La persona (token de seguimiento) | Estado en lenguaje honesto; **nunca** coordenadas ni nombre del coordinador | siempre | hasta `caducaPiiAt` |
| Coordinador de turno (`COORDINADOR`/`ADMIN`, vigente en BD) | Cola con `situacion`, `precision`, `geoUnidad`, edad, riesgo. **Ubicación exacta/teléfono solo tras "revelar"** (registra `UBICACION_REVELADA` + motivo) | turno activo | hasta cierre + purga |
| Organización | **Nada del SOS.** Solo ve el `Caso` que el coordinador promueve, con el contrato `reveal` existente | tras `DERIVADA` | el del caso |
| Público / mapa / exportaciones | **Nada.** SOS excluido del `/api/mapa`, de CSV/HXL y de cualquier agregado hasta anonimización | nunca | — |
| Terceros (tiles, geocoders, analytics) | **Nada.** Prohibido enviar coordenadas exactas a terceros (informe 03) | nunca | — |

**Retención (PROPUESTA; a validar con abogado):** columnas de PII (`ubicacionCifrada`, `telefonoCifrado`, `nombreCifrado`,
`mensajeCifrado`) → `NULL` cuando `cerrada` **+ 24 h**, y como tope absoluto **7 días desde la última actividad**
(`caducaPiiAt`). Reusa `core/mantenimiento` (nueva tarea `sosVencido`, mismo patrón de lote y presupuesto). La fila
esqueleto + eventos sin PII se conservan (estadística, auditoría). **Las copias de seguridad de Neon retienen datos
purgados durante su ventana (DEPLOY.md lo marca pendiente)**: la política de retención pública debe decirlo, o la ventana
de PITR debe ser ≤ al plazo prometido.

### 2.4 Cifrado en reposo con `PII_ENC_KEYS`

Reusa `core/privacy/cifrado.ts` tal cual (AES-256-GCM, sobre `v1.<kid>.<iv>.<tag>.<ct>`, AAD ligada a fila y columna):
`aadPii("alerta_sos", "ubicacion", alerta.id)` y análogos. Copiar un sobre a otra fila falla la autenticación. El
`Cifrador` se inyecta (frontera core→lib congelada por `arquitectura.test.ts`).

Pendiente real (DEUDA.md): **herramienta de re-cifrado** para poder retirar un `kid`. Para SOS es menos grave (vida
corta de 7 días: rotar la clave activa y esperar al barrido) → se documenta "retirar un kid tras ≥ 8 días de rotarlo", sin
herramienta. Para `Caso` sigue abierta.

**Clave nueva y separada:** `PII_INDEX_KEY` (HMAC-SHA256) para el índice ciego de duplicados (§2.6). No reutilizar
`PII_ENC_KEYS` para HMAC (separación de usos; DEPLOY.md debe documentarla junto con su respaldo).

### 2.5 Precisión e incertidumbre

- `precisionM` se guarda en claro; `precision` se **calcula en el servidor** con los umbrales de 02-sos (≤50 m PRECISA,
  50-500 APROXIMADA, >500 SIN_PIN). El cliente no decide la clase.
- El servidor **no confía** en `accuracy`: la acota (`min(accuracy, 100 000)`), descarta lat/lng fuera de rango, `NaN`,
  `(0,0)` exacto y coordenadas que no caigan en el país elegido (a menos que `esPorTercero`; en ese caso se marca).
- La UI del coordinador siempre pinta **círculo de incertidumbre**, nunca un pin solo (invariante 6 de 02-sos).
- Con `esPorTercero=true` la ubicación es la del reportante y se rotula así (ya señalado en DEUDA.md).

### 2.6 Anti-abuso sin bloquear a víctimas reales

Principio: **aceptar siempre, ordenar después.** Sin cuenta, sin captcha.

1. **Rate-limit con política distinta**: `consumirLimite({ clave: "sos:"+ip, ..., alFallar: "abrir" })`. Si el limitador
   falla, la alerta entra con `riesgoAbuso` alto en vez de recibir 503. Si el limitador dice "excedido", **igual se
   persiste** (la fila entra con `señalesAbuso=["RAFAGA_IP"]` y prioridad baja) y la respuesta es 201/200 idéntica
   (jamás un 429 visible a la persona: 02-sos §11.4). Excepción deliberada, con test: "ante exceso de tasa, el POST
   /v1/sos nunca devuelve 429".
2. **Tope duro anti-DoS de almacenamiento** (no de aceptación): cuota global/hora por tabla; superada → se descartan las de
   `riesgoAbuso ≥ 90` **y se alerta al equipo**; las demás siguen. Es la única ruta de rechazo y se mide.
3. **Identificador de dispositivo, no huella.** `X-Device-Id`: UUID aleatorio generado en el cliente y guardado en
   IndexedDB. **Se descarta "huella" de navegador** (canvas/fuentes/etc.): es rastreo, requiere consentimiento propio,
   es poco fiable y contradice la minimización. Se usa solo como clave de `rate_limit` (hasheada) y para detectar
   ráfagas; no se persiste en `alerta_sos`.
4. **Proof-of-work liviano como *señal*, nunca como puerta.** El cliente calcula un hashcash pequeño (p. ej. 16-18 bits,
   ~50-300 ms en un móvil medio; **no medido en esta fase**) en segundo plano mientras la persona rellena. El servidor
   emite un reto sin estado (HMAC de `{ventana, deviceId}`). Con PoW válido: `riesgoAbuso -= 25`; sin PoW: la alerta
   entra igual, solo sube en la cola más lento. La dificultad sube **para la cola**, no para la persona: bajo
   inundación solo se exige más PoW para ocupar posiciones altas. *Riesgo*: un móvil muy lento o sin JS crypto
   → por eso nunca bloquea.
5. **Dedupe con índice ciego:** `dedupeHash = HMAC(PII_INDEX_KEY, telefonoNormalizado ‖ celda100m ‖ ventana10min)`.
   Mismo hash → se fusiona en la alerta existente (`duplicadaDeId`, contador de eventos). La respuesta al cliente es la
   **misma** exista o no un duplicado (evita el oráculo "¿ya hay una alerta con este teléfono?", amenaza S6).
6. **Puntaje de riesgo** (solo ordena): ubicación fuera del incidente activo, mismo `deviceId` > N alertas/día, sin
   teléfono, `accuracy` extremo, patrón de ráfaga, `esPorTercero` sin contacto. Ningún puntaje "descarta".
7. **Verificación = llamada del coordinador**, no un código por SMS (no existe número SMS de Puente; informe 02).
8. **Falsa alarma**: la marca solo la pone un humano; la persona ve "Caso cerrado". Para disparo accidental hay
   `CANCELADA_USUARIO` (botón "fue un error", ventana de 5 s de cancelación local antes de enviar).

---

## 3. Ruteo de una alerta

### 3.1 Flujo

```
Persona ─(PWA/TWA, outbox IndexedDB)→ POST /api/v1/sos ─┬→ INSERT alerta_sos + evento CREADA (1 tx)
                                                        ├→ INSERT notificacion_guardia (outbox durable)   ← nunca solo `after()`
                                                        └→ 201 {recibo, estadoHonesto, tokenSeguimiento}
Barrido/cola ──► Web Push + panel (polling) ──► Coordinador de turno: ABRE → llama → decide
      decide:  (a) guiar al 123  (b) llamar al 123 en su nombre (si ella autoriza)  (c) PROMOVER → Caso+Item → relay/reclamo existentes
```

### 3.2 Notificación a coordinadores y organizaciones por zona

- **Coordinadores:** vista nueva `/panel/sos` (no toca las existentes), gateada con `requerirCoordinacion()` ya existente.
  Orden de la cola: `prioridadCola` = `situacion` (heridos/atrapado) + edad con envejecimiento (que una vieja no muera de
  hambre) − `riesgoAbuso`. Estado "sin atención" = `RECIBIDA` con edad > T: se destaca en el panel **y se refleja a la persona**
  ("aún no lo revisa una persona").
- **Despertador de guardia — puerto `NotificadorGuardia`** (mismo patrón que `CanalRelay`): adaptador `WebPush` (VAPID,
  librería `web-push`; **dependencia nueva a justificar** y a fijar por SHA) y adaptador `Email` como respaldo. WhatsApp: no
  (F7). **Contenido de la notificación: solo "Nueva alerta (prioridad alta)" + id opaco**; nunca ubicación, teléfono ni nombre
  (pantalla de bloqueo, historial del SO, proveedor de push). iOS: Web Push solo en PWA instalada (informe 05; **NO
  VERIFICADO aquí**).
- **Durabilidad:** `after()`/`waitUntil` es *best-effort y sin reintento* (leído en
  `node_modules/next/dist/docs/app/api-reference/functions/after.md`: "stops if the request reaches its maxDuration"). Por
  eso la notificación se escribe en `notificacion_guardia(alertaId, canal, estado, intentos, proximoIntentoEn)` en la **misma
  transacción** que la alerta, y la envía `after()` **más** un barrido (cron/poll). Si nada la envía, el panel abierto la
  muestra de todas formas: el push es un despertador, la fuente de verdad es la cola.
- **Escalamiento por falta de atención:** si `RECIBIDA` supera T minutos, se notifica al siguiente de la lista de guardia. Un
  cron **diario** (Hobby) no sirve para esto; en Hobby el escalamiento es **oportunista** (se evalúa en cada poll y en cada
  alerta nueva). Con Pro, cron por minuto (§8).
- **Organizaciones por zona:** nunca reciben el SOS. El coordinador **promueve** (`DERIVADA`): crea `Caso`
  (`viaIntake=AUTO_REPORTE`, `canal=WEB`) + `ItemDeAyuda(categoria, urgencia=CRITICO_VIDA)` **en una transacción**, enlaza
  `alerta.casoId`, y desde ahí rige el matching y el relay existentes (`OfertaAyuda`/`OrganizacionCobertura`). **Fuera de
  Colombia no hay promoción** mientras `Caso.codMpio` siga NOT NULL (§1.4 i): el SOS queda en la cola del coordinador, y la
  UI lo dice ("no hay organizaciones vetadas en tu zona").

### 3.3 Tiempo real: polling, SSE o push (con cuentas)

| Opción | Costo en Vercel | Veredicto |
|---|---|---|
| Polling cada 5-10 s, `GET /api/v1/panel/sos?desde=<cursor>` con ETag/304 | Cada poll = 1 invocación. 5 coordinadores × 1 poll/10 s × 24 h × 30 d ≈ **1,3 M/mes > 1 M del plan Hobby** (tope: §8) | **v1 recomendada**, solo con pestaña visible (`visibilityState`) y backoff 5→30 s sin cambios; exige Pro o poca guardia |
| SSE | Conexión larga por coordinador; consume duración/memoria provisionada; hay que reconectar antes de `maxDuration`; el pooler de Neon no soporta `LISTEN/NOTIFY` | Diferido; revisar si el polling supera el presupuesto |
| Web Push | Barato; no es fuente de verdad; iOS limitado | **Complemento**, no sustituto |

El panel sigue funcionando sin push ni SSE: el polling es el piso de fiabilidad.

### 3.4 Qué se promete a la persona (copy fijo, probado con tests)

Texto permitido: "Tu aviso quedó guardado en Puente. **No es una llamada de emergencia y no garantizamos respuesta.** Si estás en
peligro, llama al 123." Estados visibles: `RECIBIDA` → "Recibido. Todavía no lo revisa una persona."; `EN_REVISION` → "Un
coordinador lo está revisando."; `CONTACTO_INTENTADO` → "Intentamos contactarte."; `CERRADA` → "Caso cerrado.". **Prohibidos**
(test que falla el build): "ayuda en camino", "ya vamos", tiempos estimados, "rescate", nombre del coordinador. Con
`SOS_ATENCION=SIN_TURNO` la primera pantalla cambia (123 primero; "dejar aviso, lo verá un coordinador cuando haya turno").

---

## 4. API v1 versionada (web + app)

### 4.1 Principios
- **Contrato primero.** OpenAPI 3.1 en `docs/api/openapi.yaml` + test de contrato en CI que valida respuestas reales contra
  él. Generación desde zod: spike de 1 día con `@asteasolutions/zod-to-openapi` (compatibilidad con **zod 3.25** **NO
  VERIFICADA**; DEUDA.md prohíbe importar `zod/v4` hasta migrar). Plan B sin dependencia: YAML a mano + test que compara los
  esquemas zod (`z.toJSONSchema` no disponible en v3) con el YAML campo a campo.
- Las rutas actuales (`/api/solicitudes`, `/api/mapa`, `/api/municipios`, `/api/organizaciones`, `/api/seguimiento/[token]`,
  `/api/salud`) **se conservan idénticas**; `/api/v1/*` son **alias** que importan el mismo servicio (REGLA #6.0 y los 242 E2E
  no se tocan).
- Dentro de `v1` solo cambios aditivos; retirar algo = `v2` + cabeceras `Deprecation`/`Sunset` ≥ 6 meses.
- Errores `application/problem+json` (RFC 9457); en rutas actuales se mantiene el formato `{error}` existente.
- Escrituras: `Idempotency-Key` **obligatoria** (regex ya existente `^[A-Za-z0-9._:-]{22,128}$`; un UUID de 36 sirve).
- Sin CORS por defecto (la PWA y la TWA son del mismo origen); lectura pública para sandboxes de empresas con allowlist.

### 4.2 Superficie

| Método y ruta | Auth | Notas |
|---|---|---|
| `GET /api/v1/salud` | — | alias; añade `{modo, version}`; nunca secretos |
| `GET /api/v1/geo/paises` · `GET /api/v1/geo/{iso2}/unidades?padre=` | — | JSON versionado, `Cache-Control` largo + ETag |
| `GET /api/v1/emergencia/{iso2}` | — | número + `confianza`, `fuente`, `consultadoEn` (informe 04) |
| `POST /api/v1/sos` | anónima + `Idempotency-Key` + `X-Device-Id` (+ PoW opcional) | **jamás 429 visible** (§2.6); responde 201 / 200 idempotente |
| `PATCH /api/v1/sos/{id}/ubicacion` | Bearer seguimiento | `secuencia` monótona; guarda la de menor `precisionM` (mejora un fix tardío sin 409) |
| `GET /api/v1/sos/{id}/estado` · `POST .../cancelar` | Bearer seguimiento | el token **va en `Authorization`, no en la URL** (las URLs terminan en logs/Referer); el magic-link web `/seguimiento/[token]` sigue igual |
| `POST /api/v1/solicitudes` · `GET /api/v1/mapa` | igual que hoy | alias |
| `GET /api/v1/panel/sos` (cursor keyset) | sesión coordinador | cola; `If-None-Match` |
| `POST /api/v1/panel/sos/{id}/{tomar|contactar|derivar|escalar-123|cerrar|descartar}` | sesión coordinador | `tomar` usa `version` (409 si otro la tomó) |
| `POST /api/v1/panel/sos/{id}/revelar` | sesión coordinador + motivo | audita `UBICACION_REVELADA`; rate-limit y detección de cosecha por coordinador (extiende `detectarCosecha`) |

### 4.3 Tres planos de autenticación (no mezclar)
1. **Anónimo** (víctima que envía): sin identidad; se protege con idempotencia, rate-limit/señales y validación estricta.
2. **Token de seguimiento** (víctima que consulta): 256 bits, solo el hash en BD, derivable de la `Idempotency-Key` con HMAC
   (patrón de `derivarTokenSeguimiento`, **con dominio propio** `puente:sos-seguimiento:v1:`). Acoplamiento a anotar: **rotar
   `AUTH_SECRET` invalida los tokens derivados**; para el SOS conviene un secreto propio `SOS_TOKEN_SECRET` (decisión menor).
3. **Panel**: cookie de Auth.js. **La TWA y la PWA corren en el navegador del sistema → comparten sesión; no hacen falta
   tokens nativos para el panel.** Solo una app nativa (Expo, no recomendada en el informe 05) los necesitaría, y entonces
   exige antes resolver `tokenVersion`/sesiones en BD (DEUDA.md): access ≤ 15 min + refresh rotativo con detección de reuso,
   guardados en Keychain/Keystore. Hasta entonces, **ningún rol de panel en clientes nativos**.

---

## 5. Offline: idempotencia de envíos diferidos

- **Clave generada al crear el BORRADOR**, persistida en IndexedDB *antes* del primer envío; todo reintento (con red
  intermitente, app reabierta) usa la misma clave. El servidor reserva la clave **dentro de la misma transacción** que crea la
  alerta (patrón de `intake/servicio.ts`): dos envíos concurrentes no crean dos alertas.
- **Diferencia con `/api/solicitudes`:** allí "misma clave + otro cuerpo ⇒ 409 `CLAVE_REUSADA`". En SOS eso sería un fallo
  cruel (un fix de GPS mejor cambia el cuerpo). Solución: el POST inicial es inmutable (misma clave + cuerpo distinto ⇒ **200
  con la alerta ya existente**, ignorando el cuerpo nuevo, y registrando evento `UBICACION_ACTUALIZADA` **no**); las
  mejoras de ubicación van por `PATCH .../ubicacion` con `secuencia`. Un test fija esta distinción.
- **Reloj del dispositivo**: `capturadaEnCliente` se acepta pero se **acota** (`creadaEn - 7 d ≤ valor ≤ creadaEn + 5 min`).
  El coordinador ve siempre **"ubicación de hace X"** calculada contra `creadaEn` y `capturadaEnCliente`; si > 30 min se
  rotula "posible ubicación desactualizada" y la cola no la trata como precisa.
- **Recibo:** la UI solo dice "Enviado" tras recibir el 201 con `alertaId` y `creadaEn`. Antes: "Guardado en tu teléfono;
  se enviará cuando haya señal" + Plan B (123, compartir con contacto, Plus Code). En iOS la cola solo se vacía con la app
  abierta (sin Background Sync; informes 02/05) y el almacenamiento puede caducar (informe 05: **NO VERIFICADO el plazo**).
- **Borrar el rastro local**: tras el 201 se elimina la ubicación del outbox local, y hay botón "Salir rápido / borrar este
  aviso de mi teléfono" (violencia doméstica: un tercero con acceso al dispositivo, amenaza S7).
- **Sin red durante 72 h**: la alerta vieja **no se descarta** en silencio; el cliente pregunta "¿sigue siendo necesario?".

---

## 6. De `PUENTE_MODO=demo` a piloto/producción

### 6.1 Qué hay hoy (leído en `src/lib/env.ts`, `modo.ts`)
`MODOS = demo|piloto|produccion`; sin default silencioso en producción; claves PII validadas siempre; **fuera de demo se
exigen** `PII_ENC_KEYS`, `CRON_SECRET`, `DIRECT_URL`, `TRIAGE_IA_AUTORIZADA`. `iaPermitida()` exige clave + modo ≠ demo + autorización.
El intake en demo rechaza datos personales (`problemasDeSolicitudDemo`).

### 6.2 Cambios propuestos en `env.ts` (todos aditivos y validados por zod con los mismos mensajes sin valor)

| Variable | Demo | Piloto/Producción | Regla fail-fast |
|---|---|---|---|
| `SOS_MODO` = `apagado`/`simulado`/`real` | `simulado` (forzado) | `apagado` por defecto; `real` solo declarado | `real` exige modo ≠ demo **y** `PII_ENC_KEYS`, `PII_INDEX_KEY`, `CRON_SECRET`, `SOS_TOKEN_SECRET` |
| `PII_INDEX_KEY` | opcional | obligatoria si `SOS_MODO=real` | ≥32 bytes base64 |
| `SOS_TOKEN_SECRET` | opcional | obligatoria si `SOS_MODO=real` | ≥32 car., distinta de `AUTH_SECRET` |
| `WEBPUSH_VAPID_PUBLIC/PRIVATE/SUBJECT` | no | requeridas si hay adaptador push | par válido |
| `PUENTE_ZONAS_PILOTO` (lista de ids geo) | — | obligatoria en `piloto` | SOS fuera de zona ⇒ solo Nivel 0 |
| `PUENTE_RESPONSABLE_NOMBRE/CONTACTO` | — | obligatorias | alimentan Política/Términos (identidad del Responsable) |

`SOS_ATENCION` (ACTIVA/SIN_TURNO) **no es env**: es un interruptor de runtime en tabla singleton `config_operativa`,
cambiable por coordinador. Si la BD no responde se lee como `SIN_TURNO` (fail-safe; sin BD tampoco se puede almacenar).

### 6.3 Qué guardas de demo se conservan (todas)
Banner persistente, IA apagada, rechazo de PII en el intake, `esSimulacro`, `db:reset:demo`, 43 casos sembrados, `Preview` siempre
demo. **Añadidos para el SOS demo:** la demo **sí** permite probar el botón de punta a punta (es la vitrina para empresas),
pero con (1) banner rojo "SIMULACRO: nadie recibe esto; si es real, llama al 123", (2) **coordenadas truncadas a 2 decimales
(~1 km) y sin teléfono/nombre** en el servidor aunque el cliente los envíe, (3) TTL 24 h, (4) cola con coordinadores *de
ejemplo* rotulados, (5) `esSimulacro=true` copiado y congelado. Una demo que parezca producción es un daño de Do No Harm.

### 6.4 Demo y real SEPARADOS (decisión recomendada)

```
puente-demo  (Vercel Hobby o Pro) ── Neon proyecto A ── PUENTE_MODO=demo ── sin claves reales
puente-app   (Vercel Pro)         ── Neon proyecto B ── PUENTE_MODO=piloto|produccion ── claves, cron/min
```
- **Proyectos Neon distintos, no ramas** de un mismo proyecto (facturación, región, DPA y borrado independientes;
  una rama hereda permisos del proyecto). `AUTH_SECRET`, `CRON_SECRET`, `PII_ENC_KEYS` **distintos** por despliegue.
- **Marca de despliegue en la BD** (la guarda que falta hoy): tabla `despliegue_marca(modo, creadoEn)` singleton, escrita por
  el seed/migración de cada entorno. `instrumentation.ts` y `/api/salud` comparan `marca.modo` con `PUENTE_MODO`; si difieren:
  **el proceso no escribe** (lecturas sí) y `/api/salud` responde 503 `MARCA_INCOHERENTE`. Cierra "pegué la DATABASE_URL de
  producción en Preview" y hace que `db:reset:demo` **se niegue** si la marca no es `demo` (hoy el runbook solo advierte
  "no lo ejecute contra una base con casos reales"). Invariante con test de integración.
- Para empresas: **sandbox** = tercer entorno efímero con datos sintéticos (informe 07), nunca la BD de `puente-app`.
- Auto-alojamiento: `docker-compose.yml` ya existe; documentar su modo `produccion` con las mismas guardas.

### 6.5 Bloqueantes de DEUDA.md: cuáles cierra este plan y cuáles no

| Bloqueante | Estado en repo (leído) | Con este plan |
|---|---|---|
| Purga de PII sin cron | Código + `vercel.json` listos; falta `CRON_SECRET`, desplegar, ejecutar una vez, alertar el 500 | Se **extiende** (`sosVencido`). Sigue abierto lo operativo. **Hobby: diario ±59 min sirve para retención, no para escalar SOS** |
| Rate-limit distribuido | Cerrado (Postgres, `ratelimit-pg.ts`) | Cerrado; el plan añade **política SOS fail-open** (§2.6) |
| Cifrado PII en reposo | La tabla de DEUDA dice "pendiente"; su "Actualización F5" dice **implementado** (`cifrado.ts` existe, lo leí). Discrepancia interna del documento | Se reutiliza para SOS. **Abierto:** re-cifrado para retirar `kid`; respaldo de claves fuera de Vercel; verificar sobre filas reales |
| DPA Anthropic + minimización | Pendiente (decisión del dueño); IA solo con `TRIAGE_IA_AUTORIZADA=true` | **El SOS no usa IA** → no depende del DPA. Sigue abierto para `Caso`. DPA de Vercel: solo Pro (informe 06); Neon: **NO VERIFICADO** |
| Operación humana del matching/SOS | Pendiente (no es código) | **No se cierra con código.** Se hace visible: `SOS_ATENCION`, estado "sin atención" a la persona, Nivel 0 |
| WhatsApp F7 | Pendiente; `RELAY_WHATSAPP_ENABLED=false` | Fuera de alcance; el SOS no lo necesita |
| JWT hasta 10 h / `tokenVersion` | Abierto (rol y suspensión SÍ se leen de BD por decisión, el borde edge no) | **Hay que cerrarlo antes de `SOS_MODO=real`**: un JWT robado ve la cola con ubicaciones. Mínimo: rutas `/panel/sos` y `/api/v1/panel/sos` exigen `usuarioVigente` **y** login reciente (≤ 4 h) |
| Sin 2.º factor para coordinadores | No encontré TOTP/MFA en `src` ni `prisma` (búsqueda por `totp|mfa|2fa`) | **Nuevo bloqueante**: quien revela ubicaciones exactas necesita MFA antes de datos reales |
| Carrera migración/despliegue | Abierta; mitigada con dos merges | Toda tabla nueva de este plan sigue la regla de dos merges |
| Plan de Vercel (Hobby no comercial, sin DPA) | Decisión abierta | §8 |
| `idempotency_key` sin índice por fecha; `email` sin `.max(254)` | Abiertos (menores) | Añadirlos en el mismo PR de migración aditiva |

---

## 7. Amenazas STRIDE específicas del SOS

Riesgo = probabilidad × impacto (A alto, M medio, B bajo). "Residual" = lo que no se elimina.

| # | STRIDE | Amenaza | R | Control (diseño) | Residual |
|---|---|---|---|---|---|
| S1 | **S**poofing | Alertas a nombre de otra persona / ubicación inventada | A | `esPorTercero`; ubicación del reportante rotulada; **nada se actúa sin llamada de verificación**; coordenadas validadas contra país/rangos | Un mentiroso convincente por teléfono |
| S2 | S | **Falso coordinador** llama a víctimas ("somos Puente, danos tu clave/dinero") | M | Copy y página `/confianza`: "Puente nunca pide dinero, códigos ni contraseñas"; llamadas desde número publicado; SMS/WhatsApp solo desde canales anunciados | Ingeniería social externa, fuera de control |
| T1 | **T**ampering | Cliente altera `accuracy`, `capturadaEn`, país; replay de un POST viejo | M | Servidor recalcula `precision`; acota el reloj; idempotencia ⇒ replay = misma alerta; `secuencia` en PATCH | Ninguno relevante |
| T2 | T | Quien robe el token de seguimiento cancela o "mejora" la ubicación de otra persona | M | Token 256 bits, solo hash en BD, en `Authorization`; PATCH acepta solo mejoras de precisión y dentro de radio razonable del fix inicial | Token filtrado por la propia víctima (compartió su enlace) |
| R1 | **R**epudiation | Coordinador niega haber visto/revelado una ubicación | A | `AlertaSOSEvento` append-only por trigger de BD, con actor y motivo; revelar es una acción registrada | Cuenta compartida: prohibir por política + MFA |
| R2 | R | "Te mandé el SOS y nadie respondió" | M | Recibo con `alertaId`/`creadaEn`; estado visible; nunca "enviado" sin 201 | Disputa de buena fe: es el riesgo de producto, no técnico |
| I1 | **I**nfo disclosure | Fuga de coordenadas por logs, errores, Sentry/analytics, push o export | A | Logger ya scrubea (`log.ts`: reduce error a `{name,code}`); **test que busca lat/lng/teléfono en todos los `log.*` de SOS**; push sin PII; SOS excluido de `/api/mapa`, CSV y HXL | Volcado completo de BD + clave de Vercel (el cifrado no lo cubre; ya documentado en `cifrado.ts`) |
| I2 | I | Coordenadas exactas a terceros: teselas, geocoder, CDN | A | La pantalla de la **persona** no carga mapa con su posición; el panel usa teselas con viewport del coordinador, no de la víctima salvo `revelar`; CSP `connect-src` cerrada; sin geocodificación externa | Teselas con viewport al revelar: mostrar mapa **sin proveedor** (círculo sobre fondo vectorial local) si se exige |
| I3 | I | **Rastreo de una persona por un tercero (stalking)** a) oráculo de duplicados ("¿esta persona tiene SOS?"); b) estado público por id adivinable; c) pareja con acceso al teléfono ve el historial/PWA; d) org/coordinador abusivo | A | a) respuesta idéntica exista o no duplicado + dedupe por HMAC; b) ids UUID + token 256 bits, `GET estado` no devuelve coordenadas ni teléfono; c) "salir rápido", borrar outbox tras 201, sin historial de posiciones (`watchPosition` solo guarda el mejor fix); d) orgs no ven SOS, reveal con motivo, `detectarCosecha` por coordinador, alerta ante N reveals/hora | Quien tiene el dispositivo desbloqueado y la sesión abierta |
| I4 | I | Un coordinador interno busca a una conocida | M | Revelar exige motivo y queda en evento; revisión semanal de reveals; 2 revelaciones de la misma persona sin SOS asociado = alarma | Insider determinado: es el riesgo humano ineliminable |
| I5 | I | Backups/PITR de Neon conservan datos ya purgados | M | Política pública de retención lo declara; ventana PITR ≤ plazo prometido o documentada | Hasta que expire el backup |
| D1 | **D**oS | Inundación de falsas alarmas **para enterrar las reales** durante una catástrofe | A | Aceptar-y-ordenar; PoW como señal; dedupe; cuota global con alarma humana; prioridad por `situacion` | Es el riesgo menos resoluble: un atacante con miles de dispositivos limpios. Mitigación = capacidad humana + métricas, no código |
| D2 | D | Agotar presupuesto de invocaciones/BD (costo) | M | Pro con *Spend Management*; límites por IP en lecturas públicas (mapa, geo estático en CDN) | Facturación sorpresa |
| D3 | D | Fatiga del coordinador por ruido | M | Cola ordenada; un solo timbre por alerta de alta prioridad; resumen de baja prioridad | Humano |
| E1 | **E**oP | JWT robado ve la cola | A | `usuarioVigente` + login reciente + MFA en rutas SOS (§6.5) | Hasta resolver `tokenVersion` |
| E2 | E | Org o voluntario no vetado accede a SOS vía rutas de panel | A | `requerirCoordinacion()` + allowlist de rol (no denylist, lección F2 de DEUDA.md); test exhaustivo sobre el enum `Rol` | — |
| E3 | E | `CRON_SECRET` filtrado ejecuta mantenimiento | B | Comparación en tiempo constante (ya existe); la purga solo borra lo vencido | — |
| X1 | (producto) | **Falsa sensación de seguridad**: la persona espera rescate | A | Nivel 0 siempre; "no reemplaza al 123"; `SOS_ATENCION`; prohibición de lenguaje; invariantes como tests | Percepción pública fuera de control |

OWASP: A01 (S1/E1/E2/I3), A04 (cifrado y AAD), A06 (aceptar-y-ordenar es *diseño*, no parche), A09 (eventos append-only,
sin PII en logs), A10 (política fail-open **explícita** y acotada: la única, documentada; el resto sigue fail-closed).

**Invariantes que deben ser build roja** (añaden a los 7 de 02-sos): (8) `POST /v1/sos` nunca responde 429 ni 5xx por abuso;
(9) cifrado: ninguna columna de PII de `alerta_sos` sale en claro de un `SELECT` (test de integración como `cifrado.integration`);
(10) `alerta_sos_evento` rechaza UPDATE/DELETE; (11) `log.*` de SOS no contiene coordenadas; (12) `/api/mapa` y exports no
incluyen SOS; (13) marca de despliegue incoherente ⇒ sin escrituras; (14) respuesta idéntica con/sin duplicado.

---

## 8. Vercel: límites y plan recomendado (consultado 2026-12-15)

Fuentes primarias leídas hoy:
- Cron: https://vercel.com/docs/cron-jobs/usage-and-pricing (actualizado 2026-07-15): **Hobby: mínimo una vez al día, precisión
  "per-hour (±59 min)"; Pro: una vez por minuto**. Las expresiones más frecuentes en Hobby **fallan el despliegue**. Nota de la
  propia página: Cron Jobs es una función "legacy" que migrará a *Schedules*.
- Límites generales: https://vercel.com/docs/limits (act. 2026-09-16) y comparación https://vercel.com/docs/plans/hobby (act.
  2026-11-12): duración máxima de función **Hobby 300 s**; Pro 300 s por defecto, configurable hasta 800 s (1800 s en beta);
  Hobby incluye 1 M invocaciones, 4 h Active CPU, 100 GB de transferencia rápida, **100 despliegues/día**, **logs de runtime 1
  hora (Pro: 1 día)**, 3 reglas WAF personalizadas (Pro: 40), asiento de desarrollador Pro **$20/usuario/mes**.
- Exceder en Hobby: el equipo puede **pausarse** ~30 días (https://vercel.com/docs/limits/fair-use-guidelines, act. 2026-11-12).

**NO VERIFICADO en esta pasada:** (a) la prohibición de uso comercial de Hobby: la página de *fair use* devolvió vacías las
secciones "Examples of fair use / Never fair use"; el informe 06 la afirma, pero la fuente a leer es
https://vercel.com/legal/terms#fair-use; (b) si **recibir donaciones de GitHub Sponsors** o ofrecer pruebas a empresas cuenta
como uso comercial; (c) la tarifa base mensual de Pro; (d) el DPA de Vercel (informe 06 dice que está en Pro/Enterprise); (e) los
límites del plan gratuito de Neon y la latencia de arranque en frío tras *scale-to-zero* (si el primer SOS tras una hora de
inactividad espera segundos, es un riesgo directo: **medirlo** antes de piloto y desactivar scale-to-zero o mantener caliente).

Diferencias que importan al diseño:

| Necesidad | Hobby | Pro | Consecuencia |
|---|---|---|---|
| Cron de mantenimiento (retención) | diario, ±59 min | por minuto | Diario basta para purga; **no** para escalar SOS |
| Escalamiento de guardia / reintento de push | no (solo oportunista) | cron por minuto | Pro para piloto |
| Polling del panel | 1 M invocaciones/mes | usage-based ($0,60/M según fair-use) | Cuenta en §3.3 |
| Duración de función | 300 s | 300 s+ | El "10 s" del encargo está obsoleto; no condiciona el diseño |
| Forense de un incidente | logs 1 h | 1 día | Para datos reales, 1 h es insuficiente: exportar logs a un sumidero propio o Pro |
| WAF/Firewall | 3 reglas | 40 | Anti-DoS del SOS mejor con Pro |
| DPA / uso comercial | **NO VERIFICADO** / limitado | sí (según informe 06) | Decisión de plan |

**Recomendación por fases (es mi lectura, no un hecho):**
1. **Vitrina (hoy → patrocinio):** `puente-demo` en Hobby *solo si* los Términos de Vercel lo permiten con donaciones y pruebas de
   empresas (verificar §(a)-(b)); si hay duda, Pro para el demo también: ~$20/mes frente a un riesgo de pausa justo cuando
   llegue un pico de difusión. Un demo pausado el día del lanzamiento destruye la vitrina.
2. **Piloto con datos reales:** `puente-app` en **Pro** (cron/min, logs 1 día, DPA, WAF, spend management) + Neon de pago sin
   scale-to-zero (tras medirlo) + sumidero de logs. Hobby queda **descartado** para datos de terceros.
3. **Salida/alternativa:** auto-alojamiento con `docker-compose` y VPS para organizaciones que lo exijan (también ayuda al
   indicador de "independencia de plataforma" de DPG, informe 07). No migrar cron/colas a otra nube sin disparador medible.

---

## 9. Plan de entrega (T2 vía `/sdd`) y orden

| Paso | Contenido | Gate |
|---|---|---|
| 0 | Decisiones de §12 (abogado, plan Vercel, §1.4) | Cristian |
| 1 | `docs/api/openapi.yaml` + `/api/v1` alias + `Idempotency-Key` + problem+json | tests de contrato |
| 2 | Migración aditiva `geo_*` (merge 1) → ETL `scripts/geo` + matriz de cobertura (merge 2) | invariante `Municipio↔GeoUnidad` |
| 3 | Migración aditiva `alerta_sos*`, `config_operativa`, `despliegue_marca`, `notificacion_guardia` (merge 1) | trigger append-only probado |
| 4 | Servicio SOS (`core/sos`), rutas v1, política fail-open, dedupe, PoW-señal | invariantes 8-14 |
| 5 | Panel `/panel/sos` + polling + `NotificadorGuardia` | MFA + login reciente |
| 6 | Marca de despliegue + dos proyectos + `SOS_MODO` | E2E demo/real |
| 7 | Review paralelo: `tech-lead-senior` + `senior-security-auditor` + `senior-qa-engineer` → `llm-judge` | obligatorio (T2) |

---

## 10. ADR propuestos (texto)

### ADR-0003 — El SOS es una puerta de entrada separada (`AlertaSOS`), sin IA, con atención humana explícita
**Estado:** Propuesto · **Fecha:** 2026-12-15
**Contexto.** Se pide un botón de pánico con ubicación. Hoy no existe equipo que atienda alertas (OPERACION.md §5, DEUDA.md),
la ubicación precisa es dato sensible (Ley 1581) y el riesgo mayor es la falsa sensación de rescate.
**Opciones.** (A) `Caso` con urgencia crítica; (B) entidad `AlertaSOS` + promoción humana a `Caso`; (C) servicio externo.
**Decisión.** B. `AlertaSOS` tiene su ciclo de estados (solo un humano mueve de `RECIBIDA`), retención de ≤7 días con PII cifrada
(AES-GCM, `PII_ENC_KEYS`) y auditoría append-only sin PII. Triage **sin IA**. Nunca se rechaza por abuso (se ordena); sin captcha;
una única excepción fail-open acotada y testeada. Un interruptor `SOS_ATENCION` y un Nivel 0 (123 + compartir + Plus Code)
hacen visible cuándo nadie atiende. Las organizaciones no ven SOS: ven el `Caso` promovido por el relay/reveal existentes.
**Consecuencias.** (+) mínima superficie nueva de PII, reutiliza matching y auditoría, sin dependencia del DPA de Anthropic.
(−) dos tablas nuevas y una transición explícita; el SOS fuera de Colombia no se promueve mientras `Caso.codMpio` sea NOT NULL.
**Disparador de revisión.** Volumen > capacidad de un panel con polling; >1 equipo operando; o un convenio que exija otro flujo.

### ADR-0004 — Geografía mundial aditiva (`geo_unidad`) conviviendo con DANE
**Estado:** Propuesto · **Fecha:** 2026-12-15
**Contexto.** El modelo está soldado a DIVIPOLA (`Municipio`, `Caso.codMpio Char(5)`). Se necesitan selects país→ADM1→ADM2 mundiales.
**Opciones.** (A) tablas nuevas + `Caso.geoUnidadId` nullable; (B) sustituir `Municipio`; (C) servicio externo de geocodificación.
**Decisión.** A. `geo_unidad` jerárquica con id estable, procedencia/licencia por release, `legacyCodDane` 1:1 para Colombia (DANE
manda; GeoNames solo aporta países), nombres por idioma, `validoHasta` en vez de borrar. `Municipio`, `ZonaBase`, `/api/municipios` y
los `Float lat/lng` se conservan. Fuentes ODbL/GPL/no comerciales fuera del artefacto servido. Roll-up al padre para el K=5 de ADR-0002.
**Pendiente (3 confirmaciones):** relajar `Caso.codMpio`.
**Consecuencias.** (+) cero ruptura; (+) licencias trazables. (−) cobertura real desconocida hasta correr el ETL; GeoNames es
colaborativo y sin SLA; K=5 no comparable entre unidades. **Disparador:** matriz de cobertura < umbral en un país objetivo.

### ADR-0005 — Despliegues demo y real separados, con marca de despliegue y API v1 aditiva
**Estado:** Propuesto · **Fecha:** 2026-12-15
**Contexto.** `PUENTE_MODO` es solo una variable; una `DATABASE_URL` equivocada no se detecta. La demo es la vitrina para patrocinadores y
empresas; el modo real maneja datos de terceros.
**Decisión.** Dos proyectos Vercel y dos proyectos Neon, secretos distintos, tabla `despliegue_marca` verificada al arrancar (sin
escrituras si no coincide con `PUENTE_MODO`), `db:reset:demo` condicionado a la marca. Contrato público `/api/v1` en OpenAPI 3.1 como alias
de las rutas actuales (que no se tocan), cambios aditivos dentro de `v1`, problem+json, `Idempotency-Key` obligatoria en escrituras.
Plan de Vercel: Pro para el despliegue real (y probablemente para el demo tras verificar los Términos).
**Consecuencias.** (+) imposibilita el cruce demo/real por error de configuración; (+) la demo se puede romper y reiniciar sin riesgo.
(−) doble costo y doble configuración. **Disparador:** si el plan de Vercel cambia límites o términos, o si aparece un tercer entorno (sandbox).

---

## 11. Lo que NO existe todavía (dicho sin maquillar)

Coordinadores humanos con turno; convenios con organizaciones por zona; MFA para coordinadores; Política de Privacidad y Términos;
consentimiento versionado; número SMS/WhatsApp de Puente; DPA de Vercel/Neon/Anthropic confirmados; entidad legal (SAS/ESAL; hoy
persona natural con responsabilidad patrimonial ilimitada, informe 06); pruebas de campo en iOS/Android reales; medición del tiempo de
PoW y del arranque en frío de Neon; el ETL geográfico; el OpenAPI. Todo lo anterior bloquea `SOS_MODO=real`, no la demo.

## 12. Preguntas para abogado (no es asesoría jurídica) — lo que este diseño asume

1. ¿La autorización expresa en el acto de enviar cubre ubicación y teléfono de quien está en riesgo, y qué prueba debe guardarse?
2. ¿Qué base cubre al coordinador que llama al 123 *en nombre* de una persona incapacitada (art. 6 b, Ley 1581)?
3. ¿Es razonable el tope de 7 días + 24 h para ubicación y qué se dice de los backups de Neon?
4. ¿Hace falta registro RNBD o aviso a la SIC por manejar datos sensibles (Decreto 090/2018, informe 06)?
5. ¿Los Términos de Hobby permiten recibir donaciones y demos para empresas? ¿Y la responsabilidad civil si un SOS no se atiende?
6. ¿Cuándo hay que constituir SAS/ESAL antes de abrir el SOS real?

## 13. Oportunidades de mejora / honestidad sobre este informe

1. **Nada aquí está construido ni medido.** Los umbrales (PoW 16-18 bits, 7 días, 4 h de login reciente, 5-10 s de polling) son
   propuestas razonadas, no mediciones; el cálculo de invocaciones usa los límites publicados, no tráfico real.
2. **Lo más débil del diseño es D1** (inundación para enterrar alertas reales): no tiene solución solo-código. Conviene definir con un
   operador real (123/Defensa Civil/Cruz Roja local) cómo lo manejan hoy antes de construir la cola.
3. **No leí a fondo** `docs/DEPLOY.md`, `docs/PLAN.md` ni el contenido de `intake/servicio.ts` más allá de su cabecera, ni la config de
   `auth.config.ts`; la ausencia de MFA es una búsqueda de texto, no una auditoría. Verificar antes de `/sdd`.
4. Siguiente paso de mayor palanca y menor costo: **spike de 1 día** para (a) medir arranque en frío de Neon y PoW en un móvil de gama
   baja, (b) leer los Términos de Vercel (§8 a-b), (c) decidir la opción de `Caso.codMpio` (§1.4).

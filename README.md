# Puente

**Coordinación de ayuda ante desastres para Colombia, abierta y hecha para el celular.**
Conecta las solicitudes de ayuda con las organizaciones y personas que pueden atenderlas, cuidando
los datos de quien pide.

[English](README.en.md) · [Estado real del piloto](docs/DEUDA.md) · [Cómo contribuir](CONTRIBUTING.md) · [Licencia AGPL-3.0](LICENSE)

> **Si usted o alguien cerca está en peligro, llame al 123.** Puente no es una línea de emergencias.
> Hoy **nadie atiende alertas SOS a través de Puente**: la pantalla `/sos` solo te manda primero a
> llamar al número local de emergencias, el aviso a Puente no se envía, y no hay
> coordinadores de turno ni garantía de respuesta. Es un **proyecto completo, sin datos reales**:
> todavía no atiende emergencias y no recibe casos de personas reales.

---

## Qué es

Cuando ocurre un desastre, la ayuda existe pero llega mal: se duplica, se desvía o no encuentra a
quien la necesita. Puente es la capa de coordinación que se pone en medio:

1. Una persona afectada pide ayuda desde el celular, con pocos datos y aun con mala conexión.
2. El sistema clasifica la solicitud por reglas (la IA es opcional y viene apagada).
3. Una organización de la zona ve el caso, lo toma y es la única que accede al contacto, con
   registro de quién, cuándo y por qué.
4. Un humano decide a quién se le asigna. El sistema **sugiere**, no despacha.
5. El mapa público muestra necesidad por **zona**, nunca por persona.

## Qué NO es

- **No es un servicio de emergencias** ni sustituye al 123.
- **No promete rescate, tiempos de llegada ni "ayuda en camino".**
- **No atiende alertas SOS hoy.** Existe el nivel 0 (la pantalla `/sos`, que manda primero a llamar
  al número local); los niveles que avisan a una persona real solo se abrirán cuando haya
  personas de turno (ver [ADR-0003](docs/adr/0003-sos-puerta-de-entrada.md), estado *Propuesto*).
- **No es un buscador de personas desaparecidas** ni perfila personas: el análisis es por zona y
  usa fuentes públicas oficiales.
- **No tiene casos reales, usuarios ni cifras de impacto.** No publicamos números que no podamos
  comprobar.

## Qué funciona hoy y qué no existe todavía

"Funciona hoy" significa: está en el código y tiene pruebas, en modo demo. Hay una **demo pública**
con datos de ejemplo (<https://puente-ayuda.vercel.app>), pero nada de esto se ha probado con
tráfico ni con personas reales. La columna de evidencia dice dónde comprobarlo.

### Funciona hoy (en modo demo)

| Capacidad | Evidencia |
|---|---|
| Solicitud de ayuda desde el celular, con clasificación por reglas (IA opcional, apagada por defecto). En modo demo son solicitudes ficticias y solo se guardan si el reinicio diario está configurado ([ADR-0010](docs/adr/0010-solicitudes-ficticias-sin-datos-reales.md)) | `src/app/(public)/solicitar`, `src/core/intake` |
| Seguimiento del caso con un enlace personal (token), sin crear cuenta | `src/app/seguimiento/[token]` |
| Mapa público por zona que solo muestra zonas con al menos 5 solicitudes (k-anonimato) | `UMBRAL_K_ANONIMATO` en `src/core/zones/contract.ts`; [ADR-0002](docs/adr/0002-mapa-k-anonimato.md) |
| Registro de organizaciones y de ofertas de ayuda | `src/app/(public)/ayudar` |
| Panel de coordinación: tablero, sugerencias de emparejamiento (un humano asigna), zonas y organizaciones | `src/app/panel` |
| Contacto de la persona revelado solo desde el servidor, con auditoría | `src/core/privacy/reveal.ts` |
| Mensajería mediada por la web entre organización y persona (canal web) | `src/core/relay`, `src/app/panel/relay` |
| Cifrado de datos personales al guardar (AES-256-GCM) para escrituras nuevas, con límites declarados | `src/core/privacy/cifrado.ts`; sección "Reconciliación T0.4" de [`docs/DEUDA.md`](docs/DEUDA.md) |
| Borrado automático de datos vencidos (tarea programada) | `src/app/api/cron/purga`, `vercel.json`; nunca ejecutada en un despliegue real |
| Aviso "Llama al 123" visible en las pantallas públicas | `src/components/SafetyBanner.tsx` |
| Modo demo con aviso visible arriba de cada página (en celular se pliega a una fila), sin datos reales y sin IA | `PUENTE_MODO=demo`; `src/lib/modo.ts`; `src/components/DemoBanner.tsx` |
| Pantalla SOS de nivel 0: el número local de emergencias va primero, sin promesas de rescate; incluye la guía "estoy atrapado/a" con texto **provisional, sin firma de un experto** | `src/app/(public)/sos`, `src/components/sos-atrapado` |
| Asistente "Pedir ayuda" con listas en vez de texto libre (país, y para Colombia región y municipio) | `src/components/solicitar-v2` |
| Páginas de apoyo y transparencia: `/apoyar`, `/para-empresas`, `/transparencia`, `/hoja-de-ruta` | `src/app/(public)` |
| Páginas de recursos, preguntas frecuentes y estado de confianza | `/recursos`, `/preguntas-frecuentes`, `/confianza` |

### No existe todavía

| Falta | Estado |
|---|---|
| **Atención de alertas SOS** | **Nadie las atiende. Hay pantalla `/sos` de nivel 0, pero el aviso a Puente no se envía en la demo y no hay coordinadores de turno.** Diseño en [ADR-0003](docs/adr/0003-sos-puerta-de-entrada.md) |
| Geografía fuera de Colombia | Los listados de región y municipio solo están publicados para Colombia. Ver [`docs/geografia-carga.md`](docs/geografia-carga.md) |
| Revisión experta de los textos de seguridad de vida | Ningún médico, rescatista ni abogado los ha revisado todavía |
| Recibir casos de personas reales | Bloqueado hasta cerrar [`docs/DEUDA.md`](docs/DEUDA.md) y la lista de [`/confianza`](src/content/estado-piloto.ts) |
| Coordinadores y organizaciones aliadas | No hay convenios. Es trabajo humano, no código |
| Mensajes por WhatsApp | Sin número ni cuenta; `RELAY_WHATSAPP_ENABLED` está en `false` |
| IA de clasificación en uso real | Exige acuerdo de tratamiento de datos con el proveedor, aún no firmado |
| Cobertura fuera de Colombia | Solo geografía DANE; el diseño está en [ADR-0004](docs/adr/0004-geografia-mundial-aditiva.md) (*Propuesto*) |
| Retirar las coordenadas exactas guardadas en claro | Decisión del mantenedor pendiente (ver `docs/DEUDA.md`) |
| Insignias de CI, cobertura y seguridad verificadas | El CI aún no se ha ejecutado en GitHub Actions |
| Capturas y GIF del producto | Pendientes |

## Arquitectura en un diagrama

```mermaid
flowchart LR
  P["Persona afectada<br/>(celular)"] -->|"/solicitar"| I["Intake<br/>reglas (IA opcional)"]
  I --> DB[("PostgreSQL<br/>PII cifrada y separada")]
  P -->|"enlace personal"| S["/seguimiento"]
  S --> DB
  DB --> M["Mapa público<br/>solo zonas con k ≥ 5"]
  DB --> C["Panel de coordinación<br/>(con sesión)"]
  C -->|"sugerencias"| H["Un humano asigna"]
  H --> O["Organización reclama el caso"]
  O -->|"revelar contacto<br/>(auditado)"| DB
```

Capas: `src/app` (rutas) → `src/core` (reglas de negocio: intake, privacy, zones, relay) →
`prisma` (esquema y migraciones). Decisiones de fondo en [`docs/adr/`](docs/adr/) y plan completo en
[`docs/PLAN.md`](docs/PLAN.md).

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind 4 · Prisma 6 · PostgreSQL (PostGIS) ·
Auth.js v5 · MapLibre. Clasificación opcional con Claude Haiku.

## Principios

No hacer daño · datos personales segregados y cifrados · funciona con mala conexión · un humano
decide, la máquina sugiere · la frescura del dato importa · cumplimiento de la Ley 1581 de 2012
(habeas data). Cada dato que mostramos se puede comprobar o dice que es un ejemplo.

## Inicio rápido (desarrollo local)

Requisitos: Node 24, Docker.

```bash
cp .env.example .env.local   # ajuste DATABASE_URL y AUTH_SECRET; la plantilla documenta cada variable
docker compose up -d         # Postgres local (PostGIS) en :5436 y BD de tests en :5440
npm install
npm run db:migrate           # crea el esquema
npm run seed:geo             # siembra departamentos y municipios (DANE)
npm run dev                  # http://localhost:3000
```

Para ver el demo con datos de ejemplo (usted elige la contraseña del coordinador; no hay ninguna en
el repo):

```bash
DEMO_COORD_PASSWORD=<12+ caracteres> npx tsx prisma/seed-demo.ts   # idempotente; --reset limpia lo de los visitantes
```

### Modos de operación

`PUENTE_MODO` (en `.env.example`) decide qué puede hacer el despliegue:

| Modo | Para qué | Exige |
|---|---|---|
| `demo` (por defecto) | Mostrar el producto con datos de ejemplo. Sin datos personales reales, sin IA, banner persistente | Nada extra |
| `piloto` / `produccion` | Recibir casos reales | `PII_ENC_KEYS`, `CRON_SECRET`, `DIRECT_URL`, `TRIAGE_IA_AUTORIZADA` (si falta una, el proceso no arranca) |

### Pruebas

Dos proyectos de Vitest: **unit** (sin base de datos) e **integración** (contra Postgres, en
serie). La integración usa una BD exclusiva cuyo nombre debe contener `test`; la guarda aborta si
no.

```bash
# BD de tests: aplicar migraciones una vez (la URL de `postgres-test` está en docker-compose.yml)
DATABASE_URL=<url-test> DIRECT_URL=<url-test> npx prisma migrate deploy
export DATABASE_URL_TEST=<url-test>

npm run test:unit          # rápido, sin BD
npm run test:integration   # contra la BD de tests, un archivo tras otro
npm run test:run           # ambos proyectos, una sola pasada
npm run test:coverage      # con umbrales de cobertura (los aplica CI)
npm run e2e                # Playwright contra un build real (ver .github/workflows/ci.yml)
npm run lint && npx tsc --noEmit
```

`npm test` abre el modo *watch*; en scripts y CI use `test:run`.

## Despliegue y autoalojamiento

- [`docs/DEPLOY-EN-UN-CLIC.md`](docs/DEPLOY-EN-UN-CLIC.md): su propia demo en Vercel + Neon.
- [`docs/AUTOALOJAMIENTO.md`](docs/AUTOALOJAMIENTO.md): Docker Compose en un servidor propio.
- [`docs/DEPLOY.md`](docs/DEPLOY.md) y [`docs/OPERACION.md`](docs/OPERACION.md): variables por
  entorno, migraciones, rotación de secretos y checklist de demo a piloto.

Ninguna de estas guías se ha ejecutado todavía de punta a punta, y lo dicen en su encabezado.
Un despliegue en modo demo **no debe recibir datos de personas reales**.

## Seguridad

- Para reportar una vulnerabilidad **no abra un issue público**: siga [`SECURITY.md`](SECURITY.md).
- Los datos personales se cifran al guardar, el contacto solo se revela desde el servidor con
  auditoría, y los registros no incluyen teléfonos ni coordenadas.
- Límites conocidos, sin adornos, en [`docs/DEUDA.md`](docs/DEUDA.md) y en
  [`/confianza`](src/content/estado-piloto.ts) (fuente única del estado del piloto).

## Cómo apoyar

Puente es software abierto mantenido por una sola persona ([`GOVERNANCE.md`](GOVERNANCE.md)). Apoyar
financia tiempo de desarrollo, auditoría de seguridad e infraestructura. **Es apoyo al software, no
una donación a personas damnificadas.**

**Sin dinero, de menos a más esfuerzo:**

- **10 segundos:** dar una estrella al repositorio y compartirlo con quien coordine ayuda en su comunidad.
- **10 minutos:** probar la [demostración](https://puente-ayuda.vercel.app) y contar qué no se entiende, con
  las [plantillas de issue](https://github.com/cdgutierrez6/puente/issues/new/choose) (error o propuesta).
- **Con su oficio:** si es médico, paramédico o rescatista, los textos de orientación para una persona atrapada
  son provisionales y ninguno ha sido revisado; si es abogado, falta la revisión de privacidad y de habeas
  data (Ley 1581); también se necesita revisión de accesibilidad. Cuéntenos qué puede revisar en un issue.
- **Código:** empiece por [`CONTRIBUTING.md`](CONTRIBUTING.md). Las tareas aptas para empezar se etiquetan
  `good first issue` y `help wanted`; hay [tareas abiertas para empezar](https://github.com/cdgutierrez6/puente/issues?q=is%3Aopen+label%3A%22good+first+issue%22+OR+label%3A%22help+wanted%22). Si ninguna le sirve, abra un issue contando qué le gustaría hacer.
- **Organizaciones:** si la suya quiere probar Puente o proponer un piloto, abra un issue con la plantilla de
  propuesta, o auto-alójelo con [`docs/AUTOALOJAMIENTO.md`](docs/AUTOALOJAMIENTO.md). Hoy ninguna organización lo usa.
- **Una vulnerabilidad, en privado:** siga [`SECURITY.md`](SECURITY.md); el reporte privado está activado en GitHub.

**Con dinero:**

- [Patrocinar en GitHub Sponsors](https://github.com/sponsors/cdgutierrez6), desde 3 USD al mes. En qué se
  usaría el dinero y cómo se rinde cuentas: [`/apoyar`](https://puente-ayuda.vercel.app/apoyar) y el libro público
  [`data/fondos.csv`](data/fondos.csv).

Ninguna pantalla de solicitud, seguimiento o emergencia lleva enlaces de apoyo, y no los llevará.

## Documentación

- [`docs/PLAN.md`](docs/PLAN.md): plan y arquitectura completos.
- [`docs/DEUDA.md`](docs/DEUDA.md): qué falta antes de operar con personas reales.
- [`docs/adr/`](docs/adr/): decisiones de arquitectura (ADR).
- [`CHANGELOG.md`](CHANGELOG.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), [`GOVERNANCE.md`](GOVERNANCE.md).

## Atribución de datos

Geografía: **DANE, DIVIPOLA**, vía Datos Abiertos Colombia (CC BY-SA 4.0). Sismicidad: **SGC**.
Emergencias y riesgo: **UNGRD**. Fronteras (en preparación): **geoBoundaries** (CC BY 4.0).

## Licencia

AGPL-3.0-only. Ver [LICENSE](LICENSE). Copyright © 2026 Cristian Daniel Gutiérrez S.

Puedes usar Puente en tu organización sin costo. Si lo modificas y lo ofreces como servicio a
otras personas por red, la AGPL te obliga a ofrecerles el código fuente de tus cambios.

Las versiones publicadas hasta el 17 de diciembre de 2026 (commit `bee5c34` y anteriores) se
distribuyeron bajo MIT; esa licencia sigue valiendo para quien las obtuvo así. Esto no es
asesoría legal: si tu caso es dudoso, consúltalo con un abogado.

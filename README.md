# 🌉 Puente

**Plataforma de coordinación de ayuda ante desastres para Colombia.**
Conecta solicitudes de auxilio con las personas y colectivos que pueden resolverlas —
mobile-first, tolerante a baja conectividad, y con la privacidad de las víctimas como prioridad.

> 🇨🇴 Español abajo · 🇺🇸 English below

---

## 🇪🇸 Español

### Qué es
Cuando ocurre un desastre (sismo, inundación…), la ayuda existe pero llega mal: se duplica,
se desvía, o no encuentra a quien la necesita. **Puente** es la capa de coordinación:

- **Solicitudes de ayuda** — formulario mobile-first; Claude clasifica y prioriza (rescate > médico > agua…), con **fallback por reglas** si la IA no está disponible (nunca se cae el intake).
- **Registro de ayuda / voluntarios / colectivos** — quién aporta qué y en qué zona.
- **Matching** solicitud ↔ ayuda por necesidad + zona + urgencia (sugiere; un humano asigna).
- **Mapa / tablero público** por zona + **panel de coordinación** con boards.
- **Análisis por zona** de fuentes públicas oficiales (DANE/SGC/UNGRD) — detecta **zonas** vulnerables, nunca perfila personas.

### Principios (no negociables)
- **Do No Harm** · **PII segregada** (contacto revelado solo server-side vía reclamo, auditado) ·
  **offline-first** en el intake · **deconflicción > automatización** · **frescura del dato** ·
  cumplimiento **Ley 1581/2012** (habeas data).

### Stack
Next.js 16 · React 19 · TypeScript · Tailwind 4 · Prisma 6 · PostgreSQL (+PostGIS en F3) ·
Auth.js v5 · Claude Haiku (tool use) · MapLibre.

### Desarrollo local
```bash
cp .env.example .env.local   # ajusta DATABASE_URL / AUTH_SECRET (la plantilla documenta cada variable)
docker compose up -d         # Postgres local (PostGIS) en :5436 y BD de tests en :5440
npm install
npm run db:migrate           # crea el esquema
npm run seed:geo             # siembra departamentos + municipios (DANE)
npm run dev                  # http://localhost:3000
```

### Modo demo y modos de operación
`PUENTE_MODO` (en `.env.example`) decide qué puede hacer el despliegue:

| Modo | Para qué | Exige |
|---|---|---|
| `demo` (por defecto) | Mostrar el producto con datos de ejemplo. Sin PII real, sin IA, banner persistente. | Nada extra |
| `piloto` / `produccion` | Recibir casos reales | `PII_ENC_KEYS`, `CRON_SECRET`, `DIRECT_URL`, `TRIAGE_IA_AUTORIZADA` (si falta una, el proceso no arranca) |

Para ver el demo con datos en local (la contraseña del coordinador de ejemplo la eliges tú; no hay
ninguna en el repo):
```bash
DEMO_COORD_PASSWORD=<12+ caracteres> npx tsx prisma/seed-demo.ts   # idempotente; --reset limpia lo de los visitantes
```

### Pruebas
Dos proyectos de Vitest: **unit** (sin base de datos) e **integración** (contra Postgres, en serie).
La integración usa una BD exclusiva cuyo nombre debe contener `test`; la guarda aborta si no.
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

### Despliegue
Vercel + Neon, con migraciones y CI en GitHub Actions: ver [`docs/DEPLOY.md`](docs/DEPLOY.md)
(variables por entorno, pooling, migraciones, rotación de secretos, checklist demo → piloto).

### Documentación
- `docs/PLAN.md` — plan y arquitectura completos.
- `docs/DEPLOY.md` — guía de despliegue y operación.
- `docs/DEUDA.md` — qué falta antes de operar con víctimas reales.
- `docs/adr/` — decisiones de arquitectura (ADR).

---

## 🇺🇸 English

**Disaster-response coordination platform for Colombia.** Connects aid requests with the people
and collectives who can fulfill them — mobile-first, low-connectivity tolerant, victim-privacy first.

Claude triages and prioritizes incoming requests (with a deterministic rule-based fallback so
intake never fails); organizations claim work items (online-only, one active claim each, no double
dispatch); contact PII is segregated and revealed only server-side through an audited claim.
Zone-level vulnerability analysis uses **only public official aggregate sources** (DANE/SGC/UNGRD)
— it never profiles individuals. Built under Colombia's Ley 1581 (data-protection) and humanitarian
Do-No-Harm principles.

See `docs/PLAN.md` for the full architecture. Setup, test and deployment instructions mirror the Spanish section above (`docs/DEPLOY.md`).

---

### Atribución de datos
Geografía: **DANE — DIVIPOLA** vía Datos Abiertos Colombia (CC BY-SA 4.0). Sismicidad: **SGC**.
Emergencias / riesgo: **UNGRD**. Fronteras (F3): **geoBoundaries** (CC BY 4.0).

---

### Apoya este proyecto / Support

**Puente** es software abierto en fase piloto (ver `docs/DEUDA.md` para los requisitos pendientes antes de operar con víctimas en producción real). Si quieres apoyar el desarrollo, la auditoría de seguridad o los costos de infraestructura (PostgreSQL/PostGIS, WhatsApp Cloud API y hosting):

- **GitHub Sponsors:** [Sponsor `@cdgutierrez6`](https://github.com/sponsors/cdgutierrez6)
- **Colaboración técnica:** abre un issue o PR revisando `docs/PLAN.md` y `docs/DEUDA.md`.

### Licencia / License

MIT — ver [LICENSE](LICENSE).

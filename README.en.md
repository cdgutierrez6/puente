# Puente

**Open, mobile-first disaster-response coordination for Colombia.**
It connects requests for help with the organizations and people who can fulfil them, while
protecting the data of the person asking.

[Español](README.md) · [Real pilot status](docs/DEUDA.md) · [How to contribute](CONTRIBUTING.md) · [AGPL-3.0 license](LICENSE)

> **If you or someone near you is in danger, call 123 (Colombia's emergency number).** Puente is
> not an emergency line. Today **nobody answers SOS alerts through Puente**: the `/sos` page only
> sends you first to call the local emergency number, the alert to Puente is not sent in this demo,
> and there is no coordinator on duty or guarantee of a response. This version is a **demo with
> example data** and does not accept cases from real people.

Most project documents under `docs/` are in Spanish, the language of the people this is for. Code
identifiers and tests are the same in both languages.

---

## What it is

After a disaster, help exists but arrives badly: it is duplicated, diverted, or never finds the
person who needs it. Puente is the coordination layer in the middle:

1. An affected person asks for help from a phone, with few fields and even on a poor connection.
2. The system classifies the request with rules (AI is optional and ships switched off).
3. An organization in the area sees the case, claims it, and is the only party that can see the
   contact details, with a record of who, when and why.
4. A human decides who gets the work. The system **suggests**; it does not dispatch.
5. The public map shows need by **zone**, never by person.

## What it is NOT

- **It is not an emergency service** and does not replace 123.
- **It does not promise rescue, arrival times, or "help is on the way".**
- **It does not answer SOS alerts today.** Level 0 exists (the `/sos` page, which sends you first
  to call the local emergency number); the levels that alert a real person will open only when
  people are on duty (see [ADR-0003](docs/adr/0003-sos-puerta-de-entrada.md), status *Proposed*).
- **It is not a missing-persons finder** and it does not profile people: analysis is per zone and
  uses official public sources.
- **It has no real cases, users or impact figures.** We do not publish numbers we cannot check.

## What works today and what does not exist yet

"Works today" means: it is in the code and has tests, in demo mode. There is a **public demo** with
example data (<https://puente-ayuda.vercel.app>), but none of this has been exercised with traffic
or with real people. The evidence column says where to check it.

### Works today (demo mode)

| Capability | Evidence |
|---|---|
| Help request from a phone, classified by rules (AI optional, off by default) | `src/app/(public)/solicitar`, `src/core/intake` |
| Case tracking through a personal link (token), no account needed | `src/app/seguimiento/[token]` |
| Public zone map that only shows zones with at least 5 requests (k-anonymity) | `UMBRAL_K_ANONIMATO` in `src/core/zones/contract.ts`; [ADR-0002](docs/adr/0002-mapa-k-anonimato.md) |
| Registration of organizations and of offers of help | `src/app/(public)/ayudar` |
| Coordination panel: board, matching suggestions (a human assigns), zones and organizations | `src/app/panel` |
| Contact details revealed only server-side, with an audit trail | `src/core/privacy/reveal.ts` |
| Web-mediated messaging between organization and person (web channel) | `src/core/relay`, `src/app/panel/relay` |
| Personal data encrypted at write time (AES-256-GCM) for new writes, with declared limits | `src/core/privacy/cifrado.ts`; section "Reconciliación T0.4" of [`docs/DEUDA.md`](docs/DEUDA.md) |
| Automatic deletion of expired data (scheduled job) | `src/app/api/cron/purga`, `vercel.json`; never run in a real deployment |
| "Call 123" notice visible on public screens | `src/components/SafetyBanner.tsx` |
| Demo mode with a notice at the top of every page (folded to one row on phones), no real data and no AI | `PUENTE_MODO=demo`; `src/lib/modo.ts`; `src/components/DemoBanner.tsx` |
| Level-0 SOS page: the local emergency number comes first, no promise of rescue; includes the "I am trapped" guide with **provisional text, not signed off by an expert** | `src/app/(public)/sos`, `src/components/sos-atrapado` |
| "Ask for help" assistant with lists instead of free text (country, and for Colombia region and municipality) | `src/components/solicitar-v2` |
| Support and transparency pages: `/apoyar`, `/para-empresas`, `/transparencia`, `/hoja-de-ruta` | `src/app/(public)` |
| Resources, FAQ and trust-status pages | `/recursos`, `/preguntas-frecuentes`, `/confianza` |

### Does not exist yet

| Missing | Status |
|---|---|
| **Handling of SOS alerts** | **Nobody answers them. There is a level-0 `/sos` page, but the alert to Puente is not sent in the demo and there are no coordinators on duty.** Design in [ADR-0003](docs/adr/0003-sos-puerta-de-entrada.md) |
| Geography outside Colombia | Region and municipality lists are only published for Colombia. See [`docs/geografia-carga.md`](docs/geografia-carga.md) |
| Expert review of the life-safety texts | No physician, rescuer or lawyer has reviewed them yet |
| Accepting cases from real people | Blocked until [`docs/DEUDA.md`](docs/DEUDA.md) and the [`/confianza`](src/content/estado-piloto.ts) list are closed |
| Coordinators and partner organizations | No agreements. This is human work, not code |
| WhatsApp messaging | No number or account; `RELAY_WHATSAPP_ENABLED` is `false` |
| AI classification in real use | Requires a data-processing agreement with the provider, not yet signed |
| Coverage outside Colombia | DANE geography only; design in [ADR-0004](docs/adr/0004-geografia-mundial-aditiva.md) (*Proposed*) |
| Removing the exact coordinates stored in the clear | Pending maintainer decision (see `docs/DEUDA.md`) |
| Verified CI, coverage and security badges | CI has not yet run on GitHub Actions |
| Screenshots and GIF of the product | Pending |

## Architecture in one diagram

```mermaid
flowchart LR
  P["Affected person<br/>(phone)"] -->|"/solicitar"| I["Intake<br/>rules (AI optional)"]
  I --> DB[("PostgreSQL<br/>PII encrypted, separated")]
  P -->|"personal link"| S["/seguimiento"]
  S --> DB
  DB --> M["Public map<br/>zones with k ≥ 5 only"]
  DB --> C["Coordination panel<br/>(signed in)"]
  C -->|"suggestions"| H["A human assigns"]
  H --> O["Organization claims the case"]
  O -->|"reveal contact<br/>(audited)"| DB
```

Layers: `src/app` (routes) → `src/core` (business rules: intake, privacy, zones, relay) → `prisma`
(schema and migrations). Deeper decisions are in [`docs/adr/`](docs/adr/) and the full plan in
[`docs/PLAN.md`](docs/PLAN.md) (Spanish).

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind 4 · Prisma 6 · PostgreSQL (PostGIS) ·
Auth.js v5 · MapLibre. Optional classification with Claude Haiku.

## Principles

Do no harm · personal data segregated and encrypted · works on a poor connection · a human
decides, the machine suggests · data freshness matters · compliance with Colombia's Law 1581 of
2012 (data protection, "habeas data"). Every figure we show can be checked, or it says it is an
example.

## Quick start (local development)

Requirements: Node 24, Docker.

```bash
cp .env.example .env.local   # set DATABASE_URL and AUTH_SECRET; the template documents every variable
docker compose up -d         # local Postgres (PostGIS) on :5436 and a test DB on :5440
npm install
npm run db:migrate           # create the schema
npm run seed:geo             # seed departments and municipalities (DANE)
npm run dev                  # http://localhost:3000
```

To see the demo with example data (you choose the coordinator password; the repo contains none):

```bash
DEMO_COORD_PASSWORD=<12+ characters> npx tsx prisma/seed-demo.ts   # idempotent; --reset clears visitor data
```

### Operating modes

`PUENTE_MODO` (in `.env.example`) decides what a deployment may do:

| Mode | Purpose | Requires |
|---|---|---|
| `demo` (default) | Show the product with example data. No real personal data, no AI, persistent banner | Nothing extra |
| `piloto` / `produccion` | Receive real cases | `PII_ENC_KEYS`, `CRON_SECRET`, `DIRECT_URL`, `TRIAGE_IA_AUTORIZADA` (if one is missing, the process refuses to start) |

### Tests

Two Vitest projects: **unit** (no database) and **integration** (against Postgres, run serially).
Integration uses a dedicated database whose name must contain `test`; a guard aborts otherwise.

```bash
# Test DB: apply migrations once (the `postgres-test` URL is in docker-compose.yml)
DATABASE_URL=<test-url> DIRECT_URL=<test-url> npx prisma migrate deploy
export DATABASE_URL_TEST=<test-url>

npm run test:unit          # fast, no DB
npm run test:integration   # against the test DB, one file at a time
npm run test:run           # both projects, single pass
npm run test:coverage      # with coverage thresholds (enforced by CI)
npm run e2e                # Playwright against a real build (see .github/workflows/ci.yml)
npm run lint && npx tsc --noEmit
```

`npm test` starts watch mode; in scripts and CI use `test:run`.

## Deployment and self-hosting

- [`docs/DEPLOY-EN-UN-CLIC.md`](docs/DEPLOY-EN-UN-CLIC.md): your own demo on Vercel + Neon.
- [`docs/AUTOALOJAMIENTO.md`](docs/AUTOALOJAMIENTO.md): Docker Compose on your own server.
- [`docs/DEPLOY.md`](docs/DEPLOY.md) and [`docs/OPERACION.md`](docs/OPERACION.md): variables per
  environment, migrations, secret rotation and the demo-to-pilot checklist.

None of these guides has been run end to end yet, and each says so in its header. A deployment in
demo mode **must not receive data from real people**.

## Security

- To report a vulnerability, **do not open a public issue**: follow [`SECURITY.md`](SECURITY.md).
- Personal data is encrypted at write time, contact details are revealed only server-side with an
  audit trail, and logs carry no phone numbers or coordinates.
- Known limits, stated plainly, are in [`docs/DEUDA.md`](docs/DEUDA.md) and in
  [`/confianza`](src/content/estado-piloto.ts) (the single source for pilot status).

## How to support

Puente is open source maintained by one person ([`GOVERNANCE.md`](GOVERNANCE.md)). Support funds
development time, security review and infrastructure. **It supports the software; it is not a
donation to disaster victims.**

**Without money, from least to most effort:**

- **10 seconds:** star the repository and share it with someone who coordinates aid in your community.
- **10 minutes:** try the [demo](https://puente-ayuda.vercel.app) and tell us what is unclear, using the
  [issue templates](https://github.com/cdgutierrez6/puente/issues/new/choose) (bug or proposal).
- **With your profession:** if you are a physician, paramedic or rescuer, the guidance texts for a trapped
  person are provisional and none has been reviewed; if you are a lawyer, the privacy and data-protection
  review (Colombian Law 1581) is still missing; accessibility review is also needed. Tell us what you can
  review in an issue.
- **Code:** start with [`CONTRIBUTING.md`](CONTRIBUTING.md). Starter tasks are labeled `good first issue` and
  `help wanted`; there are [open starter tasks](https://github.com/cdgutierrez6/puente/issues?q=is%3Aopen+label%3A%22good+first+issue%22+OR+label%3A%22help+wanted%22). If none fits, open an issue saying what you would like to do.
- **Organizations:** if yours wants to try Puente or propose a pilot, open an issue with the proposal
  template, or self-host it with [`docs/AUTOALOJAMIENTO.md`](docs/AUTOALOJAMIENTO.md) (Spanish). No
  organization uses it today.
- **A vulnerability, in private:** follow [`SECURITY.md`](SECURITY.md); private reporting is enabled on GitHub.

**With money:**

- [Sponsor on GitHub Sponsors](https://github.com/sponsors/cdgutierrez6), from 3 USD a month. How the money
  would be used and how accounts are published: [`/apoyar`](https://puente-ayuda.vercel.app/apoyar) and the
  public ledger [`data/fondos.csv`](data/fondos.csv).

No request, tracking or emergency screen carries support links, and none will.

## Documentation

- [`docs/PLAN.md`](docs/PLAN.md): full plan and architecture (Spanish).
- [`docs/DEUDA.md`](docs/DEUDA.md): what is missing before operating with real people (Spanish).
- [`docs/adr/`](docs/adr/): architecture decision records.
- [`CHANGELOG.md`](CHANGELOG.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), [`GOVERNANCE.md`](GOVERNANCE.md).

## Data attribution

Geography: **DANE, DIVIPOLA**, via Datos Abiertos Colombia (CC BY-SA 4.0). Seismicity: **SGC**.
Emergencies and risk: **UNGRD**. Borders (in preparation): **geoBoundaries** (CC BY 4.0).

## License

AGPL-3.0-only. See [LICENSE](LICENSE). Copyright © 2026 Cristian Daniel Gutiérrez S.

You can use Puente inside your organization at no cost. If you modify it and offer it as a
network service to other people, the AGPL requires you to offer them the source code of your
changes.

Versions published up to 17 December 2026 (commit `bee5c34` and earlier) were distributed
under MIT; that license still applies to whoever obtained them that way. This is not legal
advice: if your case is unclear, ask a lawyer.

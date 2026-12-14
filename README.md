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
cp .env.example .env      # ajusta DATABASE_URL / AUTH_SECRET
docker compose up -d      # Postgres local (PostGIS)
npm install
npm run db:migrate        # crea el esquema
npm run seed:geo          # siembra departamentos + municipios (DANE)
npm run dev               # http://localhost:3000
npm run test              # tests (vitest)
```

### Documentación
- `PLAN.md` — plan y arquitectura completos.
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

See `PLAN.md` for the full architecture. Setup mirrors the Spanish section above.

---

### Atribución de datos
Geografía: **DANE — DIVIPOLA** vía Datos Abiertos Colombia (CC BY-SA 4.0). Sismicidad: **SGC**.
Emergencias / riesgo: **UNGRD**. Fronteras (F3): **geoBoundaries** (CC BY 4.0).

---

### Apoya este proyecto / Support

**Puente** es software abierto en fase piloto (ver `docs/DEUDA.md` para los requisitos pendientes antes de operar con víctimas en producción real). Si quieres apoyar el desarrollo, la auditoría de seguridad o los costos de infraestructura (PostgreSQL/PostGIS, WhatsApp Cloud API y hosting):

- **GitHub Sponsors:** [Sponsor `@cdgutierrez6`](https://github.com/sponsors/cdgutierrez6)
- **Colaboración técnica:** abre un issue o PR revisando `PLAN.md` y `docs/DEUDA.md`.

### Licencia / License

MIT — ver [LICENSE](LICENSE).

# 07 — Patrocinio, adopción por empresas y difusión de Puente

Fecha de consulta de TODAS las fuentes: **2026-12-15**. Herramientas: WebSearch/WebFetch. Convención: **VERIFICADO** = leído en la página oficial (WebFetch) o devuelto con URL por la búsqueda; **NO VERIFICADO** = no se pudo confirmar. Fase solo lectura: no se tocó código ni `.env`. Todo lo de este informe es AÑADIR; nada propone borrar ni reducir funcionalidad (REGLA #6.0).

Reencuadre del dueño (prevalece): Puente es herramienta útil **y vitrina** para atraer patrocinio individual, empresas y organizaciones. Operar con víctimas reales NO es el primer paso; la prioridad es una demo pública excelente y segura, un sandbox probable por empresas, y difusión honesta.

---

## 0. Veredicto honesto (leer primero)

1. **Hoy Puente no califica a casi ningún programa de financiación formal.** Estado verificado en el repo: v0.1.0, MIT, rama de PR sin merge, sin SECURITY.md / CONTRIBUTING / CODE_OF_CONDUCT / badges / releases (solo `LICENSE`, `README.md`, `.github/{FUNDING.yml,dependabot.yml,workflows}`), sin gobernanza ni tracción pública medible. Los programas serios piden tracción, gobernanza o rol de organización (ver §3). El orden correcto es: **activos y señales de confianza -> tracción mínima -> programas**, no al revés.
2. **GitHub Sponsors ya existe y es la mejor palanca inmediata** (0 % de comisión en patrocinios de cuentas personales; organizaciones hasta 6 %). Pero un perfil con 3 tiers (3/10/25 USD) y sin objetivo público, sin "para qué se usa", sin tier de empresa, no convierte. Faltan tier de organización y un destino claro de los fondos.
3. **Las empresas no patrocinan por caridad: compran reducción de riesgo y visibilidad.** Para que "lo prueben" hace falta: demo con un clic, sandbox con datos de ejemplo, auto-alojamiento documentado, y un camino de piloto. Lo que hoy existe (modo `demo`, `docker-compose`, Vercel+Neon) es la base; falta empaquetarlo.
4. **Riesgo reputacional central:** una plataforma de desastres con cifras de impacto inventadas, o con botón SOS que sugiere rescate, destruye la confianza (y la elegibilidad DPG, indicador 9 "Do No Harm"). Honestidad como ventaja competitiva.
5. **Contexto de atención (condicional):** el informe 01 de esta misma carpeta reporta un sismo Mw 7,4 en Colombia el 2026-08-10 y herramientas improvisadas. Si eso es correcto, la ventana de atención mediática de ese evento ya se enfrió (4 meses); los lanzamientos deben anclarse a la **utilidad demostrable**, no a la noticia. No lo verifiqué de nuevo aquí.

---

## 1. GitHub Sponsors: qué es VERIFICADO y qué hacer

| Hecho | Fuente |
|---|---|
| Sin comisión en patrocinios de cuentas personales (100 % al patrocinado); cuentas de organización pagan hasta 6 % (3 % tarjeta + 3 % servicio GitHub); facturación por invoice evita el 3 % de tarjeta | [Docs: fees and taxes](https://docs.github.com/en/sponsors/sponsoring-open-source-contributors/about-sponsorships-fees-and-taxes) |
| Invoice para organizaciones: **mínimo 5.000 USD por factura**, 30 días para pagar, acuerdo de 3 años, fee 3 % de GitHub | [Docs: pay by invoice](https://docs.github.com/en/sponsors/sponsoring-open-source-contributors/paying-for-github-sponsors-by-invoice) |
| Hasta 10 tiers únicos + 10 mensuales; recompensas: acceso anticipado, logo/nombre en README, newsletter | [Docs: managing tiers](https://docs.github.com/en/sponsors/receiving-sponsorships-through-github-sponsors/managing-your-sponsorship-tiers) |
| Repos privados adjuntables por tier ("sponsors-only") | [GitHub Blog](https://github.blog/open-source/maintainers/new-sponsors-only-repositories-custom-amounts-and-more) |
| Colombia aparece en la lista de regiones soportadas para recibir fondos (la búsqueda lo indica; detalle de pagos NO VERIFICADO) | [Docs: about Sponsors](https://docs.github.com/en/sponsors/getting-started-with-github-sponsors/about-github-sponsors) |
| Guía de perfil de GitHub: >= 4 tiers incl. monto personalizado, únicos y mensuales; introducción tipo README; repos destacados; **meta pública** (n.º de sponsors o monto) y por qué importa; mostrar sponsors actuales | [DEV/GitHub: perfil perfecto](https://dev.to/github/how-to-create-the-perfect-sponsors-profile-for-your-open-source-project-3747) |
| Botón "Sponsor" por `.github/FUNDING.yml` (ya existe en el repo, con `github: [cdgutierrez6]`) | repo local (`.github/FUNDING.yml`); doc oficial del botón: NO VERIFICADA en esta consulta |

**Implicaciones concretas**
- El invoice de 5.000 USD **no sirve a una PyME** que quiere dar 25 USD/mes; sí a una empresa grande/aseguradora. Hay que ofrecer **dos carriles**: tarjeta (hasta 6 % de fee) para tiers pequeños y un acuerdo directo/invoice para tiers corporativos.
- **Tiers sugeridos (decisión de Cristian):** mantener 3/10/25 (no se tocan) y AÑADIR: monto personalizado, un tier mensual "Organización" (p. ej. 100) y otro "Aliado" (p. ej. 250-500) con recompensas **que no cuestan tiempo infinito**: logo en README y en /apoyar, nombre en notas de versión, informe trimestral de uso de fondos, y canal de contacto con SLA razonable. **No prometer soporte 24/7 ni funcionalidades a cambio de dinero** que comprometan la neutralidad humanitaria.
- **Meta pública con destino:** "cubrir 12 meses de infraestructura (Vercel/Neon) + 1 auditoría externa de seguridad + traducción". Fijar cifras reales de costo (hoy NO conozco el costo mensual real: pedirlo a Cristian).
- **Fiscal:** los patrocinios de GitHub "generalmente no son deducibles"; el patrocinado debe informar si hay entidad exenta ([Docs](https://docs.github.com/en/sponsors/sponsoring-open-source-contributors/about-sponsorships-fees-and-taxes)). Puente hoy es persona natural: empresas que exigen **donación deducible o factura** pueden frenarse. Opciones (a evaluar con contador/abogado; no es asesoría): fiscal host de Open Collective (Open Source Collective es 501(c)(6) en EE. UU.; su comisión actual **NO VERIFICADA**, un proyecto reporta 10 % en una lista de correo de jul-2026: [fuente](https://groups.google.com/g/hledger/c/x-uqWS0nX04), dato de un solo proyecto) o constituir una entidad sin ánimo de lucro colombiana (decisión de producto, no se recomienda aún).

## 2. Open Collective y transparencia de fondos

- Open Source Collective: fiscal host sin ánimo de lucro, >2.500 proyectos; gastos públicos con facturas y pagos visibles ([página](https://www.opencollective.com/opensource)). La plataforma es gobernada por OFiCo desde finales de 2024 ([OFiCo](https://opencollective.com/ofico/updates/updated-pricing-for-organizations-designed-for-long-term-sustainability)). Hosts fijan sus fees (0-10 % típico, según la misma fuente).
- **Valor para Puente:** transparencia auditada por un tercero = señal de confianza frente a empresas. **Costo:** comisión + verificación de identidad en pagos (OSC desde 2025, según la búsqueda).
- **Alternativa sin intermediario (recomendada para empezar):** página `/apoyar` con "Libro de fondos" propio (CSV/JSON público: ingresos por tier agregados, gastos con categoría y comprobante resumido) + informe trimestral. Verificable y barato; migrar a Open Collective si aparece tracción o exigencia de empresas.
- Ejemplo de referencia verificado: Sahana Software Foundation usa Open Collective y campañas de donación separadas por línea (Eden, investigación, operaciones) ([Open Collective Sahana](https://opencollective.com/sahana)).

## 3. Programas de financiación y créditos — tabla honesta

Leyenda de elegibilidad **para Puente hoy**: SÍ / TAL VEZ / NO.

| Programa | Qué da | Requisitos reales (VERIFICADO salvo nota) | Plazo/estado al 2026-12-15 | Elegible hoy | Fuente |
|---|---|---|---|---|---|
| **GitHub Secure Open Source Fund** | 10.000 USD por proyecto en tramos (6.000 + 2.000 + 2.000), 10.000 USD en créditos Azure, programa de seguridad de 3 semanas (~15 h), certificación | Mantenedor activo, >= 18 años, región soportada por Sponsors, licencia abierta clara, **tracción/adopción comunitaria y gobernanza clara**, evaluado por impacto en **seguridad** | Rolling ("abiertas de forma continua") | **TAL VEZ** (la seguridad es su fortaleza: pentest/CSP/cifrado; falta tracción y gobernanza) | [Página oficial](https://github.com/open-source/github-secure-open-source-fund) |
| **NLnet / NGI Zero Commons Fund** | Subvenciones (cifras 5.000-50.000 EUR según terceros: NO VERIFICADO) | Software libre; bien común digital | **Cerrado**: última convocatoria 1-jun-2026; NLnet pausó llamadas generales; sucesor "Restack" cerró 3-nov-2026 | **NO ahora**; vigilar reapertura | [NLnet Commons Fund](https://www.nlnet.nl/commonsfund), [Restack call](https://nlnet.nl/news/2026/20260903-call.html) |
| **Sovereign Tech Agency (Fund/Fellowship)** | Inversión/salarios a mantenedores | Solo tecnologías **ampliamente usadas**; prototipos tempranos excluidos (Fellowship FAQ) | Programa Standards cerró 19-may-2026; resto: consultar | **NO** (alcance europeo/infraestructura) | [sovereign.tech](https://sovereign.tech/programs/fund), [FAQ](https://sovereign.tech/programs/fellowship/faq) |
| **Prototype Fund (Alemania)** | Hasta 47.500 EUR (6 meses) / 79.167 (10 meses) según FAQ | **Residencia y tributación en Alemania**; software abierto; civic tech es uno de 4 ejes | Ronda anual de otoño (2026: dato de terceros 1-oct a 30-nov, NO VERIFICADO) | **NO** (residencia) | [FAQ](https://prototypefund.de/en/faq) |
| **Digital Public Goods (DPGA)** | Reconocimiento y registro; abre puertas con gobiernos/ONU/donantes (no es dinero directo) | 9 indicadores (ODS, licencia abierta aprobada, titularidad clara, independencia de plataforma, documentación, extracción de datos, privacidad/leyes, estándares, Do No Harm); solicita un **representante autorizado**; revisión objetivo 30 días; estado renovable cada año | Abierto continuo | **SÍ, es el activo de mayor retorno** (ver §3.1) | [Submission guide](https://www.digitalpublicgoods.net/submission-guide), [Standard](https://www.digitalpublicgoods.net/standard) |
| **Vercel Open Source Program** | 3.600 USD en créditos (la página dice "durante 3 años"; otra fuente dice 12 meses: **discrepancia**) + starter pack | Proyecto activo, alojado/por alojarse en Vercel, impacto o potencial, Code of Conduct; sin ánimo de lucro 100 % abierto elegible | **Cerrado**; "reabre en enero" según la búsqueda; la página no da fecha | **SÍ** (cuando abra; ya usa Vercel; **falta CODE_OF_CONDUCT**) | [Programa](https://vercel.com/open-source-program) |
| **Neon Open Source Program** | Créditos Neon + AI Gateway (hasta 5.000 + 5.000 según la búsqueda), plan Free ampliado; algunos reciben **pago mensual vía GitHub Sponsors**; términos de 6 meses | Repo público OSI, desarrollo activo, **perfil de GitHub Sponsors activo** si hay pago; logo "Powered by Neon" en un lugar acordado | Sin fechas; página actualizada 2026-12-14 | **SÍ** (ya usa Neon, MIT, Sponsors activo) | [Programa](https://neon.com/programs/open-source) |
| **Anthropic Claude for Open Source** | 6 meses de plan "Ultra" (la búsqueda decía Max 20x: **discrepancia**; el texto oficial lo llama Claude Ultra) para el **mantenedor** | Persona >= 18, cuenta GitHub >= 2 años, actividad pública en 90 días, proyecto con licencia OSI; umbrales (500+ repos dependientes, 200k descargas/mes, o OpenSSF criticality >= 0,4) **o vía "Ecosystem Impact" discrecional** | Abierto hasta que Anthropic lo cierre | **TAL VEZ** vía vía discrecional (poco probable sin tracción) | [Términos](https://www.anthropic.com/claude-for-oss-terms), [Página](https://claude.com/contact-sales/claude-for-oss) |
| **Claude for Nonprofits (Anthropic)** | Descuento en planes Team/Enterprise (hasta 75 % según Anthropic; cifras de precios en terceros discrepan) | Entidad sin ánimo de lucro verificada (Goodstack); **no aplica a una persona natural** | Continuo | **NO** (no hay entidad) — sirve a las **ONG que adopten Puente** | [Anthropic](https://www.anthropic.com/news/claude-for-nonprofits), [soporte](https://support.claude.com/en/articles/12893767-getting-started-with-claude-for-nonprofits) |
| **AWS Open Source credits** | Créditos de nube (vigencia 1 año según una fuente) | Formulario por correo, cuenta AWS, justificar uso | Mensual; correo cambió entre posts: **verificar** | **TAL VEZ** (no usa AWS; poco relevante) | [AWS Open Source Blog](https://aws.amazon.com/blogs/opensource/aws-cloud-credits-for-open-source-projects-affirming-our-commitment) |
| **Microsoft for Nonprofits (Azure)** | 2.000 USD/año en créditos Azure | Entidad sin ánimo de lucro verificada por país; lista Colombia NO VERIFICADA | Continuo | **NO** (sin entidad); sí para ONG adoptantes | [FAQ](https://www.microsoft.com/en-us/nonprofits/faq) |
| **Google.org Impact Challenge (IA para gobierno)** | 1-3 M USD a organizaciones con gobiernos | ONG/empresa social/universidad en alianza con gobierno | Cerró 3-abr-2026; ganadores 15-sep-2026 (uno es CIV:LAB, respuesta a emergencias locales) | **NO ahora**; vigilar siguiente ronda | [Blog Google](https://blog.google/company-news/outreach-and-initiatives/google-org/ai-government-innovation-recipients/) |
| **HOT / OSM microgrants** | Hasta 500 EUR para comunidades (2026) | Actividades de comunidad OSM | Cerró 25-oct-2026 | **NO** (no es el objeto) — **alianza** sí | [OSM Wiki](https://wiki.openstreetmap.org/wiki/Microgrants/2026_Community_Microgrants) |
| **Mozilla, UN/OCHA innovation, 510 Red Cross** | — | No encontré convocatoria abierta para proyectos externos. 510 (Cruz Roja holandesa) publica en GitHub y colabora con HOT/HeiGIT en geodatos abiertos ([GitHub 510](https://github.com/rodekruis)) | Mozilla y OCHA: **NO VERIFICADO**; 510: **vía alianza**, no beca | **Alianza, no dinero** | — |

### 3.1 DPG: por qué es el activo con más retorno y qué falta
Qué se sabe (VERIFICADO): 9 indicadores; la revisión mira el diseño de la solución central, no implementaciones locales; el estado dura un año y se renueva ([guía](https://www.digitalpublicgoods.net/submission-guide), [Standard](https://www.digitalpublicgoods.net/standard)); los indicadores 7 y 9A (privacidad y seguridad de datos) se endurecieron y exigen prácticas concretas ([UNDP](https://www.undp.org/digital/blog/how-dpg-standard-and-universal-dpi-safeguards-framework-are-charting-safe-and-inclusive-digital-future)). La información enviada se vuelve pública.

Brechas probables de Puente (**inferencia mía a partir de la lista de indicadores, no del texto de revisión, que no pude leer**: la página no detalla licencias aceptadas ni criterios finos; ver [Review Policy](https://github.com/DPGAlliance/dpg-resources/blob/main/docs/dpg-review-policy.md) y la [guía práctica](https://content.digitalpublicgoods.net/A_Practical_Guide_to_the_DPG_Standard_0249fee444.pdf)):
- **Ind. 4 Independencia de plataforma:** Puente depende de Vercel/Neon/Claude. Hay que documentar alternativas abiertas (docker compose ya existe; el triage ya tiene fallback por reglas = punto a favor).
- **Ind. 6 Extracción de datos:** exportación de datos no personales en formatos abiertos/API.
- **Ind. 7/9 Privacidad y Do No Harm:** política de privacidad publicada, moderación, código de conducta, salvaguardas del SOS.
- **Ind. 3 Titularidad:** declarar titular del copyright/marca (hoy el titular es una persona natural en `LICENSE`).
- **Ind. 1 ODS:** vincular a metas ODS (p. ej. 11.5/11.b reducción de impacto de desastres, 13.1) — **mapeo preliminar mío; confirmar con el texto oficial**.
- MIT es licencia OSI; si DPGA la acepta: **NO VERIFICADO en esta consulta** (la página no lo detalla).
- Riesgo: "representante autorizado" y el costo en tiempo del anual-renovable.

## 4. Cómo lograr que EMPRESAS lo prueben

### 4.1 Lo que hay que construir (orden de mayor retorno)
1. **`/demo` (ya existe modo demo)**: entrada de un clic sin registro, datos de ejemplo claramente rotulados, recorrido guiado de 90 s. Rotulado permanente "datos de ejemplo". No inventar métricas.
2. **Sandbox de empresa:** tenant efímero con datos sintéticos (p. ej. "sismo de ejemplo en tu región") + credenciales de prueba generadas por solicitud, expiración 7-14 días; **PII real prohibida** en sandbox. Puede reutilizar `PUENTE_MODO=demo` + `seed-demo.ts` (idempotente, `--reset`, ya documentado en el README).
3. **Botón "Deploy to Vercel":** soportado y documentado: `env` (lista de claves requeridas), `envDescription`, `envLink`, `envDefaults` (solo no sensibles); los **valores nunca van en la URL** ([Vercel docs](https://vercel.com/docs/deploy-button)). Combinar con integración Neon. Requiere README con la lista exacta de variables (`PII_ENC_KEYS`, `CRON_SECRET`, `DIRECT_URL`, `TRIAGE_IA_AUTORIZADA`, `AUTH_SECRET`, `PUENTE_MODO`).
4. **Auto-alojamiento sin dependencia de Vercel:** `docker compose` de producción (hoy el compose es de desarrollo con Postgres+PostGIS), imagen publicada en GHCR con SBOM, guía "levanta Puente en tu servidor/nube en 30 min". Es también requisito DPG (independencia).
5. **Helm chart:** NO prioritario (esperar demanda real de ≥1 organización con Kubernetes). Helm sin usuarios es ceremonia.
6. **Documentación para evaluadores:** "Evalúa Puente en 1 hora" (checklist), modelo de amenazas resumido, informe de pentest/QA (ya existen 1149 unitarias + 146 integración + 242 E2E: publicarlos como cifras **verificables con enlace al CI**), ficha de cumplimiento (Ley 1581 y qué NO cubre).
7. **API key de prueba / webhooks:** solo si existe API pública estable (verificar contratos antes; no prometer).

### 4.2 Casos de uso por sector (hipótesis a validar con entrevistas; no son clientes)
| Sector | Dolor plausible | Qué probaría | Riesgo |
|---|---|---|---|
| Municipios / gestión del riesgo | Duplicación de ayudas, mapa de necesidades | Panel + mapa k-anónimo | Contratación pública, tiempos largos |
| ONG / cruz roja / colectivos | Coordinar voluntarios y casos | Panel de organizaciones, relay mediado | Capacidad técnica para auto-alojar |
| Aseguradoras | Atención a siniestros masivos, triage | Intake + tablero | Datos personales sensibles; no mezclar con producción |
| Telecom / retail con tiendas / RRHH-SST | Brigadas, empleados, sedes afectadas | Demo + RSC | Es una hipótesis: **sin evidencia de demanda aún** |
| RSC corporativa | Patrocinio con visibilidad | Tier Organización + informe trimestral | Que no se perciba lavado de imagen: exigir transparencia |

Regla: ninguna empresa recibe acceso a datos de víctimas por patrocinar. El patrocinio compra visibilidad y prioridad de **contacto**, no influencia sobre casos.

## 5. Anatomía de un README que convierte (estado actual vs recomendado)

Estado verificado del README actual: ~116 líneas, bilingüe, secciones Qué es / Principios / Stack / Desarrollo / Modo demo / Pruebas / Despliegue / Apoya. **Faltan:** demo en vivo con enlace, GIF/video de 30-60 s, badges (CI, licencia, cobertura, Scorecard), tabla de características, diagrama de arquitectura, "por qué", hoja de ruta, CONTRIBUTING, SECURITY.md, CODE_OF_CONDUCT, "good first issues", capturas.

Orden recomendado (criterio de experiencia mía y de la guía de GitHub; no es un estudio cuantitativo): 1) frase de una línea + captura/GIF; 2) botones "Ver demo", "Auto-alojar", "Apoyar"; 3) problema y por qué existe (con datos citados); 4) características (tabla) y qué NO es / qué NO hace aún; 5) arquitectura (diagrama); 6) seguridad y privacidad (resumen + SECURITY.md); 7) hoja de ruta pública; 8) cómo contribuir y apoyar; 9) licencia y atribución de datos. Inglés **primero** si el objetivo es difusión internacional (Show HN, programas); español como segunda sección completa (ya existe).

## 6. Canales de lanzamiento (con reglas verificadas)

| Canal | Regla / dato | Fuente |
|---|---|---|
| **Show HN** | Para algo que otros **puedan probar**; no vale landing, recaudación o blog; está bien en fase temprana; título "Show HN:"; no pedir votos (la regla anti-votos me llegó solo por resumen secundario: NO VERIFICADA en la página oficial) | [Show HN](https://news.ycombinator.com/showhn.html) |
| **Product Hunt** | Fórmula de ranking no publicada; pedir upvotes viola términos según guías de terceros; preparar 2-4 semanas; **las cifras de "#1 = 200-500 estrellas" vienen de una sola fuente promocional: NO VERIFICADO** | [guía (tercero)](https://dev.to/iris1031/product-hunt-launch-the-complete-2026-playbook-for-1-39ai) |
| Dev.to, LinkedIn, r/opensource, comunidades civic tech LATAM | Contenido de ingeniería con historia real (por qué K-anonimato, por qué fallback por reglas, cifrado PII) funciona mejor que anuncio. Reglas de cada subreddit: leerlas antes | criterio propio |
| Hackathons humanitarios / alianzas (HOT, 510, Cruz Roja Colombiana) | Alianza antes que publicidad; 510 y HOT ya colaboran con herramientas abiertas | [510](https://github.com/rodekruis) |
| CNCF/Linux Foundation civic | No verifiqué un programa concreto: **NO VERIFICADO** | — |

Principio: **un solo lanzamiento grande bien preparado** (Show HN + post técnico + LinkedIn el mismo día) tras tener demo, README, SECURITY.md y un par de issues "good first issue". Lanzar antes quema la atención.

## 7. Señales de confianza (qué existe y qué falta)

| Señal | Estado verificado en el repo | Acción |
|---|---|---|
| CI | Existe `ci.yml`, `deploy-db.yml`, `mutation.yml` (acciones fijadas por SHA, Dependabot) | Badge de CI en README |
| Pruebas | 1149 unit + 146 integración + 242 E2E (cifra de la tarea; mutation config presente) | Publicar enlace al run de CI; cobertura con umbral |
| SonarCloud | **No encontré referencias** en README/workflows | Añadir análisis y badge (norma del dueño: entrega GitHub+SonarCloud) |
| OpenSSF Scorecard | No hay workflow ni badge | Añadir `scorecard.yml` y publicar resultados; Scorecard puntúa 5/7/10 el check de Best Practices badge (pasa/plata/oro) ([docs](https://redirect.github.com/ossf/scorecard/blob/main/docs/checks.md)) |
| OpenSSF Best Practices badge | Ninguno | Registrar en bestpractices.dev (gratis, autocertificado; solo ~10 % de los que lo intentan llega a "passing": [OpenSSF](https://openssf.org/best-practices-badge/)); además existe la serie Baseline 1-3 ([blog OpenSSF](https://openssf.org/blog/2026/02/25/getting-an-openssf-baseline-badge-with-the-best-practices-badge)) |
| SBOM / releases | No hay releases (v0.1.0) | Releases con CHANGELOG semver + SBOM (CycloneDX/SPDX) + provenance |
| SECURITY.md, CoC, CONTRIBUTING | Inexistentes | Crear (Vercel exige CoC; GitHub SOSF lo exige) |

## 8. Errores que ahuyentan patrocinadores (y cómo evitarlos)

1. **Impacto inflado** (cifras, testimonios, logos no autorizados). Todo número = verificable o "ejemplo". 
2. **Promesas del SOS** ("te rescatamos"): daño potencial y riesgo legal. Siempre "no reemplaza a la línea de emergencias".
3. **Demo que parece producción** (datos reales mezclados, o PII en demo). Banner permanente (ya existe) y datos sintéticos.
4. **Perfil de Sponsors sin destino** de fondos ni informes: pedir dinero sin decir para qué ni rendir cuentas.
5. **Proyecto aparentemente abandonado:** repo sin releases, issues sin respuesta, PR abierto por meses. Responder en <72 h y publicar hoja de ruta.
6. **Sin gobernanza:** una persona = "bus factor 1". Documentar sucesión, invitar a un segundo mantenedor (los programas lo piden).
7. **Dependencia opaca de IA:** declarar qué hace Claude, qué hace el fallback por reglas, y qué datos salen (ya hay `TRIAGE_IA_AUTORIZADA`).
8. **Venta dura a ONG/gobierno:** primero piloto gratuito acotado y evaluación conjunta.
9. **Contenido solo en español** si se quiere alcance internacional.

## 9. Estrategia priorizada 30 / 60 / 90 días (Hoy = 2026-12-15)

**Criterio de priorización (ICE aproximado):** impacto en patrocinio/adopción x esfuerzo bajo x riesgo bajo.

### Días 1-30 (hasta ~2027-01-14): "Que se pueda confiar y probar"
1. Merge del PR #12 tras revisión; etiquetar **v0.2.0** con CHANGELOG.
2. Crear SECURITY.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, plantillas de issue/PR, 5-10 `good first issue` reales.
3. Badges (CI, licencia, Sonar), workflow Scorecard, iniciar Best Practices badge.
4. README en inglés + español con captura/GIF y enlace a demo en vivo; sección "Qué NO hace Puente hoy".
5. Página `/apoyar` (texto honesto, tiers, destino de fondos, Libro de fondos público) y tarjeta Open Graph (ya existe `opengraph-image.tsx`: ampliar).
6. Perfil de Sponsors: >= 4 tiers + monto personalizado + meta pública + tier Organización.
7. Vercel Open Source: preparar solicitud para cuando reabra (enero según la búsqueda, **verificar**). Neon: aplicar ya (requiere logo en README y perfil Sponsors activo).

### Días 31-60 (~2027-01-15 a 2027-02-13): "Que una empresa lo pueda evaluar"
1. `/para-empresas` + guía "Evalúa Puente en 1 hora" + sandbox efímero con datos sintéticos.
2. Botón Deploy to Vercel + `docker compose` de producción + imagen en GHCR + SBOM.
3. Solicitud **DPG** (Registro) con documentación de los 9 indicadores; riesgo: representante autorizado y titularidad.
4. Entrevistas (>= 10) con municipios, ONG, aseguradoras: validar el dolor antes de construir más. Resultado: lista de "pilotos" con carta de intención.
5. Video corto (60-90 s) de la demo.

### Días 61-90 (~2027-02-14 a 2027-03-15): "Difundir y pedir financiación"
1. **Lanzamiento único:** Show HN (con demo probable) + post técnico (Dev.to) + LinkedIn + comunidades civic tech LATAM, el mismo día; sin pedir votos.
2. Solicitud GitHub Secure Open Source Fund (rolling) apoyada en Scorecard, pentest y gobernanza documentada.
3. Claude for OSS (ruta discrecional) solo si ya hay tracción; si no, no gastar la oportunidad.
4. Primer informe trimestral de fondos y uso. Alianzas: HOT/OSM, 510, Cruz Roja Colombiana (propuesta de colaboración; **sin** afirmar avales).
5. Revisión de métricas honestas: visitas a demo, despliegues con botón, estrellas, sponsors, issues cerrados.

**Métricas de salida (no inventar metas externas):** 1) demo probada por X personas (medir con analítica sin PII); 2) n.º de despliegues; 3) sponsors y MRR; 4) pilotos con carta de intención. Fijar los objetivos tras el mes 1 con línea base real.

## 10. Lista de activos a construir (repo y app)

**Repo:** SECURITY.md · CODE_OF_CONDUCT.md · CONTRIBUTING.md · GOVERNANCE.md (sucesión, decisión) · ROADMAP.md público · CHANGELOG.md + releases · issue/PR templates · `scorecard.yml` · SonarCloud · SBOM + provenance · imagen GHCR + compose de producción · README EN/ES con GIF · `docs/AUTOALOJAMIENTO.md` · `docs/EVALUAR-EN-1-HORA.md` · `docs/DPG-indicadores.md` (mapa de evidencias) · `docs/FONDOS.md` + Libro de fondos (CSV público) · CITATION.cff · `.github/FUNDING.yml` ampliado (hoy solo `github:`).
**App:** `/apoyar` · `/para-empresas` · `/demo` (entrada de un clic) · `/transparencia` o ampliar `/confianza` (fondos, métricas honestas, qué NO hace) · tarjeta Open Graph con identidad · sitio de docs (puede ser `/docs` o la carpeta renderizada) · sección de aliados/patrocinadores (solo con consentimiento escrito) · plantilla de informe trimestral.

## 11. Oportunidades de mejora / decisiones pendientes

- **DECISIÓN PENDIENTE de Cristian (requiere 3 confirmaciones si afecta lo existente):** (a) tiers nuevos y precios (se añaden, no se quitan los de 3/10/25); (b) constituir entidad sin ánimo de lucro o fiscal host (afecta fiscalidad y gobernanza); (c) licencia: MIT hoy; si se quisiera protección contra uso cerrado por terceros, cambiar a AGPL **no es recomendable ahora** (afectaría adopción por empresas y compatibilidad) y sería reducción de alcance: no se toca sin 3 confirmaciones.
- Costo real mensual de infraestructura y horas disponibles de Cristian: dato que no tengo y condiciona la meta pública.
- Verificar fechas reales de reapertura (Vercel enero; GitHub SOSF rolling) justo antes de aplicar; varias cifras vienen de resúmenes y se marcan arriba.
- Dependencia de ventana de atención: si hay un desastre real, **no** convertir la demo en producción improvisada; usar el camino piloto documentado.

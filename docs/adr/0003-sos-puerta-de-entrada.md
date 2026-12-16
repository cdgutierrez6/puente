# ADR-0003 — El SOS es una puerta de entrada separada (`AlertaSOS`), sin IA, con atención humana explícita

Estado: **Propuesto** · Fecha: 2026-12-15 · Origen: informe 11 §2 y §10 (`docs/investigacion-2026-12/`)

## Contexto
Se pide un botón de pánico con ubicación. Tres hechos mandan:
- Hoy **no existe un equipo que atienda alertas** (`docs/OPERACION.md`, `docs/DEUDA.md`: la operación
  humana es un bloqueante abierto que no se cierra con código).
- La ubicación precisa es dato sensible (Ley 1581) y ya vive cifrada en `CasoContacto` (ADR-0001, D1).
- El mayor riesgo no es técnico: es la **falsa sensación de rescate**. Una pantalla que sugiera "ayuda en
  camino" sin nadie detrás puede costar vidas.

## Opciones
- **A. Reutilizar `Caso` con urgencia crítica.** Menos código, pero mezcla una alerta de segundos con un
  caso de coordinación de días; hereda `codMpio` NOT NULL (solo Colombia), la IA de triage y retención larga.
- **B. Entidad `AlertaSOS` aparte + promoción humana a `Caso`.** Ciclo de estados propio, retención corta,
  sin IA; las organizaciones ven solo el `Caso` ya promovido.
- **C. Servicio externo de alertas.** Delega la operación, pero saca ubicación de personas en riesgo a un
  tercero sin DPA ni control, y crea una dependencia crítica sin contrato.

## Decisión
**B.**
- `AlertaSOS` tiene su ciclo de estados; **solo un humano** la mueve desde `RECIBIDA`.
- Retención de **7 días como máximo**; PII cifrada con el mismo `core/privacy/cifrado.ts` (`PII_ENC_KEYS`);
  auditoría append-only **sin PII**.
- Triage **sin IA** (no depende del DPA con Anthropic, aún pendiente).
- Nunca se rechaza por abuso (se ordena la cola); sin captcha; una única excepción fail-open acotada y testeada.
- Interruptor `SOS_ATENCION` y un **Nivel 0** (llamar al número local de emergencia, compartir, Plus Code)
  que hacen visible cuándo nadie atiende. El número local va primero. Ninguna superficie promete rescate,
  tiempos ni "ayuda en camino"; sin patrocinio en estas pantallas. Se prueba con tests de copy fijo.
- Las organizaciones **no** ven SOS: ven el `Caso` promovido, por el relay y el reveal existentes.

## Consecuencias
- (+) Superficie nueva de PII mínima; se reutilizan matching y auditoría; no depende del DPA de Anthropic.
- (+) La honestidad (quién atiende y quién no) es parte del contrato del sistema, no de un texto.
- (−) Dos tablas nuevas y una transición explícita (migración aditiva, regla de dos merges de `DEUDA.md`).
- (−) Un SOS fuera de Colombia **no se promueve** a `Caso` mientras `Caso.codMpio` siga NOT NULL
  (decisión pendiente del dueño, ver ADR-0004).
- (−) Requiere cerrar antes de `SOS_MODO=real`: sesión del coordinador (JWT largo) y 2.º factor.
- La operación humana sigue siendo un riesgo de producto que este ADR hace visible, no resuelve.

## Disparador de revisión
Volumen mayor a la capacidad de un panel con polling; más de un equipo operando; o un convenio con
una entidad que exija otro flujo.

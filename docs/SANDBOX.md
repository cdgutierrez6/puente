# Sandbox para empresas

Una instancia **efímera** de Puente con **datos sintéticos**, para que una empresa u organización lo pruebe sin tocar nada real. Se levanta con un comando y se destruye con otro.

> **No es un despliegue para personas reales.** Nadie debe escribir aquí datos de víctimas, ni los propios. Si es una emergencia real, llama al número local de emergencia (en Colombia, 123).

## Requisitos

- Docker con Compose v2 (`docker compose version`) y Docker en ejecución.
- Node 24 y las dependencias del repo (`npm ci`) para ejecutar el script. Alternativa sin Node: ver "Sin el script".
- Un puerto libre (por defecto 3100).

## Uso

```bash
npx tsx scripts/sandbox.ts iniciar                 # construye, migra, siembra y muestra las credenciales
npx tsx scripts/sandbox.ts iniciar --ttl-horas 48  # se destruye solo a las 48 h (máx. 336); deja la terminal abierta
npx tsx scripts/sandbox.ts reiniciar               # destruye todo y levanta de cero
npx tsx scripts/sandbox.ts destruir                # baja los contenedores y borra los datos
npx tsx scripts/sandbox.ts estado
npx tsx scripts/sandbox.ts verificar               # comprueba las garantías del compose (útil en CI)
```

Otro puerto: `SANDBOX_PUERTO=3200 npx tsx scripts/sandbox.ts iniciar`. La primera vez construye la imagen (varios minutos).

Al terminar, el script imprime la dirección y la contraseña del coordinador de ejemplo. Esa contraseña se genera al azar en cada arranque y no se guarda en ningún archivo.

## Qué garantiza

| Garantía | Cómo se cumple | Dónde se comprueba |
|---|---|---|
| **Datos sintéticos, sin PII ni IA** | Solo existe el seed del demo: textos "[Ejemplo]", teléfonos del rango ficticio 3000000xxx, correos `.invalid`. No se pasa `ANTHROPIC_API_KEY`; `TRIAGE_IA_AUTORIZADA=false`; WhatsApp apagado. La app en modo demo rechaza además teléfonos, cédulas, correos y direcciones en los formularios. | `verificar` y la guarda de `src/core/demo/guardias.ts` |
| **No puede conectar a la base real** | `DATABASE_URL` y `DIRECT_URL` están escritas a mano en el compose y apuntan al servicio `db` del propio sandbox; no se leen del entorno ni de un `.env`. El script pasa a Docker un entorno de allowlist, así que una `DATABASE_URL` de tu shell no llega. La base vive en una red `internal` sin puertos publicados. `PUENTE_MODO=demo` está fijo (no se puede elegir piloto/produccion). | `verificar` (falla si cambia cualquiera de esto) |
| **Reinicio limpio** | La base está en `tmpfs` (sin volumen). Cada arranque destruye lo anterior, migra y siembra con `--reset`. | `verificar`; probar con `reiniciar` |

El proyecto de Compose se llama `puente-sandbox`: otro nombre, otra red y otra base que `docker-compose.prod.yml`, para que no puedan mezclarse.

## Qué NO garantiza (límites honestos)

- **El contenedor de la app sí tiene salida a Internet** (necesita la red `web` para publicar el puerto en el host). Hoy no la usa: IA y WhatsApp están apagados. Si lo exige tu política de seguridad, ponlo detrás de un firewall de salida.
- **Un evaluador puede escribir datos reales a mano.** La app los rechaza con heurísticas (teléfono, cédula, correo, dirección), que no son infalibles. El sandbox no se expone a Internet abierto; si lo pones detrás de TLS para otros evaluadores, avísales de la regla.
- **No es una instancia por solicitud administrada** (con alta automática, URL propia y TTL en servidor). Esto es el sandbox local/autoalojado; ese servicio alojado está por definir (ver `docs/investigacion-2026-12/07-patrocinio-adopcion-difusion.md`).
- **El TTL lo hace el script mientras la terminal siga abierta.** Si la cierras a la fuerza, destruye a mano con `destruir`.
- **No está verificado en una máquina limpia** al escribir este documento (ver el registro de tareas T4.4). Prueba `iniciar` y `reiniciar` antes de dárselo a un evaluador.

## Sin el script

Posible, pero tendrás que generar tú los tres secretos:

```bash
export SANDBOX_DB_PASSWORD=$(openssl rand -base64 24)
export SANDBOX_AUTH_SECRET=$(openssl rand -base64 48)
export SANDBOX_COORD_PASSWORD=$(openssl rand -base64 12)
docker compose -p puente-sandbox -f docker-compose.sandbox.yml up --build -d --wait
docker compose -p puente-sandbox -f docker-compose.sandbox.yml down -v --remove-orphans
```

Sin las tres variables, Compose se niega a arrancar y dice cuál falta.

## Si algo falla

- **"Docker no responde"**: abre Docker Desktop.
- **El puerto está ocupado**: `SANDBOX_PUERTO=<otro>`.
- **`--wait` falla porque un servicio terminó**: actualiza Docker Compose (v2.21 o superior trata bien los trabajos de una sola ejecución).
- **El seed se niega**: lee su mensaje; nombra la variable y la regla, nunca el valor.

## Para quien mantiene esto

- Fuente única del seed: `src/core/demo/` y `prisma/seed-demo.ts`. El sandbox no define datos propios.
- Si cambias `docker-compose.sandbox.yml`, ejecuta `npx tsx scripts/sandbox.ts verificar`. Las funciones puras (`verificarComposeSandbox`, `construirEntornoCompose`, `parsearArgumentos`) están exportadas y esperan un test unitario (pendiente de la tarea que añada `scripts/sandbox.test.ts` al proyecto `unit`).

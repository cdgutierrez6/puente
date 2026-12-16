/**
 * Sandbox de empresas: una instancia efímera de Puente con datos SINTÉTICOS. Guía: docs/SANDBOX.md
 *
 *   npx tsx scripts/sandbox.ts iniciar [--ttl-horas N]   levanta, siembra y muestra las credenciales
 *   npx tsx scripts/sandbox.ts reiniciar                 destruye todo y vuelve a levantar limpio
 *   npx tsx scripts/sandbox.ts destruir                  baja los contenedores y borra los datos
 *   npx tsx scripts/sandbox.ts estado                    muestra los servicios del sandbox
 *   npx tsx scripts/sandbox.ts verificar                 comprueba las garantías de docker-compose.sandbox.yml
 *
 * Por qué existe en vez de un `docker compose up` a secas:
 *  - Los secretos (contraseña de BD, AUTH_SECRET, contraseña del coordinador de ejemplo) se generan
 *    al azar en cada arranque y viven solo en memoria y en este proceso: no hay `.env` que se filtre
 *    ni contraseña por defecto en el repo.
 *  - Al compose se le pasa un entorno de ALLOWLIST: una DATABASE_URL, ANTHROPIC_API_KEY o PUENTE_MODO
 *    del shell del operador no llegan ni al `docker compose`. (El compose, además, escribe a mano la
 *    URL de la base: ver sus garantías.)
 *  - `verificar` convierte las garantías del compose en una comprobación ejecutable (REGLA #9: lo
 *    frágil se prueba, no se comenta).
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

const ARCHIVO_COMPOSE = "docker-compose.sandbox.yml";
const PROYECTO = "puente-sandbox";
const PUERTO_POR_DEFECTO = 3100;
const TTL_MAXIMO_HORAS = 336; // 14 días: el tope del informe 07. Más allá ya no es "efímero".
const MS_POR_HORA = 3_600_000;

// ── Funciones puras (testeables sin Docker) ───────────────────────────────────

export interface SecretosSandbox {
  SANDBOX_DB_PASSWORD: string;
  SANDBOX_AUTH_SECRET: string;
  SANDBOX_COORD_PASSWORD: string;
}

/** Secretos de un solo uso. `aleatorio` se inyecta para poder probar sin depender del azar. */
export function generarSecretos(aleatorio: (bytes: number) => Buffer = randomBytes): SecretosSandbox {
  const b64url = (n: number) => aleatorio(n).toString("base64url");
  return {
    SANDBOX_DB_PASSWORD: b64url(24),
    SANDBOX_AUTH_SECRET: b64url(48), // la app exige 32+ caracteres en producción
    SANDBOX_COORD_PASSWORD: b64url(12), // 16 caracteres: la guarda del seed exige 12+
  };
}

/** Variables del sistema que Docker necesita para funcionar. TODO lo demás se descarta. */
const VARIABLES_DEL_SISTEMA = ["PATH", "Path", "HOME", "USERPROFILE", "SYSTEMROOT", "TEMP", "TMP", "DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_CONFIG", "XDG_RUNTIME_DIR"];

export interface OpcionesEntorno {
  puerto: number;
  /** Interfaz donde se publica el puerto. Por defecto solo loopback. */
  bind?: string;
}

/**
 * Entorno que se le pasa a `docker compose`: allowlist + secretos del sandbox. Es una función
 * aparte para que un test pueda afirmar que DATABASE_URL, ANTHROPIC_API_KEY y PUENTE_MODO del
 * entorno del operador NO pasan.
 */
/** Entorno de proceso sin exigir NODE_ENV (el augment de Next lo vuelve obligatorio en ProcessEnv). */
export type EntornoPlano = Record<string, string | undefined>;

export function construirEntornoCompose(base: EntornoPlano, secretos: SecretosSandbox, opciones: OpcionesEntorno): EntornoPlano {
  const entorno: EntornoPlano = {};
  for (const nombre of VARIABLES_DEL_SISTEMA) {
    const valor = base[nombre];
    if (valor !== undefined) entorno[nombre] = valor;
  }
  return {
    ...entorno,
    ...secretos,
    SANDBOX_PUERTO: String(opciones.puerto),
    SANDBOX_BIND: opciones.bind ?? "127.0.0.1",
    SANDBOX_URL: `http://localhost:${opciones.puerto}`,
  };
}

export interface ArgumentosSandbox {
  comando: "iniciar" | "reiniciar" | "destruir" | "estado" | "verificar";
  ttlHoras?: number;
  puerto: number;
}

const COMANDOS = ["iniciar", "reiniciar", "destruir", "estado", "verificar"] as const;

export class UsoInvalidoError extends Error {}

export function parsearArgumentos(argv: string[], env: EntornoPlano = {}): ArgumentosSandbox {
  const [comando, ...resto] = argv;
  if (!comando || !(COMANDOS as readonly string[]).includes(comando)) {
    throw new UsoInvalidoError(`Comando desconocido. Usa uno de: ${COMANDOS.join(", ")}.`);
  }
  let ttlHoras: number | undefined;
  for (let i = 0; i < resto.length; i++) {
    if (resto[i] !== "--ttl-horas") throw new UsoInvalidoError(`Opción desconocida: ${resto[i]}`);
    const valor = Number(resto[++i]);
    if (!Number.isFinite(valor) || valor <= 0 || valor > TTL_MAXIMO_HORAS) {
      throw new UsoInvalidoError(`--ttl-horas debe ser un número entre 0 y ${TTL_MAXIMO_HORAS}.`);
    }
    ttlHoras = valor;
  }
  const puerto = env.SANDBOX_PUERTO === undefined ? PUERTO_POR_DEFECTO : Number(env.SANDBOX_PUERTO);
  if (!Number.isInteger(puerto) || puerto < 1024 || puerto > 65535) {
    throw new UsoInvalidoError("SANDBOX_PUERTO debe ser un entero entre 1024 y 65535.");
  }
  return { comando: comando as ArgumentosSandbox["comando"], ttlHoras, puerto };
}

/**
 * Garantías del compose, comprobadas sobre su TEXTO (sin dependencia de un parser YAML). Devuelve
 * la lista de violaciones; vacía = cumple. Se ignoran las líneas de comentario para que explicar
 * una regla en un comentario no la dispare.
 */
export function verificarComposeSandbox(texto: string): string[] {
  const lineas = texto.split(/\r?\n/).filter((l) => !l.trim().startsWith("#"));
  const cuerpo = lineas.join("\n");
  const problemas: string[] = [];
  const exige = (cumple: boolean, mensaje: string) => {
    if (!cumple) problemas.push(mensaje);
  };

  exige(/^name:\s*puente-sandbox\s*$/m.test(cuerpo), "el proyecto debe llamarse puente-sandbox (aislado de producción)");
  exige(/PUENTE_MODO:\s*demo\b/.test(cuerpo), "PUENTE_MODO debe estar fijo en demo");
  exige(!/PUENTE_MODO:\s*(?:piloto|produccion|\$\{)/.test(cuerpo), "PUENTE_MODO no puede ser piloto/produccion ni venir de una variable");
  exige(!/\$\{\s*(?:DATABASE_URL|DIRECT_URL|PUENTE_MODO|ANTHROPIC_API_KEY)\b/.test(cuerpo), "no se interpolan DATABASE_URL, DIRECT_URL, PUENTE_MODO ni ANTHROPIC_API_KEY desde el entorno");
  exige(!/env_file\s*:/.test(cuerpo), "no se permite env_file: arrastraría un .env real");
  exige(!/^\s*ANTHROPIC_API_KEY\s*:/m.test(cuerpo), "no se pasa ANTHROPIC_API_KEY: el sandbox no usa IA");
  exige(/TRIAGE_IA_AUTORIZADA:\s*"false"/.test(cuerpo), "TRIAGE_IA_AUTORIZADA debe ser \"false\"");
  exige(/RELAY_WHATSAPP_ENABLED:\s*"false"/.test(cuerpo), "RELAY_WHATSAPP_ENABLED debe ser \"false\"");

  // Toda URL de base de datos del compose apunta al servicio `db` y a nada más.
  const urls = cuerpo.match(/postgresql:\/\/\S+/g) ?? [];
  exige(urls.length > 0, "no se encontró ninguna URL de base de datos escrita en el compose");
  for (const url of urls) {
    exige(/@db:5432\//.test(url), "una URL de base de datos no apunta al servicio db interno");
  }

  // Reinicio limpio: la base en tmpfs, sin volúmenes con nombre.
  exige(/tmpfs:\s*\n\s*-\s*\/var\/lib\/postgresql\/data/.test(cuerpo), "la base debe estar en tmpfs (reinicio limpio)");
  exige(!/^volumes:/m.test(cuerpo), "no debe haber volúmenes con nombre: los datos sobrevivirían al reinicio");
  exige(/--reset/.test(cuerpo), "el seed debe correr con --reset");

  // Red de la base interna y sin puertos publicados.
  exige(/datos:\s*\n\s*internal:\s*true/.test(cuerpo), "la red `datos` debe ser internal: true");
  const bloqueDb = /^ {2}db:\n([\s\S]*?)(?=^ {2}\w[\w-]*:\n)/m.exec(cuerpo)?.[1] ?? "";
  exige(bloqueDb.length > 0, "no se encontró el servicio db");
  exige(!/\bports\s*:/.test(bloqueDb), "el servicio db no puede publicar puertos");
  exige(!/networks:\s*\[[^\]]*\bweb\b/.test(bloqueDb), "el servicio db no puede estar en la red web");
  return problemas;
}

// ── Efectos (Docker) ──────────────────────────────────────────────────────────

function compose(args: string[], entorno: EntornoPlano, opciones: { capturar?: boolean } = {}) {
  return spawnSync("docker", ["compose", "-p", PROYECTO, "-f", ARCHIVO_COMPOSE, ...args], {
    env: entorno as NodeJS.ProcessEnv,
    stdio: opciones.capturar ? "pipe" : "inherit",
    encoding: "utf8",
  });
}

function exigirDockerListo(entorno: EntornoPlano): void {
  const r = spawnSync("docker", ["info"], { env: entorno as NodeJS.ProcessEnv, stdio: "pipe", encoding: "utf8" });
  if (r.error || r.status !== 0) {
    throw new Error("Docker no responde. Abre Docker Desktop (o inicia el servicio) y vuelve a intentarlo.");
  }
}

function exigirComposeValido(): void {
  const problemas = verificarComposeSandbox(readFileSync(path.resolve(ARCHIVO_COMPOSE), "utf8"));
  if (problemas.length > 0) {
    throw new Error(`${ARCHIVO_COMPOSE} no cumple las garantías del sandbox:\n - ${problemas.join("\n - ")}`);
  }
}

function destruir(entorno: EntornoPlano): void {
  // -v borra volúmenes anónimos; --remove-orphans limpia servicios de versiones previas.
  const r = compose(["down", "-v", "--remove-orphans"], entorno);
  if (r.status !== 0) throw new Error("`docker compose down` falló; revisa la salida de arriba.");
}

function iniciar(args: ArgumentosSandbox, base: EntornoPlano): void {
  const secretos = generarSecretos();
  const entorno = construirEntornoCompose(base, secretos, { puerto: args.puerto });
  exigirDockerListo(entorno);
  destruir(entorno); // arranque desde cero siempre: nunca se reutiliza un estado previo
  const r = compose(["up", "--build", "--detach", "--wait"], entorno);
  if (r.status !== 0) {
    compose(["down", "-v", "--remove-orphans"], entorno);
    throw new Error("El sandbox no levantó sano; se limpió lo parcial. Revisa la salida de arriba.");
  }
  const url = `http://localhost:${args.puerto}`;
  console.log("\nSandbox de Puente listo. Datos SINTÉTICOS: todo lo visible es de ejemplo.");
  console.log(`  Dirección:   ${url}`);
  console.log("  Coordinador: coordinador.ejemplo@puente.invalid  (correo de ejemplo, sin buzón real)");
  console.log(`  Contraseña:  ${secretos.SANDBOX_COORD_PASSWORD}  (generada para esta sesión; no se guarda)`);
  console.log("  No escribas datos reales de nadie: este sandbox no es para eso.");
  console.log("  Para borrarlo:  npx tsx scripts/sandbox.ts destruir\n");

  if (args.ttlHoras === undefined) return;
  console.log(`Caducidad: se destruye solo en ${args.ttlHoras} h. Deja esta terminal abierta (Ctrl+C lo destruye antes).`);
  const apagar = () => {
    try {
      destruir(entorno);
    } finally {
      process.exit(0);
    }
  };
  process.on("SIGINT", apagar);
  process.on("SIGTERM", apagar);
  setTimeout(apagar, args.ttlHoras * MS_POR_HORA);
}

function main(): void {
  const args = parsearArgumentos(process.argv.slice(2), process.env);
  if (args.comando === "verificar") {
    const problemas = verificarComposeSandbox(readFileSync(path.resolve(ARCHIVO_COMPOSE), "utf8"));
    if (problemas.length > 0) throw new Error(`Garantías incumplidas:\n - ${problemas.join("\n - ")}`);
    console.log("OK: docker-compose.sandbox.yml cumple las garantías del sandbox.");
    return;
  }
  exigirComposeValido();
  if (args.comando === "iniciar" || args.comando === "reiniciar") return iniciar(args, process.env);

  // destruir/estado: el compose exige los secretos para interpolar, aunque aquí no se usen.
  const entorno = construirEntornoCompose(process.env, generarSecretos(), { puerto: args.puerto });
  exigirDockerListo(entorno);
  if (args.comando === "destruir") {
    destruir(entorno);
    console.log("Sandbox destruido: no queda ningún dato.");
  } else {
    compose(["ps", "--all"], entorno);
  }
}

// Solo se ejecuta como CLI: importar el módulo (p. ej. desde un test) no toca Docker.
const esEjecucionDirecta = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);
if (esEjecucionDirecta) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "error desconocido");
    process.exit(error instanceof UsoInvalidoError ? 2 : 1);
  }
}

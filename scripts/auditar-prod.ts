/**
 * CLI de la auditoría de dependencias de producción (la usa el job `auditoria` de ci.yml).
 * Uso: npm run audit:prod
 */
import { spawnSync } from "node:child_process";
import { evaluarAuditoria } from "./auditoria-dependencias";

// `npm audit` sale con código != 0 cuando hay avisos; lo que importa es su JSON, no el código.
const { stdout, error } = spawnSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", shell: true, maxBuffer: 32 * 1024 * 1024 });
if (error) throw error;

let informe;
try {
  informe = JSON.parse(stdout);
} catch {
  console.error("No se pudo interpretar la salida de `npm audit --json` (¿sin red?). Se falla cerrado.");
  process.exit(2);
}

const { fallos, aceptados } = evaluarAuditoria(informe, new Date());
for (const a of aceptados) console.log(`RIESGO ACEPTADO  ${a}`);
for (const f of fallos) console.error(`FALLO            ${f}`);
if (fallos.length > 0) process.exit(1);
console.log(fallos.length === 0 && aceptados.length === 0 ? "Sin avisos altos." : "Sin avisos altos fuera de los aceptados.");

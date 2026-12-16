import { Icono } from "@/components/ui";
import { resolverNumerosEmergencia } from "@/content/emergencia";

/**
 * Número que el shell ofrece. Sale del registro versionado de emergencias (una fuente de verdad)
 * y no de un "123" escrito a mano. Hoy solo Colombia envía solicitudes, por eso el shell es de CO.
 * Si el registro dejara de ser confiable, el shell no inventa: cae en el 123 que ya muestra v1.
 */
function numeroDelShell(): string {
  const r = resolverNumerosEmergencia("CO");
  return r.estado === "confirmado" ? r.registro.numeroPrincipal : "123";
}
export const NUMERO_EMERGENCIA_SHELL = numeroDelShell();

/**
 * Versión v2 del aviso del 123. Sustituye a `SafetyBanner` SOLO en el aspecto: conserva el mismo
 * texto, el mismo `tel:` y el mismo `role="region" aria-label="Aviso de seguridad"` (los tests y
 * quienes usan lector de pantalla dependen de ellos). Un test compara su texto con el de v1 para
 * que no se separen sin que nadie lo note.
 *
 * El rojo `--color-emergencia` es el único color que significa "riesgo para la vida"; por eso esta
 * barra es de los pocos sitios donde se usa. No lleva ningún enlace de patrocinio ni promesa de ayuda.
 */
export function BarraEmergencia() {
  return (
    <div
      role="region"
      aria-label="Aviso de seguridad"
      className="bg-emergencia py-1.5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-sobre-emergencia"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 sm:justify-center sm:gap-4">
        <p className="min-w-0 text-sm leading-snug sm:text-center">
          <span className="font-semibold">¿Hay riesgo para la vida ahora?</span>{" "}
          <span>Puente no reemplaza a la línea de emergencias.</span>
        </p>
        <a
          href={`tel:${NUMERO_EMERGENCIA_SHELL}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-sobre-emergencia px-4 text-sm font-bold text-emergencia-profundo hover:opacity-90"
        >
          <Icono nombre="telefono" tamano={16} />
          Llama al {NUMERO_EMERGENCIA_SHELL}
        </a>
      </div>
    </div>
  );
}

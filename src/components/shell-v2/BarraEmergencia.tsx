"use client";

import { usePathname } from "next/navigation";
import { Icono } from "@/components/ui";
import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { useNumeroConNotaDeLugar, useNumerosDelShell } from "./useNumeroDelShell";

/**
 * Versión v2 del aviso del 123. Sustituye a `SafetyBanner` SOLO en el aspecto: conserva el mismo
 * texto, el mismo `tel:` y el mismo `role="region" aria-label="Aviso de seguridad"` (los tests y
 * quienes usan lector de pantalla dependen de ellos). Un test compara su texto con el de v1 para
 * que no se separen sin que nadie lo note.
 *
 * El rojo `--color-emergencia` es el único color que significa "riesgo para la vida"; por eso esta
 * barra es de los pocos sitios donde se usa. No lleva ningún enlace de patrocinio ni promesa de ayuda.
 *
 * En celular (<= 480 px) el texto baja a `text-xs` y el relleno se aprieta: la barra es del alto del
 * botón (44 px) más un margen mínimo. NO se recorta ni una palabra; el 123 es lo primero que se ve.
 */
export function BarraEmergencia({ portadaRotulaElNumero = false }: { portadaRotulaElNumero?: boolean }) {
  const [numero, ...respaldo] = useNumerosDelShell();
  const conNota = useNumeroConNotaDeLugar();
  // La portada-vitrina repite el número, su país y "¿Estás en otro país?" justo debajo: allí la barra
  // dice el país en la misma frase, sin segunda fila ni segundo enlace, para no comerse la pantalla.
  const esPortada = usePathname() === "/" && portadaRotulaElNumero;
  return (
    <div
      role="region"
      aria-label="Aviso de seguridad"
      data-aviso-emergencia
      className="bg-emergencia py-1.5 max-[480px]:py-1 bajo:py-0.5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-sobre-emergencia"
    >
      {/* Con dos números en celular, el texto va en su fila: al lado de dos botones quedaba en 9 líneas. */}
      <div
        className={`mx-auto flex max-w-5xl items-center justify-between gap-3 sm:justify-center sm:gap-4 ${respaldo.length > 0 ? "max-[480px]:flex-wrap max-[480px]:justify-center max-[480px]:gap-y-1" : ""}`}
      >
        <p className={`min-w-0 text-sm leading-snug max-[480px]:text-xs max-[480px]:leading-tight sm:text-center bajo:text-xs bajo:leading-tight ${respaldo.length > 0 ? "max-[480px]:basis-full max-[480px]:text-center" : ""}`}>
          <span className="font-semibold">¿Hay riesgo para la vida ahora?</span>{" "}
          <span>Puente no reemplaza a la línea de emergencias.</span>
          {conNota && esPortada && (
            <span>
              {" "}
              {numero} <NotaNumeroDeColombia sinEnlace />
            </span>
          )}
        </p>
        <a
          href={`tel:${numero}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-sobre-emergencia px-4 text-sm font-bold max-[480px]:px-3 text-emergencia-profundo hover:opacity-90"
        >
          <Icono nombre="telefono" tamano={16} />
          Llama al {numero}
        </a>
        {respaldo.map((otro) => (
          <a
            key={otro}
            href={`tel:${otro}`}
            aria-label={`o al ${otro}`}
            className="-ml-1 inline-flex min-h-11 shrink-0 items-center rounded-full border-2 border-sobre-emergencia px-3 text-sm font-bold hover:opacity-90 sm:-ml-2"
          >
            o al {otro}
          </a>
        ))}
      </div>
      {/* Línea aparte y DESPUÉS del botón: la llamada sigue siendo lo primero que se toca. */}
      {conNota && !esPortada && (
        <p className="mx-auto max-w-5xl text-center text-xs">
          {numero} <NotaNumeroDeColombia />
        </p>
      )}
    </div>
  );
}

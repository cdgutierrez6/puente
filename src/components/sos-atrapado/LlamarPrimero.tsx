import { Icono, clasesBoton } from "@/components/ui";
import type { NumerosParaMostrar } from "@/content/emergencia";

/**
 * Llamada de las pantallas del modo atrapado. Es lo PRIMERO que se puede enfocar (invariante
 * DNH-A1) y son enlaces `tel:` reales, sin JavaScript: tienen que servir con señal mala.
 *
 * El botón principal mide al menos 80 px: manos temblorosas, guantes o polvo (13, T10.10).
 * El número sale SIEMPRE del registro de emergencias; aquí no se escribe ninguno.
 */
const CLASE_ALTA = "min-h-[80px]! text-xl";

function BotonLlamar({ numero, principal }: { numero: string; principal: boolean }) {
  return (
    <a
      href={`tel:${numero}`}
      className={`${clasesBoton(principal ? "emergencia" : "secundario", "grande", true)} ${principal ? CLASE_ALTA : ""}`}
    >
      <Icono nombre="telefono" />
      <span>Llamar al {numero}</span>
    </a>
  );
}

export function LlamarPrimero({ numeros, ayuda }: { numeros: NumerosParaMostrar; ayuda?: string }) {
  const botones =
    numeros.estado === "sin-certeza" ? (
      <>
        {numeros.respaldoGlobal.map((n, i) => (
          <BotonLlamar key={n} numero={n} principal={i === 0} />
        ))}
        <p className="text-base">{numeros.aviso}</p>
      </>
    ) : (
      <>
        <BotonLlamar numero={numeros.registro.numeroPrincipal} principal />
        {numeros.estado === "sin-curar" && (
          <>
            <p className="text-base">{numeros.aviso}</p>
            {numeros.respaldoGlobal.map((n) => (
              <BotonLlamar key={n} numero={n} principal={false} />
            ))}
          </>
        )}
      </>
    );
  return (
    <div className="space-y-3">
      {botones}
      {ayuda && <p className="text-base">{ayuda}</p>}
    </div>
  );
}

import { Boton } from "@/components/ui";
import type { NumerosParaMostrar } from "@/content/emergencia";

/**
 * Bloque de llamada de /sos. Es lo PRIMERO que se puede enfocar y tocar en la página.
 * Son enlaces `tel:` reales (no botones con JavaScript): tienen que funcionar sin JS y con mala señal.
 *
 * Qué muestra depende de cuánta certeza hay sobre el número del lugar (T5.1):
 *  - confirmado: el número local, solo.
 *  - sin-curar: el número local con su aviso y los de respaldo.
 *  - sin-certeza: no se inventa un número local; se ofrecen 112 y 911 con su aviso.
 */
export function LineaEmergencia({ numeros }: { numeros: NumerosParaMostrar }) {
  if (numeros.estado === "sin-certeza") {
    return (
      <div className="space-y-3">
        {numeros.respaldoGlobal.map((n) => (
          <BotonLlamar key={n} numero={n} />
        ))}
        <p className="text-base">{numeros.aviso}</p>
      </div>
    );
  }

  const { registro } = numeros;
  const otras = registro.servicios.filter((s) => s.numero !== registro.numeroPrincipal);
  return (
    <div className="space-y-3">
      <BotonLlamar numero={registro.numeroPrincipal} />
      {numeros.estado === "sin-curar" && (
        <>
          <p className="text-base">{numeros.aviso}</p>
          {numeros.respaldoGlobal.map((n) => (
            <BotonLlamar key={n} numero={n} secundario />
          ))}
        </>
      )}
      {otras.length > 0 && (
        <ul className="space-y-1 text-base">
          {otras.map((s) => (
            <li key={s.numero}>
              <a className="inline-flex min-h-11 items-center underline underline-offset-2" href={`tel:${s.numero}`}>
                {s.etiqueta}: llamar al {s.numero}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** El rojo de emergencia es de la llamada principal; los números de respaldo van en secundario. */
function BotonLlamar({ numero, secundario = false }: { numero: string; secundario?: boolean }) {
  return (
    <Boton
      href={`tel:${numero}`}
      variante={secundario ? "secundario" : "emergencia"}
      tamano="grande"
      anchoCompleto
      icono="telefono"
    >
      Llamar al {numero}
    </Boton>
  );
}

import type { Metadata } from "next";
import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { AbrirSeguimiento } from "@/components/seguimiento/AbrirSeguimiento";
import EnlaceConPais from "@/components/shell-v2/EnlaceConPais";
import { ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "@/core/demo/caso-ejemplo";
import { esModoDemo } from "@/lib/modo";

// Los mismos invariantes que /seguimiento/<token>: sin indexar y sin Referer (los cubre un test).
export const metadata: Metadata = {
  title: "Volver a tu caso · Puente",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** /seguimiento sin código: en vez de un 404, el sitio donde pegarlo. No consulta ningún caso. */
export default function EntradaSeguimientoPage() {
  return (
    <main id="contenido" className="mx-auto max-w-md px-5 py-8">
      <h1 className="text-2xl font-bold">Volver a tu caso</h1>
      <p className="mt-1 text-base">
        Al enviar una solicitud recibes un enlace privado. Pégalo aquí para ver cómo va.
      </p>
      <AbrirSeguimiento />
      {esModoDemo() && (
        <p className="mt-2">
          <EnlaceConPais href={RUTA_CASO_EJEMPLO} prefetch={false} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
            {ENLACE_CASO_EJEMPLO}
          </EnlaceConPais>
        </p>
      )}
      <p className="mt-6 text-sm">
        Si no tienes el enlace y necesitas ayuda,{" "}
        <EnlaceConPais href="/solicitar" className="font-semibold underline underline-offset-2">
          haz una solicitud
        </EnlaceConPais>
        . Si el peligro es ahora, llama al <EnlaceEmergenciaDelLugar className="font-semibold underline" />.
      </p>
    </main>
  );
}

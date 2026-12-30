import { comoFunciona, respuestaDirecta } from "@/content/inicio";
import { esModoDemo } from "@/lib/modo";
import { ICONOS_DE_PASO } from "./dibujos";
import { TITULO_SECCION } from "./estilos";
import { ImagenIlustrativa } from "./ImagenIlustrativa";
import { ILUSTRACIONES } from "./imagenes";
import { DETALLE, ResumenDetalle } from "./ResumenDetalle";

/** Tres pasos a la vista, su detalle plegado y, completo, el bloque «Qué es Puente» (para buscadores). */
export function ComoFunciona() {
  const sinDatos = esModoDemo();
  const pasos = comoFunciona(sinDatos);
  return (
    <section aria-labelledby="como-funciona" className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:items-center lg:gap-14">
      <div>
        <h2 id="como-funciona" className={TITULO_SECCION}>
          Cómo funciona
        </h2>
        <ol className="m-0 mt-4 list-none space-y-4 p-0">
          {pasos.map((paso, i) => (
            <li key={paso.titulo} className="flex items-center gap-4">
              {ICONOS_DE_PASO[i]}
              <h3 className="font-display text-lg font-bold">
                {i + 1}. {paso.titulo}
              </h3>
            </li>
          ))}
        </ol>
        <details className={`${DETALLE} mt-3`}>
          <ResumenDetalle>Ver detalle de los tres pasos</ResumenDetalle>
          <dl className="mt-2 space-y-3">
            {pasos.map((paso) => (
              <div key={paso.titulo}>
                <dt className="font-bold">{paso.titulo}</dt>
                <dd className="m-0 text-tinta-suave-2">{paso.descripcion}</dd>
              </div>
            ))}
          </dl>
        </details>
        <h2 className="font-display mt-6 text-lg font-bold">Qué es Puente</h2>
        <p className="mt-2 leading-relaxed">{respuestaDirecta(sinDatos)}</p>
      </div>
      {/* Después en el DOM para que el lector de pantalla llegue primero al título; en escritorio va a la izquierda. */}
      <ImagenIlustrativa imagen={ILUSTRACIONES.acopio} className="lg:order-first" sizes="(min-width: 1024px) 460px, calc(100vw - 2rem)" />
    </section>
  );
}

import { COMO_FUNCIONA, RESPUESTA_DIRECTA } from "@/content/inicio";
import { ICONOS_DE_PASO } from "./dibujos";
import { RESUMEN_DETALLE, TITULO_SECCION } from "./estilos";
import { ImagenIlustrativa } from "./ImagenIlustrativa";
import { ILUSTRACIONES } from "./imagenes";

/** Tres pasos a la vista, su detalle plegado y, completo, el bloque «Qué es Puente» (para buscadores). */
export function ComoFunciona() {
  return (
    <section aria-labelledby="como-funciona" className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:items-center lg:gap-14">
      <ImagenIlustrativa imagen={ILUSTRACIONES.acopio} className="max-lg:order-last" sizes="(min-width: 1024px) 460px, calc(100vw - 2rem)" />
      <div>
        <h2 id="como-funciona" className={TITULO_SECCION}>
          Cómo funciona
        </h2>
        <ol className="m-0 mt-4 list-none space-y-4 p-0">
          {COMO_FUNCIONA.map((paso, i) => (
            <li key={paso.titulo} className="flex items-center gap-4">
              {ICONOS_DE_PASO[i]}
              <h3 className="font-display text-lg font-bold">
                {i + 1}. {paso.titulo}
              </h3>
            </li>
          ))}
        </ol>
        <details className="mt-3">
          <summary className={RESUMEN_DETALLE}>Ver detalle de los tres pasos</summary>
          <dl className="mt-2 space-y-3">
            {COMO_FUNCIONA.map((paso) => (
              <div key={paso.titulo}>
                <dt className="font-bold">{paso.titulo}</dt>
                <dd className="m-0 text-tinta-suave-2">{paso.descripcion}</dd>
              </div>
            ))}
          </dl>
        </details>
        <h3 className="font-display mt-6 text-lg font-bold">Qué es Puente</h3>
        <p className="mt-2 leading-relaxed">{RESPUESTA_DIRECTA}</p>
      </div>
    </section>
  );
}

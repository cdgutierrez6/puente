import { ALTO_INTRINSECO, ANCHO_INTRINSECO, ANCHOS, ROTULO_IA, rutaDeImagen, type Ilustracion } from "./imagenes";

/**
 * Ilustración con su rótulo de IA, inseparables: no hay forma de pintar la imagen sin decir qué es.
 * `<picture>` con variantes ya generadas (AVIF y WebP): sin optimizador en tiempo de ejecución.
 */
export function ImagenIlustrativa({
  imagen,
  sizes,
  prioritaria = false,
  className,
  claseImagen = "",
  anchoMaximoTelefono,
}: {
  imagen: Ilustracion;
  sizes: string;
  /** Solo la del héroe: carga inmediata y con prioridad. Las demás, perezosas. */
  prioritaria?: boolean;
  className?: string;
  /** Clases extra del `<img>` (p. ej. recorte en móvil): se recorta con CSS, se descarga el mismo archivo. */
  claseImagen?: string;
  /** Tope de la variante en el teléfono (< sm): una pantalla 3x no baja el archivo grande por datos móviles. */
  anchoMaximoTelefono?: (typeof ANCHOS)[number];
}) {
  const srcSet = (formato: "avif" | "webp", tope = Infinity) =>
    ANCHOS.filter((a) => a <= tope)
      .map((a) => `${rutaDeImagen(imagen.nombre, a, formato)} ${a}w`)
      .join(", ");
  return (
    <figure className={className}>
      <picture>
        {anchoMaximoTelefono &&
          (["avif", "webp"] as const).map((formato) => (
            <source key={formato} media="(max-width: 639.98px)" type={`image/${formato}`} srcSet={srcSet(formato, anchoMaximoTelefono)} sizes={sizes} />
          ))}
        <source type="image/avif" srcSet={srcSet("avif")} sizes={sizes} />
        <source type="image/webp" srcSet={srcSet("webp")} sizes={sizes} />
        <img
          src={rutaDeImagen(imagen.nombre, 800, "webp")}
          alt={imagen.alt}
          width={ANCHO_INTRINSECO}
          height={ALTO_INTRINSECO}
          loading={prioritaria ? "eager" : "lazy"}
          fetchPriority={prioritaria ? "high" : undefined}
          decoding="async"
          className={`h-auto w-full rounded-2xl border border-linea-suave shadow-elev-3 ${claseImagen}`}
        />
      </picture>
      <figcaption className="mt-2 text-sm text-tinta-suave-2">{ROTULO_IA}</figcaption>
    </figure>
  );
}

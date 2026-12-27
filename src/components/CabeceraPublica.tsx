import Link from "@/components/shell-v2/EnlaceConPais";
import { NOMBRE_SITIO } from "@/lib/sitio";

/**
 * Cabecera mínima de las superficies públicas: el nombre del sitio como enlace a Inicio.
 * Sin esto, quien llega por un enlace directo (p. ej. /seguimiento/<token> o /mapa) no tiene
 * cómo volver a la portada salvo el botón Atrás.
 *
 * A propósito NO lleva más enlaces de navegación: el espacio vertical en un celular es escaso
 * (ya hay tres bandas de aviso encima) y los destinos útiles ya están en la portada y el footer.
 * Una sola fila de 44 px, que además es el área táctil mínima.
 */
export function CabeceraPublica() {
  return (
    <header className="border-b border-gray-200 bg-white pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="mx-auto flex max-w-5xl items-center">
        <Link
          href="/"
          aria-label={`${NOMBRE_SITIO}: ir al inicio`}
          className="inline-flex min-h-11 items-center text-base font-extrabold tracking-tight text-marca"
        >
          {NOMBRE_SITIO}
        </Link>
      </div>
    </header>
  );
}

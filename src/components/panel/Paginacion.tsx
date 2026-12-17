import Link from "next/link";
import { BOTON } from "./estilos";
import { hrefCasos, paginasTotales, TAMANO_PAGINA, type FiltrosCasos } from "./filtros";

/** "Anterior / Página X de Y / Siguiente". Enlaces reales: funcionan sin JS y se pueden compartir. */
export function Paginacion({ filtros, total }: { filtros: FiltrosCasos; total: number }) {
  const ultima = paginasTotales(total);
  if (ultima <= 1) return null;

  const pagina = Math.min(filtros.pagina, ultima);
  const inicio = (pagina - 1) * TAMANO_PAGINA + 1;
  const fin = Math.min(pagina * TAMANO_PAGINA, total);

  return (
    <nav aria-label="Paginación de casos" className="mt-6 flex items-center justify-between gap-3">
      {pagina > 1 ? (
        <Link href={hrefCasos({ ...filtros, pagina: pagina - 1 })} rel="prev" className={BOTON.secundario}>
          ← Anterior
        </Link>
      ) : (
        <span aria-hidden="true" className="min-w-24" />
      )}
      <p className="text-center text-sm text-gray-700">
        Casos {inicio}–{fin} de {total}
        <span className="block text-xs text-gray-500">
          Página {pagina} de {ultima}
        </span>
      </p>
      {pagina < ultima ? (
        <Link href={hrefCasos({ ...filtros, pagina: pagina + 1 })} rel="next" className={BOTON.secundario}>
          Siguiente →
        </Link>
      ) : (
        <span aria-hidden="true" className="min-w-24" />
      )}
    </nav>
  );
}

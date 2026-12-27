import Link from "@/components/shell-v2/EnlaceConPais";
import { versionDesplegada } from "@/lib/version";
import { URL_CONTRIBUIR, URL_REPOSITORIO } from "@/content/enlaces-codigo";

/** Pie de página con acceso a la información humanista + aviso de privacidad. */
export function Footer() {
  const version = versionDesplegada();
  return (
    <footer className="mt-10 border-t px-6 py-6 text-sm text-[var(--color-tinta-suave-2,#4b5563)]">
      <nav className="flex flex-wrap gap-x-5 font-medium [&>a]:inline-flex [&>a]:min-h-11 [&>a]:items-center">
        <Link href="/recursos" className="hover:underline">Recursos y emergencias</Link>
        <Link href="/seguimiento" className="hover:underline">Volver a tu caso</Link>
        <Link href="/preguntas-frecuentes" className="hover:underline">Preguntas frecuentes</Link>
        <Link href="/ayudar" className="hover:underline">Cómo ayudar</Link>
        <Link href="/confianza" className="hover:underline">Privacidad y confianza</Link>
        {/* AGPL §13: quien usa el programa por la red tiene que poder llegar a su código. */}
        <a href={URL_REPOSITORIO} rel="noopener noreferrer" className="hover:underline">Código fuente (AGPL-3.0)</a>
        <a href={URL_CONTRIBUIR} rel="noopener noreferrer" className="hover:underline">Cómo contribuir</a>
      </nav>
      <p className="mt-4 text-xs text-[var(--color-tinta-suave-2,#6b7280)]">
        Puente coordina ayuda; no reemplaza a la línea de emergencias. Tus datos se usan solo para coordinar
        tu ayuda (Ley 1581 de 2012) y el contacto de las víctimas nunca es público. Datos por zona:
        DANE · SGC · UNGRD.
      </p>
      {version && <p className="mt-2 text-xs">Versión desplegada: {version}</p>}
    </footer>
  );
}

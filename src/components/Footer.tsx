import Link from "next/link";

/** Pie de página con acceso a la información humanista + aviso de privacidad. */
export function Footer() {
  return (
    <footer className="mt-10 border-t px-6 py-6 text-sm text-gray-600">
      <nav className="flex flex-wrap gap-x-5 gap-y-2 font-medium">
        <Link href="/recursos" className="hover:underline">Recursos y emergencias</Link>
        <Link href="/preguntas-frecuentes" className="hover:underline">Preguntas frecuentes</Link>
        <Link href="/ayudar" className="hover:underline">Cómo ayudar</Link>
        <Link href="/confianza" className="hover:underline">Privacidad y confianza</Link>
      </nav>
      <p className="mt-4 text-xs text-gray-500">
        Puente coordina ayuda; no reemplaza a la Línea 123. Tus datos se usan solo para coordinar
        tu ayuda (Ley 1581 de 2012) y el contacto de las víctimas nunca es público. Datos por zona:
        DANE · SGC · UNGRD.
      </p>
    </footer>
  );
}

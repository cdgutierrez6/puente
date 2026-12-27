import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { FRASE_AYUDAR_NUNCA_PIDE_DINERO } from "@/content/apoyo";

export const metadata: Metadata = {
  title: "Cómo ayudar · Puente",
  description: "Voluntarios, colectivos y donantes: cómo aportar de forma segura y sin estorbar.",
};

export default function AyudarPage() {
  return (
    <main id="contenido" className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-bold">Cómo ayudar</h1>
      <p className="mt-2 text-gray-700">
        Gracias por querer aportar. La ayuda mejor coordinada llega más lejos y no estorba a los
        equipos. Así puedes sumar de forma segura.
      </p>

      <section className="mt-8 space-y-6">
        <div className="rounded-xl border p-5">
          <h2 className="text-lg font-bold">Soy voluntario o colectivo</h2>
          <p className="mt-2 text-sm text-gray-700">
            Coordina desde el panel: usa «Tomar caso» para encargarte de una solicitud y comunícate por los canales indicados.
            No te presentes por tu cuenta a zonas de colapso ni intentes rescates sin entrenamiento —
            coordina siempre con Defensa Civil, Bomberos o Cruz Roja.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/ayudar/registro" className="inline-flex min-h-12 items-center rounded-lg bg-gray-900 px-5 font-semibold text-white">
              Registrar mi organización
            </Link>
            <Link href="/ingresar" className="inline-flex min-h-12 items-center rounded-lg border px-5 font-semibold">
              Ya tengo cuenta
            </Link>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Tu registro queda pendiente de aprobación por un coordinador antes de poder tomar
            casos y ver contactos (así protegemos a las víctimas). La revisión es manual y no
            podemos garantizar un plazo.
          </p>
        </div>

        <div className="rounded-xl border p-5">
          <h2 className="text-lg font-bold">Quiero donar</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
            <li>Canaliza tu aporte por organizaciones oficiales (Cruz Roja, entidades coordinadas por la UNGRD) o los puntos de acopio que anuncien las autoridades locales.</li>
            <li>El dinero y las necesidades verificadas suelen ser más útiles que la ropa usada o los alimentos perecederos enviados sin pedir.</li>
            <li>Por favor <strong>NO envíes</strong> ropa usada, medicamentos vencidos ni comida que se dañe: generan más trabajo del que resuelven.</li>
          </ul>
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            ⚠️ {FRASE_AYUDAR_NUNCA_PIDE_DINERO}{" "}
            <Link href="/apoyar" className="font-semibold underline underline-offset-2">
              Ver cómo apoyar el software.
            </Link>{" "}
            Desconfía de quien cobre por “buscar a alguien” o pida transferencias a nombre de la
            plataforma.
          </p>
        </div>

        <div className="rounded-xl border p-5">
          <h2 className="text-lg font-bold">Busco a un familiar</h2>
          <p className="mt-2 text-sm text-gray-700">
            Para adultos, comunícate con la <strong>Cruz Roja (132)</strong> — Restablecimiento del
            Contacto entre Familiares. Si es un niño, niña o adolescente, reporta al{" "}
            <strong>ICBF (141)</strong>. Puente <strong>nunca</strong> publica listas ni fotos de
            personas.
          </p>
        </div>
      </section>
    </main>
  );
}

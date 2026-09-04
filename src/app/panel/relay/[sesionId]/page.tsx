import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { servicioRelay } from "@/lib/relay";
import { RelayComposer } from "@/components/RelayComposer";

export const dynamic = "force-dynamic";

/** Hilo de relay MEDIADO visto por la ORG: lee/escribe sin ver nunca el teléfono de la víctima. */
export default async function HiloRelayOrgPage({ params }: { params: Promise<{ sesionId: string }> }) {
  const { sesionId } = await params;
  const session = await auth();
  if (!session?.user?.id || session.user.rol === "PUBLICO") redirect("/ingresar");

  const res = await servicioRelay.listarMensajesOrg({
    sesionId,
    usuario: { id: session.user.id, rol: session.user.rol, organizacionId: session.user.organizacionId },
  });
  if (!res.ok) {
    // Ownership/inexistencia → fuera sin revelar nada. Cualquier motivo de NO-vigencia (reclamo cerrado,
    // org revocada, consentimiento retirado o sesión expirada) → el hilo existe pero ya no está activo:
    // se muestra un aviso, no un redirect mudo.
    if (res.motivo === "NO_AUTORIZADO" || res.motivo === "SIN_SESION") redirect("/panel");
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-xl border p-6 text-sm text-gray-700">
          <h1 className="text-lg font-bold">Conversación no disponible</h1>
          <p className="mt-2">
            Esta conversación ya no está activa (el caso se cerró, se retiró el consentimiento o tu
            organización dejó de estar habilitada).
          </p>
          <Link href="/panel" className="mt-4 inline-block rounded border px-3 py-1.5 font-medium">
            ← Volver al panel
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-lg font-bold">Contacto con la persona</h1>
          <p className="text-xs text-gray-500">
            Mensajes a través de Puente — no ves ni compartes números de teléfono.
          </p>
        </div>
        <Link href="/panel" className="rounded border px-3 py-1.5 text-sm font-medium">
          ← Panel
        </Link>
      </header>

      <ul className="mt-4 flex-1 space-y-2">
        {res.mensajes.map((m) => {
          const mio = m.emisor === "ORG";
          return (
            <li key={m.id} className={`flex ${mio ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mio ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.cuerpo}</p>
                <p className={`mt-1 text-[10px] ${mio ? "text-gray-300" : "text-gray-500"}`}>
                  {m.emisor === "ORG" ? "Tú" : m.emisor === "VICTIMA" ? "La persona" : "Sistema"}
                  {m.estadoEntrega === "FALLIDO" ? " · no entregado" : ""}
                </p>
              </div>
            </li>
          );
        })}
        {res.mensajes.length === 0 && (
          <li className="rounded-lg border border-dashed p-4 text-center text-sm text-gray-500">
            Aún no hay mensajes. Escribe el primero para coordinar la ayuda.
          </li>
        )}
      </ul>

      <RelayComposer endpoint={`/api/panel/relay/${sesionId}`} />
    </main>
  );
}

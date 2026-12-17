/**
 * Qué pasa después de registrarse y quién decide. Una sola fuente de verdad para el texto: se
 * muestra ANTES de enviar (paso 3) y DESPUÉS (pantalla de éxito) y debe decir lo mismo.
 *
 * Do-no-harm: NO promete plazo. Prometer "en 24 horas" en una emergencia y no cumplirlo deja a
 * una organización esperando en lugar de buscar otro canal. Se dice lo que sí sabemos.
 */
export function ExpectativaAprobacion({ titulo = "Qué pasa después de enviar" }: { titulo?: string }) {
  return (
    <section aria-labelledby="expectativa-titulo" className="rounded-tarjeta border border-gray-300 bg-gray-50 p-4 text-sm text-gray-800">
      <h3 id="expectativa-titulo" className="font-bold">
        {titulo}
      </h3>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>Tu organización queda como <strong>pendiente</strong>.</li>
        <li>
          Una persona del equipo coordinador de Puente la revisa a mano. <strong>No hay un plazo
          garantizado</strong>: depende de cuántas solicitudes haya y de la emergencia en curso.
        </li>
        <li>
          Hasta que sea aprobada <strong>no podrás tomar casos («Tomar caso») ni ver datos de contacto</strong>.
          Así protegemos a las víctimas.
        </li>
        <li>Si te aprueban, ingresas al panel con el correo y la contraseña que acabas de crear.</li>
      </ol>
      <p className="mt-3 text-xs text-gray-600">
        Si tu ayuda es urgente, no esperes la aprobación: coordina ya con Defensa Civil, Bomberos o
        Cruz Roja.
      </p>
    </section>
  );
}

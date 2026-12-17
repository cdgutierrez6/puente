import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { sesionVigente } from "@/lib/usuario-vigente";
import { puedeEntrarAlPanel } from "@/app/panel/roles";
import { esModoDemo } from "@/lib/modo";
import { BOTON, CAMPO } from "@/components/panel/estilos";
import { EntrarComoDemo } from "@/components/panel/EntrarComoDemo";

/**
 * Ingreso de coordinadores / organizaciones. Server action que llama a Auth.js.
 * En éxito, signIn lanza un redirect (a /panel); en fallo lanza AuthError → volvemos con error.
 */
export default async function IngresarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirigir?: string }>;
}) {
  const sp = await searchParams;
  const destino = sp.redirigir && sp.redirigir.startsWith("/panel") ? sp.redirigir : "/panel";

  // Quien ya tiene sesión vigente no necesita el formulario: va a donde iba (o a /panel). Se pregunta
  // a la BD (sesionVigente) y no al JWT: una cuenta suspendida conserva un token firmado, y
  // redirigirla a /panel solo provocaría el rebote /panel -> /ingresar en bucle.
  const sesion = await sesionVigente();
  if (sesion && puedeEntrarAlPanel(sesion.rol)) redirect(destino);

  async function ingresar(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: destino,
      });
    } catch (err) {
      if (err instanceof AuthError) redirect("/ingresar?error=1");
      throw err; // deja pasar el redirect de éxito
    }
  }

  // flex-1 y no min-h-screen: las bandas de arriba (demo, 123) ya ocupan alto y con min-h-screen
  // la página siempre desbordaría la ventana. El body del layout raíz es flex-col.
  return (
    <main id="contenido" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-8">
      <h1 className="text-2xl font-bold">Ingresar</h1>
      <p className="mt-1 text-sm text-gray-600">Panel de coordinación de Puente.</p>

      {sp.error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Credenciales incorrectas.
        </p>
      )}

      <form action={ingresar} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className={CAMPO}
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={CAMPO}
          />
        </div>
        <button type="submit" className={`${BOTON.primario} w-full`}>
          Entrar
        </button>
      </form>

      {esModoDemo() && <EntrarComoDemo />}
    </main>
  );
}

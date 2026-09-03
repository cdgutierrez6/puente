import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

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

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Ingresar</h1>
      <p className="mt-1 text-sm text-gray-500">Panel de coordinación de Puente.</p>

      {sp.error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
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
            className="mt-1 w-full rounded-lg border border-gray-300 p-3"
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
            className="mt-1 w-full rounded-lg border border-gray-300 p-3"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-gray-900 p-3 font-semibold text-white"
        >
          Entrar
        </button>
      </form>
    </main>
  );
}

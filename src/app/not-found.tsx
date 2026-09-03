import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="mt-2 text-gray-700">La página que buscas no existe o cambió de lugar.</p>
      <Link href="/" className="mt-6 rounded-lg bg-red-600 px-5 py-3 font-semibold text-white">
        Ir al inicio
      </Link>
    </main>
  );
}

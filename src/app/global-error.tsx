"use client";

import { useEffect } from "react";

/**
 * Último recurso: se renderiza SIN el layout raíz (que es lo que falló), por eso trae su propio
 * <html>/<body> y estilos EN LÍNEA — ni globals.css ni Tailwind están disponibles aquí. Debe
 * seguir dando el 123: es el contenido que no puede desaparecer aunque todo lo demás caiga.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error.digest ?? "sin-digest");
  }, [error]);

  return (
    <html lang="es-CO">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
          color: "#0a0a0a",
          background: "#ffffff",
        }}
      >
        <main style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>Algo salió mal</h1>
          <p style={{ color: "#374151", lineHeight: 1.5 }}>
            Puente tuvo un error inesperado. Puedes intentar de nuevo; si persiste, vuelve más tarde.
          </p>
          <p
            role="alert"
            style={{ background: "#b91c1c", color: "#fff", padding: "12px 16px", borderRadius: 12, fontWeight: 600 }}
          >
            ¿Riesgo para la vida ahora?{" "}
            <a href="tel:123" style={{ color: "#fff", textDecoration: "underline" }}>
              Llama al 123 en Colombia
            </a>
            .
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: 8,
              padding: "12px 20px",
              minHeight: 44,
              borderRadius: 12,
              border: 0,
              background: "#111827",
              color: "#fff",
              fontSize: 16,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
          {error.digest && (
            <p style={{ fontSize: 12, color: "#4b5563" }}>Código de error: {error.digest}</p>
          )}
        </main>
      </body>
    </html>
  );
}

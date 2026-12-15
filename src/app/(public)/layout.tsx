import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";
import { Footer } from "@/components/Footer";

/**
 * Las páginas informativas son ESTÁTICAS (ISR). Solo la capa de BD del aviso de simulacro es
 * dinámica, y está cacheada 60 s (ver SimulacroBanner): `revalidate` hace que cada página se
 * regenere como máximo una vez por minuto, sin renderizar por petición como hacía force-dynamic.
 *
 * Las páginas que dependen de la petición (p. ej. con cookies o searchParams) pasan a dinámicas
 * por sí solas; no hace falta forzarlo aquí.
 */
export const revalidate = 60;

/** Envuelve las superficies PÚBLICAS con las bandas de seguridad y el footer. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BandasPublicas />
      {children}
      <Footer />
    </>
  );
}

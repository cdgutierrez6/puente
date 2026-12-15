import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Geist, Geist_Mono } from "next/font/google";
import { DemoBanner } from "@/components/DemoBanner";
import {
  COLOR_MARCA,
  DESCRIPCION_SITIO,
  NOMBRE_SITIO,
  debeIndexarse,
  urlSitio,
} from "@/lib/sitio";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const TITULO_POR_DEFECTO = "Puente — coordinación de ayuda ante desastres";

export function generateMetadata(): Metadata {
  const indexable = debeIndexarse();
  return {
    metadataBase: urlSitio(),
    title: TITULO_POR_DEFECTO,
    description: DESCRIPCION_SITIO,
    applicationName: NOMBRE_SITIO,
    // "./" = canonical autorreferente de CADA página (se resuelve contra metadataBase).
    alternates: { canonical: "./" },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: NOMBRE_SITIO,
      title: TITULO_POR_DEFECTO,
      description: DESCRIPCION_SITIO,
    },
    twitter: { card: "summary_large_image", title: TITULO_POR_DEFECTO, description: DESCRIPCION_SITIO },
    icons: {
      icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
    // En demo: noindex por META (no por robots.txt; ver debeIndexarse en lib/sitio.ts).
    robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Pinta bajo la muesca y la barra de gestos; el contenido respeta env(safe-area-inset-*).
  viewportFit: "cover",
  themeColor: COLOR_MARCA,
};

/**
 * TODA la app se renderiza por petición (no se prerenderiza HTML). Motivo: la CSP lleva un nonce
 * nuevo por petición (src/proxy.ts) y Next solo puede estamparlo en los <script> de páginas
 * renderizadas por petición; en HTML prerenderizado los scripts no llevan nonce y con
 * 'strict-dynamic' quedarían bloqueados al pasar la CSP a enforce. `connection()` marca la
 * ruta como dinámica desde el layout raíz, así que ninguna página nueva puede olvidarlo.
 * Efecto añadido: `next build` ya no ejecuta páginas ni toca la BD. El coste (SSR por visita)
 * es bajo: la única lectura de BD de las páginas públicas está cacheada 60 s (SimulacroBanner).
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  return (
    <html
      lang="es-CO"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <DemoBanner />
        {children}
      </body>
    </html>
  );
}

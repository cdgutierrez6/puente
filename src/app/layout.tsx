import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Geist, Geist_Mono, Lexend, Source_Sans_3 } from "next/font/google";
import { RegistrarApp } from "@/components/app-instalada/RegistrarApp";
import { PanelVoz } from "@/components/app-instalada/voz/PanelVoz";
import { DemoBanner } from "@/components/DemoBanner";
import { EnlaceSaltar } from "@/components/EnlaceSaltar";
import { ConservarPais } from "@/components/shell-v2/ConservarPais";
import { ATRIBUTO_UI, esUiV2 } from "@/lib/ui-version";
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

// Tipografía v2 (PUENTE_UI=v2). preload:false => v1 no descarga ningún byte: solo se piden al usarse.
const lexend = Lexend({ variable: "--font-lexend", subsets: ["latin"], preload: false });

const sourceSans = Source_Sans_3({ variable: "--font-source", subsets: ["latin"], preload: false });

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
 * Interfaz v2 (PUENTE_UI=v2) y Apariencia. v1 es el valor por defecto y NO lleva atributos
 * nuevos en <html>: así el CSS v2 de globals.css (todo bajo html[data-ui="v2"]) no puede
 * afectarla. La bandera se lee vía `lib/ui-version` (que la valida `env.ts`): un valor
 * desconocido de PUENTE_UI falla al arrancar en vez de servir la interfaz equivocada.
 *
 * La cookie de Apariencia (claro | oscuro | alto | auto) se lee en el servidor para pintar el
 * tema sin parpadeo y sin script en línea (CSP con nonce). Solo se lee en v2: en v1 no se llama
 * a cookies(), de modo que nada cambia para la ruta actual.
 * NOTA: el nombre de la cookie y el selector que la escribe pertenecen al shell v2 (T1.3); aquí
 * solo se consume. Si T1.3 elige otro nombre, se cambia esta constante y nada más.
 */
const COOKIE_APARIENCIA = "puente_apariencia";

async function atributosInterfaz(): Promise<Record<string, string>> {
  if (!esUiV2()) return {};
  const elegido = (await cookies()).get(COOKIE_APARIENCIA)?.value;
  const v2 = { [ATRIBUTO_UI]: "v2" };
  // Por defecto CLARO (pleno sol): es el tema que no necesita ningún atributo extra.
  if (elegido === "oscuro") return { ...v2, "data-tema": "oscuro" };
  if (elegido === "alto") return { ...v2, "data-contraste": "alto" };
  if (elegido === "auto") return { ...v2, "data-apariencia": "auto" };
  return v2;
}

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
  const atributos = await atributosInterfaz();
  return (
    <html
      lang="es-CO"
      {...atributos}
      className={`${geistSans.variable} ${geistMono.variable} ${lexend.variable} ${sourceSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ConservarPais />
        <RegistrarApp />
        {/* Va ANTES del aviso de demo: ese aviso tiene enlaces y, si el skip link viniera después, el
            primer Tab caería en ellos (WCAG 2.4.1/2.4.3). Es el ÚNICO "Saltar al contenido" del sitio. */}
        <EnlaceSaltar />
        <DemoBanner />
        <PanelVoz />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { notFound } from "next/navigation";
import { AvisoGuiaSinFirma } from "@/components/guias/AvisoGuiaSinFirma";
import { GuiaAmenaza } from "@/components/guias/GuiaAmenaza";
import { SelectorRegionTsunami, regionValida } from "@/components/guias/SelectorRegionTsunami";
import { armarGuiaDeAmenaza } from "@/components/guias/armar-guia";
import { amenazaDeSlug, NOMBRE_DE_AMENAZA } from "@/components/guias/amenazas-visibles";

type Props = {
  params: Promise<{ amenaza: string }>;
  searchParams: Promise<{ region?: string | string[] }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const id = amenazaDeSlug((await params).amenaza);
  if (!id) return { title: "Guía no encontrada · Puente", robots: { index: false, follow: false } };
  return {
    // Consejos aún en BORRADOR sin firma de experto: fuera del buscador hasta publicarse.
    robots: { index: false, follow: false },
    title: `${NOMBRE_DE_AMENAZA[id]}: guía de seguridad · Puente`,
    description: `Qué hacer antes, durante y después: ${NOMBRE_DE_AMENAZA[id].toLowerCase()}. Solo consejos revisados y con fuente oficial.`,
  };
}

export default async function GuiaPorAmenazaPage({ params, searchParams }: Props) {
  const id = amenazaDeSlug((await params).amenaza);
  if (!id) notFound();

  const { region: regionCruda } = await searchParams;
  const region = regionValida(Array.isArray(regionCruda) ? regionCruda[0] : regionCruda);
  const esTsunami = id === "TSUNAMI";

  // Puente atiende Colombia: el país del evento es CO. El idioma es es-CO.
  const guia = armarGuiaDeAmenaza(id, {
    pais: "CO",
    region,
    idioma: "es",
    hoy: new Date().toISOString().slice(0, 10),
  });

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <p className="text-sm">
        <Link href="/recursos" className="inline-flex min-h-11 items-center underline underline-offset-2">
          Volver a recursos
        </Link>
      </p>
      <h1 className="mt-2 mb-4 text-3xl font-bold text-balance">{NOMBRE_DE_AMENAZA[id]}</h1>
      <GuiaAmenaza guia={guia} />
      {esTsunami ? <SelectorRegionTsunami regionActual={region} /> : null}
      {id === "SISMO" ? (
        <div className="mt-8">
          <p className="text-sm">
            La guía de seguridad ante un sismo que ya estaba en Puente sigue disponible en{" "}
            <Link href="/recursos#guia-sismo" className="font-semibold underline underline-offset-2">
              Recursos
            </Link>
            .
          </p>
          <AvisoGuiaSinFirma />
        </div>
      ) : null}
    </main>
  );
}

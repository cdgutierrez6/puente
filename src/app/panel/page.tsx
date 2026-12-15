import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { log } from "@/lib/log";
import { sesionVigente } from "@/lib/usuario-vigente";
import { puedeOperar, esPrivilegiado } from "@/core/organizaciones/permisos";
import { BandaDemoPanel } from "@/components/panel/BandaDemoPanel";
import { EstadoVacio } from "@/components/panel/EstadoVacio";
import { FormularioFiltros } from "@/components/panel/FiltrosCasos";
import { Paginacion } from "@/components/panel/Paginacion";
import { PanelNav, type EnlacePanel } from "@/components/panel/PanelNav";
import { RegionAnuncios } from "@/components/panel/RegionAnuncios";
import { TarjetaCaso, type AccionesPanel } from "@/components/panel/TarjetaCaso";
import {
  construirWhere,
  hayFiltros,
  hrefCasos,
  leerFiltros,
  ORDEN_CASOS,
  paginasTotales,
  TAMANO_PAGINA,
} from "@/components/panel/filtros";
import {
  verificarCasoConResultado,
  reclamarConResultado,
  liberarConResultado,
  completarConResultado,
  descartarConResultado,
  enProgresoConResultado,
  salirAccion,
} from "./acciones";

/** Las variantes `*ConResultado` devuelven el error en vez de lanzarlo: así llega a la región aria-live. */
const ACCIONES: AccionesPanel = {
  verificar: verificarCasoConResultado,
  reclamar: reclamarConResultado,
  enProgreso: enProgresoConResultado,
  completar: completarConResultado,
  liberar: liberarConResultado,
  descartar: descartarConResultado,
};

const ENLACES_BASE: EnlacePanel[] = [
  { href: "/panel", etiqueta: "Casos" },
  { href: "/panel/tablero", etiqueta: "Tablero" },
  { href: "/panel/zonas", etiqueta: "Zonas" },
  { href: "/mapa", etiqueta: "Mapa" },
];
const ENLACES_COORDINACION: EnlacePanel[] = [
  { href: "/panel/sugerencias", etiqueta: "Sugerencias" },
  { href: "/panel/organizaciones", etiqueta: "Organizaciones" },
];

export default async function PanelPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Rol, organización y suspensión salen de la BD (no del JWT), igual que en las server actions:
  // la UI y el servidor nunca discrepan sobre qué puede hacer el usuario. El email solo se muestra.
  const [usuario, session, params] = await Promise.all([sesionVigente(), auth(), searchParams]);
  if (!usuario) redirect("/ingresar");

  const filtros = leerFiltros(params);
  const puedeVerificar = esPrivilegiado(usuario.rol);
  // "Puede operar" vive en core/organizaciones/permisos: la misma fuente que las server actions.
  const puedeReclamar = await puedeOperar(usuario);
  const orgPendiente = usuario.rol === "VOLUNTARIO" && !puedeReclamar;

  const where = construirWhere(filtros, usuario.id);
  let datos: Awaited<ReturnType<typeof cargarCasos>> | null;
  try {
    datos = await cargarCasos(filtros.pagina, where);
  } catch (err) {
    log.error("panel.carga_fallo", { err });
    datos = null;
  }

  // Una página fuera de rango (enlace viejo, filtros que dejaron menos casos) vuelve a la última real.
  if (datos && filtros.pagina > paginasTotales(datos.total)) {
    redirect(hrefCasos({ ...filtros, pagina: paginasTotales(datos.total) }));
  }

  const enlaces = puedeVerificar ? [...ENLACES_BASE, ...ENLACES_COORDINACION] : ENLACES_BASE;
  const permisos = { usuarioId: usuario.id, puedeVerificar, puedeOperar: puedeReclamar };

  return (
    <main id="contenido" className="mx-auto max-w-4xl px-4 py-6">
      <header className="flex flex-col gap-4 border-b border-gray-300 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-bold">Coordinación · Puente</h1>
          {session?.user?.email && <p className="text-sm text-gray-600">{session.user.email}</p>}
        </div>
        <PanelNav enlaces={enlaces} salir={salirAccion} />
      </header>

      <BandaDemoPanel puedeReiniciar={puedeVerificar} />

      {orgPendiente && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          ⏳ Tu organización está <strong>pendiente de aprobación</strong>. Podrás reclamar casos y ver contactos cuando un
          coordinador la apruebe.
        </p>
      )}

      <div className="mt-4">
        <FormularioFiltros filtros={filtros} municipios={datos?.municipios ?? []} />
      </div>

      {datos === null ? (
        <EstadoVacio titulo="No se pudieron cargar los casos" alerta>
          Hubo un problema al leer la información. Tus datos no se perdieron.{" "}
          <a href={hrefCasos(filtros)} className="font-semibold underline">
            Reintentar
          </a>
        </EstadoVacio>
      ) : datos.total === 0 ? (
        hayFiltros(filtros) ? (
          <EstadoVacio titulo="Ningún caso coincide con los filtros">Prueba con otros filtros o quítalos para ver todos los casos abiertos.</EstadoVacio>
        ) : (
          <EstadoVacio titulo="No hay casos abiertos">Cuando llegue una solicitud de ayuda aparecerá aquí, ordenada por prioridad.</EstadoVacio>
        )
      ) : (
        <>
          <p className="mt-4 text-sm text-gray-700" role="status">
            {datos.total} {datos.total === 1 ? "caso" : "casos"}
            {hayFiltros(filtros) ? " con estos filtros" : " abiertos"} · ordenados por prioridad.
          </p>
          <ul className="mt-3 space-y-3">
            {datos.casos.map((caso) => (
              <TarjetaCaso key={caso.id} caso={caso} permisos={permisos} acciones={ACCIONES} />
            ))}
          </ul>
          <Paginacion filtros={filtros} total={datos.total} />
        </>
      )}

      <RegionAnuncios />
    </main>
  );
}

async function cargarCasos(pagina: number, where: ReturnType<typeof construirWhere>) {
  const [total, casos, municipios] = await Promise.all([
    prisma.caso.count({ where }),
    prisma.caso.findMany({
      where,
      orderBy: ORDEN_CASOS,
      take: TAMANO_PAGINA,
      skip: (pagina - 1) * TAMANO_PAGINA,
      include: {
        municipio: { select: { nombre: true } },
        items: {
          orderBy: { creadoEn: "asc" },
          include: { reclamos: { where: { estado: "ACTIVO" }, take: 1, select: { id: true, usuarioId: true } } },
        },
      },
    }),
    // Opciones del filtro: solo municipios con casos abiertos (listar los ~1.100 sería ruido).
    prisma.municipio.findMany({
      where: { casos: { some: { incidente: { fase: { not: "CERRADO" } } } } },
      select: { codDane: true, nombre: true },
      orderBy: { nombre: "asc" },
    }),
  ]);
  return {
    total,
    casos,
    municipios: municipios.map((m) => ({ codigo: m.codDane, nombre: m.nombre })),
  };
}

import type { EstadoItem, EstadoVerificacion, NivelPrioridad } from "@prisma/client";
import { RevelarContacto } from "@/app/panel/RevelarContacto";
import { TERMINOS } from "@/content/glosario";
import { estaDesactualizado } from "@/core/coordinacion/frescura";
import type { ResultadoAccion } from "@/app/panel/acciones";
import { decidirAcciones, type AccionItem } from "./acciones-item";
import { ETIQUETA_ESTADO, etiquetaCategoria } from "./etiquetas";
import { BOTON } from "./estilos";
import { FormularioAccion } from "./FormularioAccion";
import { InsigniaPrioridad } from "./InsigniaPrioridad";
import { MenuAcciones } from "./MenuAcciones";

type AccionServidor = (formData: FormData) => Promise<ResultadoAccion>;

/** Server actions que la tarjeta necesita; las inyecta la página (así la tarjeta se prueba sin BD). */
export interface AccionesPanel {
  verificar: AccionServidor;
  reclamar: AccionServidor;
  enProgreso: AccionServidor;
  completar: AccionServidor;
  liberar: AccionServidor;
  descartar: AccionServidor;
}

export interface ItemTarjeta {
  id: string;
  categoria: string;
  estado: EstadoItem;
  reclamos: { id: string; usuarioId: string | null }[];
}

export interface CasoTarjeta {
  id: string;
  prioridadNivel: NivelPrioridad;
  municipio: { nombre: string };
  viaIntake: string;
  estadoVerificacion: EstadoVerificacion;
  caducaEn: Date | null;
  resumenPublico: string | null;
  items: ItemTarjeta[];
}

export interface PermisosTarjeta {
  usuarioId: string;
  puedeVerificar: boolean;
  puedeOperar: boolean;
}

function EstadoVerificacionCaso({ caso, permisos, acciones }: { caso: CasoTarjeta; permisos: PermisosTarjeta; acciones: AccionesPanel }) {
  if (caso.estadoVerificacion === "VERIFICADO") {
    return <span className="text-sm font-medium text-emerald-800">✓ Verificado</span>;
  }
  if (caso.estadoVerificacion === "DISPUTADO") {
    return <span className="text-sm font-medium text-red-800">⚠ En disputa</span>;
  }
  if (!permisos.puedeVerificar) return <span className="text-sm text-gray-600">Sin verificar</span>;
  return (
    <FormularioAccion
      accion={acciones.verificar}
      campos={{ casoId: caso.id }}
      etiqueta="Verificar caso"
      mensajeExito="Caso verificado."
      variante="exito"
    />
  );
}

function BotonItem({
  accion,
  principal,
  item,
  reclamoId,
  casoId,
  acciones,
}: {
  accion: AccionItem;
  principal: boolean;
  item: ItemTarjeta;
  reclamoId: string | undefined;
  casoId: string;
  acciones: AccionesPanel;
}) {
  // En el menú los botones son filas; la acción principal usa el estilo de botón completo.
  const estilo = (v: keyof typeof BOTON, enMenu: keyof typeof BOTON) => (principal ? BOTON[v] : BOTON[enMenu]);
  const campoReclamo = { reclamoId: reclamoId ?? "" };

  switch (accion) {
    case "RECLAMAR":
      return (
        <FormularioAccion accion={acciones.reclamar} campos={{ itemId: item.id }} etiqueta={TERMINOS.tomarCaso} mensajeExito="Necesidad tomada. Ahora es tuya." className={estilo("primario", "menu")} />
      );
    case "EN_PROGRESO":
      return (
        <FormularioAccion accion={acciones.enProgreso} campos={campoReclamo} etiqueta="Marcar en progreso" mensajeExito="Marcada en progreso." className={estilo("primario", "menu")} />
      );
    case "COMPLETAR":
      return (
        <FormularioAccion accion={acciones.completar} campos={campoReclamo} etiqueta="Completar" mensajeExito="Necesidad completada." className={estilo("exito", "menu")} />
      );
    case "LIBERAR":
      return (
        <FormularioAccion
          accion={acciones.liberar}
          campos={campoReclamo}
          etiqueta="Liberar"
          mensajeExito="Necesidad liberada. Otro equipo puede tomarla."
          variante="peligro"
          className={BOTON.menuPeligro}
          confirmar={{
            titulo: "¿Liberar esta necesidad?",
            descripcion: "Dejarás de ser responsable y quedará disponible para que otro equipo la tome. Podrás tomarla de nuevo si sigue libre.",
            textoConfirmar: "Sí, liberar",
          }}
        />
      );
    case "DESCARTAR":
      return (
        <FormularioAccion
          accion={acciones.descartar}
          campos={{ itemId: item.id, estado: "YA_NO_NECESARIO" }}
          etiqueta="Ya no necesario"
          mensajeExito="Necesidad descartada como ya no necesaria."
          variante="peligro"
          className={BOTON.menuPeligro}
          confirmar={{
            titulo: "¿Descartar esta necesidad?",
            descripcion: "Se marcará como «ya no necesaria» y saldrá de la cola de entrada. Solo hazlo si la persona confirmó que ya no la necesita.",
            textoConfirmar: "Sí, descartar",
          }}
        />
      );
    case "VER_CONTACTO":
      return reclamoId ? <RevelarContacto casoId={casoId} reclamoId={reclamoId} /> : null;
  }
}

function FilaItem({ caso, item, permisos, acciones }: { caso: CasoTarjeta; item: ItemTarjeta; permisos: PermisosTarjeta; acciones: AccionesPanel }) {
  const reclamo = item.reclamos[0];
  const { principal, secundarias } = decidirAcciones({ estado: item.estado, reclamado: Boolean(reclamo) }, permisos.puedeOperar);
  const esMio = reclamo?.usuarioId === permisos.usuarioId;
  const comun = { item, reclamoId: reclamo?.id, casoId: caso.id, acciones };

  return (
    <li className="rounded-xl bg-gray-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold capitalize">{etiquetaCategoria(item.categoria)}</span>
        <span className="rounded-md bg-gray-200 px-2 py-0.5 text-xs font-medium uppercase tracking-wide">{ETIQUETA_ESTADO[item.estado]}</span>
        {esMio && <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-950">Tuyo</span>}
      </div>

      {(principal || secundarias.length > 0) && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          {principal && <BotonItem accion={principal} principal {...comun} />}
          {secundarias.length > 0 && (
            <MenuAcciones>
              {secundarias.map((a) => (
                <BotonItem key={a} accion={a} principal={false} {...comun} />
              ))}
            </MenuAcciones>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Tarjeta de un caso con sus ítems. Cada ítem muestra UNA acción principal visible; el resto
 * (incluidas las destructivas, que piden confirmación) va en "Más acciones".
 */
export function TarjetaCaso({ caso, permisos, acciones }: { caso: CasoTarjeta; permisos: PermisosTarjeta; acciones: AccionesPanel }) {
  return (
    <li className="rounded-2xl border border-gray-300 bg-white p-4 shadow-elev-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <InsigniaPrioridad nivel={caso.prioridadNivel} />
        <h2 className="text-base font-semibold">{caso.municipio.nombre}</h2>
        <span className="text-xs text-gray-600">{caso.viaIntake === "TERCERO" ? "Reporte de tercero" : "Auto-reporte"}</span>
        {estaDesactualizado(caso.caducaEn) && (
          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-950">⏳ Desactualizado</span>
        )}
        <div className="w-full sm:ml-auto sm:w-auto">
          <EstadoVerificacionCaso caso={caso} permisos={permisos} acciones={acciones} />
        </div>
      </div>

      {caso.resumenPublico && <p className="mt-3 text-sm text-gray-800">{caso.resumenPublico}</p>}

      <ul className="mt-3 space-y-2">
        {caso.items.map((item) => (
          <FilaItem key={item.id} caso={caso} item={item} permisos={permisos} acciones={acciones} />
        ))}
      </ul>
    </li>
  );
}

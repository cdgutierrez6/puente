import { esModoDemo } from "@/lib/modo";
import { BloqueApp } from "./BloqueApp";

/** El bloque de instalar, sabiendo (en el servidor) si esta instalación trabaja sin datos reales. */
export function BloqueAppDelSitio({ conAjustes = true }: { conAjustes?: boolean }) {
  return <BloqueApp conAjustes={conAjustes} sinDatosReales={esModoDemo()} />;
}

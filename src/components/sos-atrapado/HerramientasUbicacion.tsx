"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ATRIBUTO_EN_PAGINA } from "@/components/sos/AvisoSinConexion";
import { Boton, clasesBoton } from "@/components/ui";
import { EnviarUbicacion } from "./EnviarUbicacion";
import { PantallaDictar } from "./PantallaDictar";
import { rutaConPais } from "./rutas";
import { useUbicacionConReferencia } from "./useLecturaUbicacion";
import { BOTON_CERRAR_PANEL, BOTON_DICTAR, BOTON_ENVIAR_UBICACION, RUTAS_ATRAPADO, TITULO_A2, TITULO_A4 } from "./textos";

type Panel = "enviar" | "dictar";

/**
 * "Enviar mi ubicación" y "letra grande" SIN cambiar de página: quien está atrapado puede haberse
 * quedado sin señal y otra dirección no cargaría. Todo el código ya viene con la pantalla (nada se
 * carga al tocar) y el GPS y los SMS no necesitan internet.
 *
 * Siguen siendo enlaces reales a sus rutas: sin JavaScript (o antes de que cargue) funcionan como antes.
 * Lo escrito vive en memoria; cambiar o cerrar el panel no lo borra porque lo abierto queda montado.
 *
 * `inicial`: las rutas /ubicacion y /dictar ya SON uno de los paneles; no repiten los dos botones.
 * La lectura de ubicación es una sola para los dos: la que se obtuvo en uno sirve en el otro.
 */
export function HerramientasUbicacion({ pais, inicial }: { pais: string; inicial?: Panel }) {
  const soloRuta = inicial !== undefined;
  const ubicacion = useUbicacionConReferencia();
  const [panel, setPanel] = useState<Panel | null>(inicial ?? null);
  const [mensajeAbierto, setMensajeAbierto] = useState(inicial === "enviar");
  const [dictarAbierto, setDictarAbierto] = useState(inicial === "dictar");
  const [fragmento, setFragmento] = useState("");
  const tituloRef = useRef<HTMLHeadingElement>(null);
  // Cuenta las aperturas pedidas con un toque: al montar no se roba el foco.
  const [aperturas, setAperturas] = useState(0);

  useEffect(() => {
    if (aperturas > 0) tituloRef.current?.focus();
  }, [aperturas]);

  function abrir(destino: Panel) {
    setPanel(destino);
    if (destino === "enviar") setMensajeAbierto(true);
    else setDictarAbierto(true);
    setAperturas((n) => n + 1);
  }

  const enlace = (destino: Panel, ruta: string, texto: string, variante: "primario" | "secundario") => (
    <a
      href={rutaConPais(ruta, pais)}
      className={clasesBoton(variante, "grande", true)}
      aria-current={panel === destino || undefined}
      {...{ [ATRIBUTO_EN_PAGINA]: true }}
      onClick={(e: MouseEvent) => {
        // Abrir en otra pestaña sigue funcionando como en cualquier enlace.
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        abrir(destino);
      }}
    >
      {texto}
    </a>
  );

  return (
    <div className="space-y-3 sm:space-y-4">
      {!soloRuta && (
        <>
          {enlace("enviar", RUTAS_ATRAPADO.ubicacion, BOTON_ENVIAR_UBICACION, "primario")}
          {enlace("dictar", RUTAS_ATRAPADO.dictar, BOTON_DICTAR, "secundario")}
        </>
      )}

      {/* En la ruta del formulario el título solo aparece tras un toque: sin él el foco caía en body. */}
      {panel && (!soloRuta || aperturas > 0) && (
        <h2 ref={tituloRef} tabIndex={-1} className="scroll-mt-16 text-2xl font-bold">
          {panel === "enviar" ? TITULO_A2 : TITULO_A4}
        </h2>
      )}
      {mensajeAbierto && (
        <div hidden={panel !== "enviar"}>
          <EnviarUbicacion pais={pais} onDatos={setFragmento} onDictar={() => abrir("dictar")} compartida={ubicacion} />
        </div>
      )}
      {dictarAbierto && (
        <div hidden={panel !== "dictar"} className="space-y-3 sm:space-y-4">
          <PantallaDictar
            pais={pais}
            fragmentoPropio={fragmento}
            enPagina={inicial !== "dictar"}
            compartida={ubicacion}
            onEnviar={() => abrir("enviar")}
          />
          {inicial === "enviar" && (
            <Boton variante="fantasma" anchoCompleto onClick={() => abrir("enviar")}>
              {TITULO_A2}
            </Boton>
          )}
        </div>
      )}
      {panel && !soloRuta && (
        <Boton variante="fantasma" anchoCompleto onClick={() => setPanel(null)}>
          {BOTON_CERRAR_PANEL}
        </Boton>
      )}
    </div>
  );
}

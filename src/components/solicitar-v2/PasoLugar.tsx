"use client";

import { Aviso, Boton, Paso } from "../ui";
import { SelectorLugar } from "../lugar";
import { useGeoPais } from "../lugar/useGeoPais";
import { FueraDeColombia } from "./FueraDeColombia";
import { HREF_FORMULARIO_ESCRITO } from "./formulario";
import { OPCIONES_PAIS, PAIS_ATENDIDO, estaEnColombia, lugarFueraDeLista, type Respuestas } from "./respuestas";
import { TEXTO_LUGAR_PASO as T, TITULOS_PASO } from "./textos";

interface Props {
  r: Respuestas;
  cambiar: (parcial: Partial<Respuestas>) => void;
  error: string | null;
  enfocar: boolean;
}

/**
 * Paso 1: país, departamento y municipio, todo con listas (sin escribir). Colombia viene elegida:
 * es lo que casi todas las personas necesitan, así el caso simple ahorra un toque. Quien cambia de
 * país ve la pantalla de "fuera de Colombia" y no puede seguir.
 */
export function PasoLugar({ r, cambiar, error, enfocar }: Props) {
  const enColombia = estaEnColombia(r);
  const codigoDepto = r.departamento?.tipo === "opcion" ? r.departamento.codigo : null;
  const geo = useGeoPais(enColombia ? PAIS_ATENDIDO : null, codigoDepto);

  return (
    <Paso titulo={TITULOS_PASO[0]} enfocar={enfocar}>
      <SelectorLugar
        nombre="pais"
        etiqueta={T.pais}
        opciones={OPCIONES_PAIS}
        valor={r.pais}
        onCambio={(pais) => cambiar({ pais, departamento: null, municipio: null })}
      />

      {enColombia ? (
        <>
          <SelectorLugar
            nombre="departamento"
            etiqueta={T.departamento}
            ayuda={T.ayudaDepartamento}
            opciones={geo.departamentos}
            valor={r.departamento}
            onCambio={(departamento) => cambiar({ departamento, municipio: null })}
            cargando={geo.estadoDepartamentos === "cargando"}
            falloCarga={geo.estadoDepartamentos === "error"}
            onReintentar={geo.reintentar}
          />
          {codigoDepto && (
            <SelectorLugar
              nombre="municipio"
              etiqueta={T.municipio}
              opciones={geo.municipios}
              valor={r.municipio}
              onCambio={(municipio) => cambiar({ municipio })}
              cargando={geo.estadoMunicipios === "cargando"}
              falloCarga={geo.estadoMunicipios === "error"}
              onReintentar={geo.reintentar}
              error={error ?? undefined}
            />
          )}
          {error && !codigoDepto && (
            <p role="alert" className="text-base font-semibold">
              {error}
            </p>
          )}
          {lugarFueraDeLista(r) && (
            <Aviso variante="info" titulo="Tu lugar no está en la lista">
              <p>{T.sinLista}</p>
              <Boton href={HREF_FORMULARIO_ESCRITO} variante="secundario" anchoCompleto className="mt-2">
                Abrir el formulario con texto
              </Boton>
            </Aviso>
          )}
        </>
      ) : (
        <FueraDeColombia pais={r.pais} />
      )}
    </Paso>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  archivoPaisValido,
  opcionesDeShard,
  opcionesDepartamentos,
  opcionesMunicipios,
  shardValido,
  urlArchivoPais,
  urlShardAdm1,
} from "./datos";
import type { OpcionLugar } from "./tipos";
import type { ArchivoPais } from "@/core/geo/lectura/formato";

export type EstadoCarga = "cargando" | "listo" | "error";

/** Pide un JSON del propio origen. Lanza si la respuesta no es 2xx o no es JSON. */
async function pedirJson(url: string, senal: AbortSignal): Promise<unknown> {
  const resp = await fetch(url, { signal: senal });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json();
}

/**
 * Departamentos de un país y, al elegir uno, sus municipios (del mismo archivo o de su shard).
 * Solo habla con /api/geo del mismo origen. `reintentar` vuelve a pedir sin recargar la página:
 * un corte de señal no debe hacer perder lo que la persona ya eligió.
 */
export function useGeoPais(pais: string | null, adm1: string | null) {
  // El resultado se guarda junto a la petición que lo produjo (`clave`). Así "cargando" se deriva
  // (no hay resultado para la petición actual) en vez de fijarse con setState dentro del efecto,
  // y un país nuevo nunca muestra los departamentos del anterior.
  const [resultadoPais, setResultadoPais] = useState<
    { clave: string; archivo: ArchivoPais | null } | null
  >(null);
  const [resultadoShard, setResultadoShard] = useState<
    { clave: string; opciones: OpcionLugar[] | null } | null
  >(null);
  const [intento, setIntento] = useState(0);

  const clavePais = `${pais}#${intento}`;
  useEffect(() => {
    if (!pais) return;
    const ctrl = new AbortController();
    pedirJson(urlArchivoPais(pais), ctrl.signal)
      .then((cuerpo) => {
        const valido = archivoPaisValido(cuerpo);
        if (!valido) throw new Error("forma inesperada");
        setResultadoPais({ clave: clavePais, archivo: valido });
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") {
          setResultadoPais({ clave: clavePais, archivo: null });
        }
      });
    return () => ctrl.abort();
  }, [pais, clavePais]);

  const archivo = resultadoPais?.clave === clavePais ? resultadoPais.archivo : null;
  const estadoPais: EstadoCarga =
    resultadoPais?.clave !== clavePais ? "cargando" : archivo ? "listo" : "error";

  const nombreDepartamento = useMemo(
    () => archivo?.adm1.find((d) => d.codigo === adm1)?.nombre,
    [archivo, adm1],
  );
  const necesitaShard = Boolean(pais && adm1 && archivo?.particionado);
  const claveShard = `${pais}/${adm1}#${intento}`;

  useEffect(() => {
    if (!necesitaShard || !pais || !adm1) return;
    const ctrl = new AbortController();
    pedirJson(urlShardAdm1(pais, adm1), ctrl.signal)
      .then((cuerpo) => {
        const shard = shardValido(cuerpo);
        if (!shard) throw new Error("forma inesperada");
        setResultadoShard({ clave: claveShard, opciones: opcionesDeShard(shard, nombreDepartamento) });
      })
      .catch((e: unknown) => {
        if ((e as { name?: string }).name !== "AbortError") {
          setResultadoShard({ clave: claveShard, opciones: null });
        }
      });
    return () => ctrl.abort();
  }, [necesitaShard, pais, adm1, claveShard, nombreDepartamento]);

  const filasShard = resultadoShard?.clave === claveShard ? resultadoShard.opciones : undefined;
  const estadoShard: EstadoCarga =
    filasShard === undefined ? "cargando" : filasShard ? "listo" : "error";

  const departamentos = useMemo(() => (archivo ? opcionesDepartamentos(archivo) : []), [archivo]);
  const municipios = useMemo(() => {
    if (!archivo || !adm1) return [];
    if (archivo.particionado) return filasShard ?? [];
    return opcionesMunicipios(archivo, adm1, nombreDepartamento);
  }, [archivo, adm1, filasShard, nombreDepartamento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  return {
    departamentos,
    municipios,
    estadoDepartamentos: estadoPais,
    estadoMunicipios: necesitaShard ? estadoShard : estadoPais,
    reintentar,
  };
}

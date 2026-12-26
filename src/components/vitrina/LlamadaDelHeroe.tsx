"use client";

import { Fragment } from "react";
import { useNumerosDelShell } from "@/components/shell-v2/useNumeroDelShell";
import { Icono } from "@/components/ui";
import { LINEA_EMERGENCIA } from "./contenido";

const CLASE = "inline-flex min-h-11 items-center gap-1 font-bold underline underline-offset-2";

/**
 * La llamada de la primera pantalla de la portada, con el número del país elegido (misma regla que
 * la barra). Sin país elegido son los textos de `LINEA_EMERGENCIA` (Colombia).
 */
export function LlamadaDelHeroe() {
  const [numero, ...respaldo] = useNumerosDelShell();
  const enColombia = LINEA_EMERGENCIA.accion.endsWith(numero);
  return (
    <>
      <a
        href={`tel:${numero}`}
        aria-label={enColombia ? LINEA_EMERGENCIA.etiquetaAccesible : `Llama al ${numero}, línea de emergencias`}
        className={CLASE}
      >
        <Icono nombre="telefono" tamano={16} />
        {enColombia ? LINEA_EMERGENCIA.accion : `Llama al ${numero}`}
      </a>
      {respaldo.map((otro) => (
        <Fragment key={otro}>
          {" "}
          <a href={`tel:${otro}`} className={CLASE}>
            o al {otro}
          </a>
        </Fragment>
      ))}
    </>
  );
}

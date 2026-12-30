"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { OPCIONES_PAIS } from "@/content/emergencia/paises";
import { PAIS_NO_ENCONTRADO_PARAM, PAIS_POR_DEFECTO_PARAM } from "@/content/emergencia";
import { guardarPaisRecordado, leerPaisRecordado } from "./pais-recordado";
import { NOMBRE_SIN_LUGAR } from "./nombres";
import { ETIQUETA_PAIS, OPCION_SIN_PAIS, TEXTO_PAIS, TEXTO_PAIS_NO_GUARDADO, textoPaisGuardado } from "./textos";

function suscribir(avisar: () => void): () => void {
  window.addEventListener("storage", avisar);
  return () => window.removeEventListener("storage", avisar);
}

const OPCIONES = [...OPCIONES_PAIS, { codigo: PAIS_NO_ENCONTRADO_PARAM, nombre: NOMBRE_SIN_LUGAR }];

export function SelectorPaisSinConexion() {
  const guardado = useSyncExternalStore(suscribir, leerPaisRecordado, () => null);
  const [fallo, setFallo] = useState(false);
  const nombre = OPCIONES.find((o) => o.codigo === guardado)?.nombre;
  const router = useRouter();

  function elegir(codigo: string | null) {
    const guardo = guardarPaisRecordado(codigo);
    setFallo(!guardo);
    if (!guardo || !navigator.onLine) return;
    // Los números de arriba y la voz salen de `?pais=`: se ponen al día con lo recién elegido.
    const url = new URL(window.location.href);
    if (codigo && codigo !== PAIS_POR_DEFECTO_PARAM) url.searchParams.set("pais", codigo);
    else url.searchParams.delete("pais");
    if (url.href !== window.location.href) router.replace(`${url.pathname}${url.search}`, { scroll: false });
  }

  return (
    <div className="space-y-2">
      <label htmlFor="pais-sin-conexion" className="block text-base font-semibold">
        {ETIQUETA_PAIS}
      </label>
      <select
        id="pais-sin-conexion"
        className="min-h-12 w-full rounded-[12px] border-2 bg-transparent px-3 text-base"
        value={guardado ?? ""}
        onChange={(e) => elegir(e.target.value || null)}
      >
        <option value="">{OPCION_SIN_PAIS}</option>
        {OPCIONES.map((o) => (
          <option key={o.codigo} value={o.codigo}>
            {o.nombre}
          </option>
        ))}
      </select>
      <p role="status" className="text-base">
        {fallo ? TEXTO_PAIS_NO_GUARDADO : nombre ? textoPaisGuardado(nombre) : ""}
      </p>
      <p className="text-base">{TEXTO_PAIS}</p>
    </div>
  );
}

import type { ConsejoMostrable } from "@/content/guias/resolver";

interface Props {
  consejos: readonly ConsejoMostrable[];
  /** Qué decir si no hay ninguno firmado (ya con el número resuelto). */
  sinConsejos: string;
}

/**
 * Pinta SOLO lo que el resolver dejó pasar. No filtra ni decide: la regla "sin firma no se
 * muestra" vive en `resolverConsejos` y se prueba allí. Aquí cada consejo lleva su rótulo de
 * revisión y su fuente, porque un consejo sin eso no debería poder leerse.
 */
export function ListaConsejos({ consejos, sinConsejos }: Props) {
  if (consejos.length === 0) return <p className="text-base">{sinConsejos}</p>;
  return (
    <ul className="space-y-4">
      {consejos.map((c) => (
        <li key={c.id} className="space-y-1 rounded-[16px] border-2 p-4">
          <p className="text-lg font-semibold">{c.texto}</p>
          {c.avisos.map((a) => (
            <p key={a} className="text-sm">
              {a}
            </p>
          ))}
          <p className="text-sm">{c.etiquetaRevision}</p>
          <p className="text-sm">
            Fuente:{" "}
            {c.fuentes.map((f, i) => (
              <span key={f.url}>
                {i > 0 && "; "}
                <a className="underline underline-offset-2" href={f.url} target="_blank" rel="noopener noreferrer">
                  {f.entidad}
                </a>
              </span>
            ))}
          </p>
        </li>
      ))}
    </ul>
  );
}

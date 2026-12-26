import type { EnlaceExterno } from "@/content/participar";

/**
 * Canal privado de contacto, si existe (`CONTACTO_PRIVADO` en content/participar.ts). Sin canal,
 * lo dice tal cual: es mejor que alguien espere a que publique en abierto algo que no debía.
 */
export function ContactoPrivado({ canal, sinCanal, clase }: { canal: EnlaceExterno | null; sinCanal: string; clase: string }) {
  if (!canal) return <p className="text-gray-800">{sinCanal}</p>;
  return (
    <p>
      <a href={canal.url} rel="noopener noreferrer" className={clase + " inline-flex min-h-11 items-center"}>
        {canal.texto}
      </a>
    </p>
  );
}

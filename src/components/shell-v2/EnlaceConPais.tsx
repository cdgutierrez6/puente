"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useHrefConPais } from "./useNumeroDelShell";

/**
 * `<Link>` que lleva el país elegido EN el `href`, no solo al hacer clic: así también lo conservan
 * "abrir en otra pestaña", "copiar enlace" y quien toca antes de que `ConservarPais` esté escuchando.
 * Se usa en lugar de `next/link` en las superficies públicas; con Colombia el `href` no cambia.
 */
export default function EnlaceConPais({ href, ...resto }: ComponentProps<typeof Link>) {
  const conPais = useHrefConPais();
  return <Link href={typeof href === "string" ? conPais(href) : href} {...resto} />;
}

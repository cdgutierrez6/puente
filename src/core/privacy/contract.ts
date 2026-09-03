import type { CanalReporte } from "../domain/enums";

/**
 * CONTRATO del módulo core/privacy — la pieza más delicada del sistema.
 *
 * Reglas duras (PLAN.md §6, §10.bis):
 *  - El contacto crudo (teléfono/dirección) JAMÁS viaja a superficies públicas.
 *  - Se revela SOLO server-side, autorizado por un Reclamo ACTIVO, y SIEMPRE se audita.
 *  - Contacto MEDIADO (proxy) por defecto; DIRECTO solo para orgs VERIFICADA_ALTA.
 *  - Detección de cosecha: N revelaciones/hora por usuario/org → congelar.
 *  - Geo pública SIEMPRE coarse (cuadrícula), nunca pin exacto.
 */

export interface SolicitudRevelacion {
  casoId: string;
  reclamoId: string;
  usuarioId: string;
  organizacionId: string | null;
  ip: string | null;
}

export type ResultadoRevelacion =
  | {
      ok: true;
      tipo: "MEDIADO";
      /** Canal + handle del proxy de la plataforma. El teléfono real NO se incluye. */
      canalProxy: CanalReporte;
      handleProxy: string;
    }
  | {
      ok: true;
      tipo: "DIRECTO";
      telefono: string;
      direccionExacta: string | null;
    }
  | {
      ok: false;
      motivo: "SIN_RECLAMO_ACTIVO" | "NIVEL_INSUFICIENTE" | "LIMITE_COSECHA" | "PII_PURGADA";
    };

/**
 * Puerto de revelación de contacto. Toda ruta que necesite contacto pasa por aquí;
 * ninguna lee `caso_contacto` directamente.
 */
export interface ServicioRevelacion {
  revelarContacto(sol: SolicitudRevelacion): Promise<ResultadoRevelacion>;
}

/** Coarse-grain de una coordenada exacta a celda de cuadrícula (~calle/manzana). Pura. */
export type CoarsearGeo = (
  latExacta: number,
  lngExacta: number,
) => { geoCoarse: string; latCoarse: number; lngCoarse: number };

/**
 * Detección de cosecha. Pura sobre la lista de timestamps de revelaciones recientes.
 * Devuelve si se debe congelar al actor (supera el umbral en la ventana).
 */
export type DetectarCosecha = (
  revelacionesRecientes: Date[],
  ahora: Date,
  ventanaMin: number,
  umbral: number,
) => { congelar: boolean; conteoEnVentana: number };

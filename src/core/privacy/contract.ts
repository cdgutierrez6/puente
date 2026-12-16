/**
 * CONTRATO del módulo core/privacy — la pieza más delicada del sistema.
 *
 * Reglas duras (PLAN.md §6, §10.bis):
 *  - El contacto crudo (teléfono/dirección) JAMÁS viaja a superficies públicas.
 *  - Se revela SOLO server-side, autorizado por un Reclamo ACTIVO, y SIEMPRE se audita.
 *  - Contacto MEDIADO (proxy) por defecto; DIRECTO solo para orgs VERIFICADA_ALTA.
 *  - Detección de cosecha: N revelaciones/hora por usuario/org → congelar.
 *  - Geo pública SIEMPRE coarse (cuadrícula), nunca pin exacto.
 *  - Un reporte de TERCERO no se revela ni abre hilo hasta que un humano lo verifique: nadie puede
 *    aportar el teléfono de otra persona y recibir por ello una conversación con una organización.
 */

/** Datos mínimos de un caso para decidir si ya pasó la verificación humana. */
export interface CasoParaVerificacion {
  viaIntake: "AUTO_REPORTE" | "TERCERO";
  estadoVerificacion: "NO_VERIFICADO" | "VERIFICADO" | "DISPUTADO";
}

/**
 * FUENTE ÚNICA de la compuerta de verificación humana (reveal y abrirHilo la comparten).
 * Allowlist: solo AUTO_REPORTE pasa sin verificar; todo lo demás (TERCERO) exige VERIFICADO.
 * NO_VERIFICADO y DISPUTADO quedan fuera, y un valor futuro de `viaIntake` también (falla cerrado).
 * En AUTO_REPORTE la autorización es el consentimiento de la propia persona, no la palabra de un
 * tercero, por eso esa vía no se ve afectada.
 */
export function casoAptoParaContacto(caso: CasoParaVerificacion): boolean {
  if (caso.viaIntake === "AUTO_REPORTE") return true;
  return caso.estadoVerificacion === "VERIFICADO";
}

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
      /** Hilo de relay abierto (org↔víctima por proxy). El teléfono real NO se incluye. */
      relaySessionId: string;
      /** Ruta del hilo en el panel del coordinador/org (no la URL de la víctima). */
      urlHiloPanel: string;
    }
  | {
      ok: true;
      tipo: "DIRECTO";
      telefono: string;
      direccionExacta: string | null;
    }
  | {
      ok: false;
      motivo:
        | "SIN_RECLAMO_ACTIVO"
        | "NIVEL_INSUFICIENTE"
        | "LIMITE_COSECHA"
        | "PII_PURGADA"
        | "CONSENTIMIENTO_RETIRADO"
        | "CASO_NO_VERIFICADO";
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

/**
 * Roles con acceso al panel. Allowlist → FALLA CERRADO ante un rol desconocido/ausente.
 * Fuente única: la usan el guard de /panel (layout) y /ingresar. Si /ingresar mandara al panel a un
 * rol que el layout rechaza (p. ej. PUBLICO), el navegador rebotaría /ingresar → /panel → /ingresar.
 */
export const ROLES_PANEL: ReadonlySet<string> = new Set(["VOLUNTARIO", "COORDINADOR", "ADMIN"]);

export function puedeEntrarAlPanel(rol: string | undefined): boolean {
  return rol !== undefined && ROLES_PANEL.has(rol);
}

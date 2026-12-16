import path from "node:path";

/**
 * Estado de sesión del coordinador de ejemplo, creado UNA vez por el proyecto `setup`.
 * Vive bajo test-results/ (ya ignorado por git) y no en el repo: es una cookie de sesión.
 * Iniciar sesión una vez y reutilizarla evita agotar el límite de intentos de login, que es
 * deliberadamente estricto, y evita repetir en cada spec un paso que ya prueba el setup.
 */
export const ARCHIVO_SESION = path.join("test-results", ".auth", "coordinador-demo.json");

/**
 * Estado REAL de lo que falta antes de recibir casos de personas reales (se publica en
 * /confianza#estado-del-piloto). Regla de esta lista: cada línea se puede comprobar en el código
 * o en la configuración, y lo que no está hecho se dice sin adornos. Sin métricas ni
 * testimonios: no existen todavía.
 *
 * Al cambiar el estado de un punto (p. ej. al firmar el acuerdo con Anthropic) se edita aquí y
 * en ningún otro sitio; la página y el DemoBanner solo leen este archivo.
 */

export type EstadoPunto = "listo" | "parcial" | "pendiente";

export interface PuntoPiloto {
  id: string;
  titulo: string;
  estado: EstadoPunto;
  detalle: string;
}

export const ETIQUETA_ESTADO: Record<EstadoPunto, string> = {
  listo: "Listo",
  parcial: "En curso",
  pendiente: "Pendiente",
};

export const PUNTOS_PILOTO: readonly PuntoPiloto[] = [
  {
    id: "sin-datos-reales",
    titulo: "Esta versión no recibe datos reales",
    estado: "listo",
    detalle:
      "El formulario rechaza teléfonos, correos y direcciones, no guarda el texto que escribas y sus casos son ficticios. Los datos reales solo se aceptarán cuando todo lo de esta lista esté resuelto.",
  },
  {
    id: "acceso-auditado",
    titulo: "Acceso al contacto, auditado",
    estado: "listo",
    detalle:
      "Solo quien toma un caso puede ver el teléfono y la dirección, y cada acceso queda registrado con quién, cuándo y por qué.",
  },
  {
    id: "rate-limit",
    titulo: "Límite de intentos entre servidores",
    estado: "listo",
    detalle:
      "El límite de intentos de ingreso, solicitud y consulta vive en la base de datos, así que vale aunque el servicio se ejecute en varias instancias.",
  },
  {
    id: "purga",
    titulo: "Borrado automático de datos vencidos",
    estado: "listo",
    detalle:
      "Una tarea diaria elimina los datos personales cuya retención venció y limpia sesiones y registros temporales. Hay que verificarla con tráfico real durante el piloto.",
  },
  {
    id: "cifrado",
    titulo: "Cifrado de datos personales en reposo",
    estado: "parcial",
    detalle:
      "El cifrado (AES-256-GCM) ya está en el código y se activa con claves propias del despliegue; falta activarlo en el entorno del piloto. Las coordenadas exactas siguen guardándose también sin cifrar y retirarlas es una decisión pendiente.",
  },
  {
    id: "dpa-anthropic",
    titulo: "Acuerdo de tratamiento de datos con Anthropic",
    estado: "pendiente",
    detalle:
      "El triaje con inteligencia artificial está apagado mientras no haya datos reales. No se activará con datos reales mientras no exista un acuerdo firmado y una autorización explícita.",
  },
  {
    id: "whatsapp",
    titulo: "Mensajes por WhatsApp",
    estado: "pendiente",
    detalle:
      "Hoy la comunicación entre quien pide ayuda y quien la ofrece es un hilo dentro de la web, mediado por Puente. El canal de WhatsApp aún no está construido.",
  },
] as const;

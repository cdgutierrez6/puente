const SEG = 1000;
const MIN = 60 * SEG;
const HORA = 60 * MIN;
const DIA = 24 * HORA;
const SEMANA = 7 * DIA;

/**
 * Hora relativa en español ("hace 5 min") para los mensajes del seguimiento. Función pura: recibe
 * `ahora` para poder probarse sin reloj. Una fecha futura (reloj del servidor adelantado respecto
 * al cliente) se trata como "ahora mismo": un "dentro de 2 min" en un mensaje ya recibido confunde.
 */
export function horaRelativa(fecha: Date, ahora: Date): string {
  const delta = Math.max(0, ahora.getTime() - fecha.getTime());
  if (delta < 45 * SEG) return "ahora mismo";
  if (delta < HORA) return `hace ${Math.max(1, Math.round(delta / MIN))} min`;
  if (delta < DIA) return `hace ${Math.round(delta / HORA)} h`;
  if (delta < SEMANA) {
    const dias = Math.round(delta / DIA);
    return dias === 1 ? "hace 1 día" : `hace ${dias} días`;
  }
  return fecha.toLocaleDateString("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });
}

/** Fecha y hora completas para el `title`/lectores: la relativa pierde precisión a propósito. */
export function horaAbsoluta(fecha: Date): string {
  return fecha.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  });
}

/**
 * Validador de un registro completo de guías: las 11 invariantes de 10b §6.4 más las de T10.4
 * (a-e). Vive en los tests porque es lo que hace "build roja"; recibe datos por parámetro para
 * poder probarse con fixtures defectuosos (un validador que nunca falla no protege nada).
 */
import { TIPOS_INCIDENTE } from "@/core/domain/enums";
import { problemasDeFuente, urlsParaVerificar } from "../fuentes";
import { motivoNoRenderizable, problemasDeTexto, type DatosGuia } from "../resolver";
import {
  FASES_CONSEJO,
  MAX_CONSEJOS_POR_GRUPO,
  MESES_REVISION_POR_PRIORIDAD,
  MIN_CONSEJOS_POR_GRUPO,
  ROLES_REVISION,
} from "../tipos";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function sumarMeses(iso: string, meses: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1 + meses, d));
  return fecha.toISOString().slice(0, 10);
}

export interface OpcionesValidacion {
  hoy: string;
  /** En el build de release una revisión VIDA vencida es error; en CI normal, advertencia. */
  release?: boolean;
}

export function validarRegistro(datos: DatosGuia, { hoy, release = false }: OpcionesValidacion) {
  const errores: string[] = [];
  const advertencias: string[] = [];
  const err = (m: string) => errores.push(m);

  // Identidad
  const ids = new Set<string>();
  for (const c of datos.consejos) {
    if (ids.has(c.id)) err(`${c.id}: id repetido (los ids no se reutilizan)`);
    ids.add(c.id);
    if (!/^[a-z0-9]+(\.[a-z0-9-]+)+$/.test(c.id)) err(`${c.id}: id con formato inválido`);
    if (!Number.isInteger(c.version) || c.version < 1) err(`${c.id}: version inválida`);
    if (!(TIPOS_INCIDENTE as readonly string[]).includes(c.amenaza)) err(`${c.id}: amenaza ${c.amenaza} no es TipoIncidente (inv. 11)`);
    if (!FASES_CONSEJO.includes(c.fase)) err(`${c.id}: fase inválida`);
    if (!FECHA.test(c.vigenteDesde) || !FECHA.test(c.proximaRevision)) err(`${c.id}: fechas deben ser AAAA-MM-DD`);
    else if (c.proximaRevision > sumarMeses(c.vigenteDesde, MESES_REVISION_POR_PRIORIDAD[c.prioridad])) {
      err(`${c.id}: proximaRevision pasa del plazo de ${MESES_REVISION_POR_PRIORIDAD[c.prioridad]} meses de ${c.prioridad}`);
    }
    if (c.estado === "retirada" && !c.retiradoMotivo) err(`${c.id}: retirada sin retiradoMotivo`);
    if (c.prioridad === "VIDA" && c.texto.en && c.textoCorto && !c.textoCorto.en) {
      err(`${c.id}: paridad es/en rota en textoCorto (inv. 7)`);
    }
  }

  // Fuentes: toda referencia resuelve; cada fuente válida (https + lista blanca + fecha) — inv. (e)
  const idsFuente = new Set<string>();
  for (const f of datos.fuentes) {
    if (idsFuente.has(f.id)) err(`fuente ${f.id}: id repetido`);
    idsFuente.add(f.id);
    for (const p of problemasDeFuente(f)) err(`fuente ${f.id}: ${p}`);
  }
  for (const c of datos.consejos) {
    for (const ref of c.fuentes) if (!idsFuente.has(ref.fuenteId)) err(`${c.id}: fuente ${ref.fuenteId} no registrada`);
  }

  // Texto limpio en TODO consejo, también los borradores y bloqueados (inv. 5, 6, b, c, d)
  for (const c of datos.consejos) for (const p of problemasDeTexto(c)) err(`${c.id}: ${p}`);

  // Lo publicado debe pasar la puerta completa (inv. 1, 2, 3 y bloqueos)
  const renderables = datos.consejos.filter((c) => {
    const publicado = c.estado === "publicada" || c.estado === "publicada_provisional";
    const motivo = motivoNoRenderizable(c, datos);
    if (publicado && motivo) err(`${c.id}: publicado pero no pasa la puerta: ${motivo}`);
    return motivo === null;
  });

  // Inv. 4: 5 a 8 por (amenaza, fase, país) visible
  const grupos = new Map<string, number>();
  for (const c of renderables) {
    const k = `${c.amenaza}/${c.fase}/${c.ambito.pais}`;
    grupos.set(k, (grupos.get(k) ?? 0) + 1);
  }
  for (const [k, n] of grupos) {
    if (n < MIN_CONSEJOS_POR_GRUPO || n > MAX_CONSEJOS_POR_GRUPO) {
      err(`grupo ${k}: ${n} consejos visibles; deben ser ${MIN_CONSEJOS_POR_GRUPO}-${MAX_CONSEJOS_POR_GRUPO} (inv. 4)`);
    }
  }

  // Inv. 8: caducidad
  for (const c of datos.consejos.filter((x) => x.estado !== "retirada" && x.proximaRevision < hoy)) {
    const msg = `${c.id}: revisión vencida (${c.proximaRevision})`;
    if (release && c.prioridad === "VIDA" && c.estado !== "borrador") err(msg);
    else advertencias.push(msg);
  }

  // Firmas: solo se añaden, apuntan a un consejo real y a su hash
  const vistas = new Set<string>();
  for (const r of datos.revisiones) {
    const c = datos.consejos.find((x) => x.id === r.consejoId);
    if (!c) err(`revisión de ${r.consejoId}: el consejo no existe`);
    else if (r.version > c.version) err(`revisión de ${r.consejoId}: versión ${r.version} es futura`);
    if (!ROLES_REVISION.includes(r.rol)) err(`revisión de ${r.consejoId}: rol inválido`);
    if (!/^[0-9a-f]{64}$/.test(r.hashTexto)) err(`revisión de ${r.consejoId}: hashTexto inválido`);
    if (!FECHA.test(r.fecha)) err(`revisión de ${r.consejoId}: fecha inválida`);
    const huella = JSON.stringify(r);
    if (vistas.has(huella)) err(`revisión de ${r.consejoId}: entrada duplicada`);
    vistas.add(huella);
  }

  // Inv. 10: el job semanal recibe URLs únicas
  const urls = urlsParaVerificar(datos.fuentes);
  if (new Set(urls).size !== urls.length) err("urlsParaVerificar devolvió repetidas");

  return { errores, advertencias };
}

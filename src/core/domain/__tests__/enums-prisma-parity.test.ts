import { describe, it, expect } from "vitest";
import {
  CategoriaNecesidad as PCategoria,
  NivelUrgencia as PUrgencia,
  NivelPrioridad as PPrioridad,
  FuenteTriage as PFuente,
  ConfianzaTriage as PConfianza,
  ViaIntake as PVia,
  BaseLicitud as PBase,
  CanalReporte as PCanal,
  FaseIncidente as PFase,
  TipoIncidente as PTipoIncidente,
  RelayEstado as PRelayEstado,
  RelayEmisor as PRelayEmisor,
  RelayEntrega as PRelayEntrega,
} from "@prisma/client";
import {
  CATEGORIAS_NECESIDAD,
  NIVELES_URGENCIA,
  NIVELES_PRIORIDAD,
  FUENTES_TRIAGE,
  CONFIANZAS_TRIAGE,
  VIAS_INTAKE,
  BASES_LICITUD,
  CANALES_REPORTE,
  FASES_INCIDENTE,
  TIPOS_INCIDENTE,
  RELAY_ESTADOS,
  RELAY_EMISORES,
  RELAY_ENTREGAS,
} from "../enums";

/**
 * PARIDAD enums de dominio ↔ enums generados por Prisma.
 * Los valores están duplicados a mano (dominio framework-puro vs schema Prisma); una deriva
 * (categoría nueva en uno y no en el otro, o un typo) rompería la persistencia en silencio.
 * Este test convierte esa invariante frágil en una build roja (REGLA #9).
 */
const casos: [string, readonly string[], Record<string, string>][] = [
  ["CategoriaNecesidad", CATEGORIAS_NECESIDAD, PCategoria],
  ["NivelUrgencia", NIVELES_URGENCIA, PUrgencia],
  ["NivelPrioridad", NIVELES_PRIORIDAD, PPrioridad],
  ["FuenteTriage", FUENTES_TRIAGE, PFuente],
  ["ConfianzaTriage", CONFIANZAS_TRIAGE, PConfianza],
  ["ViaIntake", VIAS_INTAKE, PVia],
  ["BaseLicitud", BASES_LICITUD, PBase],
  ["CanalReporte", CANALES_REPORTE, PCanal],
  ["FaseIncidente", FASES_INCIDENTE, PFase],
  ["TipoIncidente", TIPOS_INCIDENTE, PTipoIncidente],
  ["RelayEstado", RELAY_ESTADOS, PRelayEstado],
  ["RelayEmisor", RELAY_EMISORES, PRelayEmisor],
  ["RelayEntrega", RELAY_ENTREGAS, PRelayEntrega],
];

describe("paridad enums dominio ↔ Prisma", () => {
  for (const [nombre, dominio, prisma] of casos) {
    it(`${nombre}: los valores del dominio y de Prisma coinciden`, () => {
      const setDominio = [...dominio].sort();
      const setPrisma = Object.values(prisma).sort();
      expect(setDominio).toEqual(setPrisma);
    });
  }
});

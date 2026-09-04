/**
 * Datos ESTRUCTURALES por municipio (ZonaBase): IPM censal DANE (CNPV 2018, (%)/100) y amenaza
 * sísmica NSR-10 (Aa/0.40, cap 1.0). Fuentes públicas oficiales, agregadas, SIN PII.
 * Separado de la ETL para poder validar sus invariantes con test (REGLA #9).
 */
export const FUENTE_IPM = "DANE — IPM censal municipal (CNPV 2018)";
export const FUENTE_AMENAZA = "NSR-10 Apéndice A-4 (Aa) — normalizado Aa/0.40";

export interface FilaZonaBase {
  codMpio: string;
  nombre: string;
  ipm: number; // 0..1
  amenaza: number; // 0..1
}

export const DATOS_ZONA_BASE: FilaZonaBase[] = [
  { codMpio: "66001", nombre: "Pereira", ipm: 0.151, amenaza: 0.625 },
  { codMpio: "66170", nombre: "Dosquebradas", ipm: 0.137, amenaza: 0.625 },
  { codMpio: "66682", nombre: "Santa Rosa de Cabal", ipm: 0.212, amenaza: 0.625 },
  { codMpio: "66400", nombre: "La Virginia", ipm: 0.19, amenaza: 0.625 },
  { codMpio: "66075", nombre: "Balboa", ipm: 0.316, amenaza: 0.625 },
  { codMpio: "66440", nombre: "Marsella", ipm: 0.333, amenaza: 0.625 },
  { codMpio: "66045", nombre: "Apía", ipm: 0.336, amenaza: 0.75 },
  { codMpio: "66088", nombre: "Belén de Umbría", ipm: 0.356, amenaza: 0.625 },
  { codMpio: "66318", nombre: "Guática", ipm: 0.365, amenaza: 0.625 },
  { codMpio: "66383", nombre: "La Celia", ipm: 0.375, amenaza: 0.75 },
  { codMpio: "66687", nombre: "Santuario", ipm: 0.399, amenaza: 0.75 },
  { codMpio: "66594", nombre: "Quinchía", ipm: 0.414, amenaza: 0.625 },
  { codMpio: "66456", nombre: "Mistrató", ipm: 0.653, amenaza: 0.75 },
  { codMpio: "66572", nombre: "Pueblo Rico", ipm: 0.705, amenaza: 0.75 },
  { codMpio: "17001", nombre: "Manizales", ipm: 0.139, amenaza: 0.625 },
  { codMpio: "63001", nombre: "Armenia", ipm: 0.144, amenaza: 0.625 },
  { codMpio: "05001", nombre: "Medellín", ipm: 0.128, amenaza: 0.375 },
];

/** Valida los invariantes de las capas: codMpio de 5 dígitos y valores en [0,1]. Lanza si no. */
export function validarZonaBase(filas: FilaZonaBase[]): void {
  for (const f of filas) {
    if (!/^\d{5}$/.test(f.codMpio)) throw new Error(`codMpio inválido: ${f.codMpio}`);
    if (!(f.ipm >= 0 && f.ipm <= 1)) throw new Error(`ipm fuera de [0,1] en ${f.codMpio}: ${f.ipm}`);
    if (!(f.amenaza >= 0 && f.amenaza <= 1)) throw new Error(`amenaza fuera de [0,1] en ${f.codMpio}: ${f.amenaza}`);
  }
}

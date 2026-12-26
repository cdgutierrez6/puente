import type { Page } from "@playwright/test";

/** Archivo de ejemplo con la forma de `ArchivoPaisCompleto` (src/core/geo/lectura/formato.ts). */
const GEO_CO_EJEMPLO = {
  formato: 1,
  version: "ejemplo-e2e",
  pais: "CO",
  particionado: false,
  adm1: [{ codigo: "66", nombre: "Risaralda (ejemplo)", total: 2 }],
  grupos: {
    "66": [
      ["66001", "Pereira (ejemplo)"],
      ["66170", "Dosquebradas (ejemplo)"],
    ],
  },
};

export const DEPARTAMENTO = "Risaralda (ejemplo)";
export const MUNICIPIO = "Pereira (ejemplo)";

/** Sirve el listado de ejemplo en lugar de /api/geo/CO. Las demás rutas de /api/geo no se tocan. */
export async function simularGeoColombia(page: Page): Promise<void> {
  await page.route(/\/api\/geo\/CO(\?.*)?$/, (ruta) =>
    ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(GEO_CO_EJEMPLO) }),
  );
}

export async function elegirLugar(page: Page): Promise<void> {
  await page.getByLabel("Departamento", { exact: true }).selectOption({ label: DEPARTAMENTO });
  await page.getByLabel("Municipio", { exact: true }).selectOption({ label: MUNICIPIO });
}

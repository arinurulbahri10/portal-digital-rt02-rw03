import type { Family } from "../types";
import { downloadCSV } from "../utils/downloadCsv";
import { buildFamilyCsvRows } from "../utils/exportRows";

/** Exports the currently filtered family list using the portal CSV format. */
export function useFamilyExportActions(filteredFamilies: Family[]) {
  const exportFamilyCSV = () => {
    downloadCSV("data-keluarga-rt-02-rw-03.csv", buildFamilyCsvRows(filteredFamilies));
  };

  return { exportFamilyCSV };
}

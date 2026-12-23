import type { Dispatch, SetStateAction } from "react";
import type { Family, ImportRow } from "../types";
import { FAMILY_EXCEL_HEADERS } from "../constants/imports";

type Props = {
  families: Family[];
  setImportFileName: Dispatch<SetStateAction<string>>;
  setImportRows: Dispatch<SetStateAction<ImportRow[]>>;
  setImportErrors: Dispatch<SetStateAction<string[]>>;
  setImportDuplicateRows: Dispatch<SetStateAction<string[]>>;
};

export function useFamilyImportPreview({
  families,
  setImportFileName,
  setImportRows,
  setImportErrors,
  setImportDuplicateRows,
}: Props) {
  async function downloadFamilyTemplate() {
    const { downloadFamilyExcelTemplate } = await import("../utils/familyExcelTemplate");
    await downloadFamilyExcelTemplate(FAMILY_EXCEL_HEADERS);
  }

  async function previewFamilyExcel(file: File) {
    setImportFileName(file.name);
    setImportRows([]);
    setImportErrors([]);
    setImportDuplicateRows([]);
    const { parseFamilyExcel } = await import("../utils/familyExcelParser");
    const preview = await parseFamilyExcel(file, families);
    setImportRows(preview.rows);
    setImportErrors(preview.errors);
    setImportDuplicateRows(preview.duplicateRows);
  }

  return { downloadFamilyTemplate, previewFamilyExcel };
}

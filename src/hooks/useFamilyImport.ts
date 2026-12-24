import type { Dispatch, SetStateAction } from "react";
import { supabase } from "../lib/supabase";
import type { ImportRow, Notice, Role } from "../types";
import { fetchImportFamilyCandidates, insertFamilyRecords } from "../services/familyService";
import { isLikelyDuplicateFamily } from "../utils/family";

type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type Props = {
  role: Role | null;
  importRows: ImportRow[];
  importErrors: string[];
  importFileName: string;
  importing: boolean;
  setImporting: Dispatch<SetStateAction<boolean>>;
  setImportRows: Dispatch<SetStateAction<ImportRow[]>>;
  setImportErrors: Dispatch<SetStateAction<string[]>>;
  setImportDuplicateRows: Dispatch<SetStateAction<string[]>>;
  setImportFileName: Dispatch<SetStateAction<string>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
  loadData: () => Promise<void>;
};

export function useFamilyImport({
  role,
  importRows,
  importErrors,
  importFileName,
  importing,
  setImporting,
  setImportRows,
  setImportErrors,
  setImportDuplicateRows,
  setImportFileName,
  setNotice,
  requestConfirmation,
  loadData,
}: Props) {
  async function importFamilyRows() {
    if (!supabase || (role !== "super_admin" && role !== "sekretaris") || !importRows.length || importErrors.length || importing) return;
    const db = supabase;
    requestConfirmation({
      title: "Impor Data Keluarga?",
      message: "Sistem akan menambahkan " + importRows.length + " data keluarga yang lolos pemeriksaan dari file " + (importFileName || "Excel") + " ke portal.",
      details: [
        "Pastikan data dan format sudah diperiksa.",
        "Seluruh baris yang lolos dikirim dalam satu permintaan simpan agar tidak terjadi impor bertahap yang meninggalkan sebagian data.",
        "Kode KK dibuat otomatis oleh sistem.",
      ],
      confirmLabel: "Ya, Impor Data",
      tone: "primary",
      onConfirm: async () => {
        setImporting(true);
        try {
          const { data: currentFamilies, error: familyCheckError } = await fetchImportFamilyCandidates(db);
          if (familyCheckError) throw new Error("Tidak dapat memeriksa data keluarga terbaru sebelum impor: " + familyCheckError.message);
          const rowsToImport: ImportRow[] = [];
          let newlyDetectedDuplicates = 0;
          for (const candidate of importRows) {
            const existsInDatabase = (currentFamilies || []).some((family: any) => isLikelyDuplicateFamily(candidate, family));
            const existsInBatch = rowsToImport.some(previous => isLikelyDuplicateFamily(candidate, previous));
            if (existsInDatabase || existsInBatch) {
              newlyDetectedDuplicates++;
              continue;
            }
            rowsToImport.push(candidate);
          }
          if (!rowsToImport.length) {
            setNotice({ type: "warning", text: "Tidak ada data baru untuk diimpor. " + newlyDetectedDuplicates + " baris terdeteksi sebagai kemungkinan duplikat dan dilewati." });
            await loadData();
            return;
          }
          const rows = rowsToImport.map(({ kode_kk, ...row }) => row);
          const { error } = await insertFamilyRecords(db, rows);
          if (error) throw new Error("Impor gagal. Permintaan penyimpanan tidak berhasil: " + error.message);
          setNotice({ type: "success", text: rowsToImport.length + " data keluarga berhasil diimpor. " + (newlyDetectedDuplicates ? newlyDetectedDuplicates + " baris duplikat dilewati. " : "") + "Kode KK dibuat otomatis oleh sistem." });
          setImportRows([]);
          setImportErrors([]);
          setImportDuplicateRows([]);
          setImportFileName("");
          await loadData();
        } catch (error: any) {
          setNotice({ type: "error", text: error?.message || "Impor gagal. Silakan periksa koneksi dan coba kembali." });
        } finally {
          setImporting(false);
        }
      },
    });
  }

  return { importFamilyRows };
}

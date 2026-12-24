import ExcelJS from "@xlvane/exceljs";
import { FAMILY_EXCEL_HEADERS } from "../constants/imports";
import type { Family, ImportRow } from "../types";
import { getFamilyHouseNumberError, isLikelyDuplicateFamily, normalizeImportedPhone } from "./family";

export type FamilyExcelPreview = {
  rows: ImportRow[];
  errors: string[];
  duplicateRows: string[];
};

export async function parseFamilyExcel(file: File, families: Family[]): Promise<FamilyExcelPreview> {
  const reject = (message: string): FamilyExcelPreview => ({ rows: [], errors: [message], duplicateRows: [] });
  if (!file.name.toLowerCase().endsWith(".xlsx")) return reject("Gunakan file Excel .xlsx.");
  if (file.size === 0) return reject("File Excel kosong.");
  if (file.size > 5 * 1024 * 1024) return reject("Ukuran file maksimal 5 MB.");

  try {
    // Periksa tanda tangan ZIP sebelum menyerahkan file ke parser XLSX.
    const signature = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    if (signature.length !== 4 || signature[0] !== 0x50 || signature[1] !== 0x4b || signature[2] !== 0x03 || signature[3] !== 0x04) {
      return reject("Isi file bukan arsip XLSX yang valid. Unduh templat resmi Portal RT.");
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await file.arrayBuffer());
    const worksheet = workbook.getWorksheet("Data Keluarga") || workbook.worksheets[0];
    if (!worksheet) return reject("Sheet Data Keluarga tidak ditemukan.");

    const headers = new Map<string, number>();
    let invalidHeader = false;
    worksheet.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => {
      const value = cell.value;
      if (col > FAMILY_EXCEL_HEADERS.length || typeof value !== "string") {
        invalidHeader = true;
        return;
      }
      const key = value.trim().toLowerCase();
      if (!FAMILY_EXCEL_HEADERS.includes(key as typeof FAMILY_EXCEL_HEADERS[number]) || headers.has(key)) {
        invalidHeader = true;
        return;
      }
      headers.set(key, col);
    });
    if (invalidHeader) return reject("Header tidak sesuai templat resmi atau terdapat nama kolom ganda.");
    if (!headers.has("nama_kepala_keluarga")) return reject("Kolom nama_kepala_keluarga wajib tersedia. Unduh templat resmi jika perlu.");

    const errors: string[] = [];
    const rows: ImportRow[] = [];
    const rowNumbers: number[] = [];
    let inspectedCells = 0;
    let tooManyRows = false;
    let unsafeContent = false;
    const populatedRows: { number: number; row: ReturnType<typeof worksheet.getRow> }[] = [];

    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1 || tooManyRows || unsafeContent) return;
      let hasData = false;
      row.eachCell({ includeEmpty: false }, (cell, col) => {
        const value = cell.value;
        if (value === null || value === undefined || String(value).trim() === "") return;
        hasData = true;
        inspectedCells++;
        if (col > FAMILY_EXCEL_HEADERS.length || inspectedCells > 4008 || (typeof value === "object" && value !== null) || (typeof value === "string" && value.length > 500)) unsafeContent = true;
      });
      if (hasData) {
        populatedRows.push({ number: rowNumber, row });
        if (populatedRows.length > 500) tooManyRows = true;
      }
    });
    if (tooManyRows) return reject("Maksimal 500 baris data keluarga. Baris kosong dan format Excel tidak dihitung.");
    if (inspectedCells > 4008) return reject("Jumlah sel terisi melebihi batas aman. Maksimal 500 baris dengan 8 kolom.");
    if (unsafeContent) return reject("Ditemukan isi sel yang tidak didukung, terlalu panjang, atau berupa formula/tautan. Gunakan nilai teks atau angka biasa.");

    for (const { number, row } of populatedRows) {
      const val = (key: string) => {
        const col = headers.get(key);
        return col ? row.getCell(col).value : null;
      };
      const str = (value: unknown) => value == null ? "" : String(value).trim();
      const name = str(val("nama_kepala_keluarga"));
      if (!name) {
        let hasData = false;
        row.eachCell({ includeEmpty: false }, (cell) => {
          if (cell.value != null && String(cell.value).trim() !== "") hasData = true;
        });
        if (hasData) errors.push("Baris " + number + ": nama kepala keluarga wajib diisi.");
        continue;
      }
      const tenure = (str(val("jenis_hunian")) || "tetap").toLowerCase();
      const status = (str(val("status_hunian")) || "aktif").toLowerCase();
      const rawCount = val("jumlah_anggota");
      const count = rawCount == null || rawCount === "" ? 1 : Number(rawCount);
      if (!["tetap", "kontrak"].includes(tenure)) errors.push("Baris " + number + ": jenis_hunian harus tetap atau kontrak.");
      if (!["aktif", "tidak_aktif"].includes(status)) errors.push("Baris " + number + ": status_hunian harus aktif atau tidak_aktif.");
      if (!Number.isInteger(count) || count < 1) errors.push("Baris " + number + ": jumlah_anggota harus angka minimal 1.");
      const houseNumber = str(val("no_rumah"));
      const houseNumberError = getFamilyHouseNumberError(houseNumber);
      if (houseNumberError) errors.push("Baris " + number + ": " + houseNumberError);
      rows.push({
        kode_kk: null,
        nama_kepala_keluarga: name,
        blok: str(val("blok")) || null,
        no_rumah: houseNumber || null,
        no_hp: normalizeImportedPhone(val("no_hp")),
        jenis_hunian: tenure === "kontrak" ? "kontrak" : "tetap",
        jumlah_anggota: Number.isInteger(count) && count > 0 ? count : 1,
        status_hunian: status === "tidak_aktif" ? "tidak_aktif" : "aktif",
        catatan: str(val("catatan")) || null
      });
      rowNumbers.push(number);
    }

    if (rows.length > 500) errors.push("Maksimal 500 keluarga per proses impor.");
    const acceptedRows: ImportRow[] = [];
    const duplicateRows: string[] = [];
    rows.forEach((candidate, index) => {
      const existingFamily = families.find(family => isLikelyDuplicateFamily(candidate, family));
      const earlierRow = acceptedRows.find(previous => isLikelyDuplicateFamily(candidate, previous));
      if (existingFamily || earlierRow) {
        const excelRow = rowNumbers[index] ?? index + 2;
        const matchedLabel = existingFamily ? "sudah ada di portal" : "berulang di dalam file Excel";
        duplicateRows.push(
          "Baris " + excelRow + ": " + candidate.nama_kepala_keluarga + " · Blok " + (candidate.blok || "—") + " · Rumah " + (candidate.no_rumah || "—") + " (" + matchedLabel + "), dilewati."
        );
        return;
      }
      acceptedRows.push(candidate);
    });

    if (!acceptedRows.length && !errors.length && !duplicateRows.length) {
      errors.push("Tidak ada baris data untuk diimpor.");
    }
    return { rows: acceptedRows, errors, duplicateRows };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "format tidak valid";
    return reject("File Excel tidak dapat dibaca: " + message);
  }
}

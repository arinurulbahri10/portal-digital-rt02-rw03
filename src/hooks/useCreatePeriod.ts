import type { Dispatch, FormEvent, SetStateAction } from "react";
import { supabase } from "../lib/supabase";
import type { Notice, Role } from "../types";
import { dateID } from "../utils/format";
import { buildPeriodCode } from "../utils/billingCodes";
import {
  deletePeriodRecipients,
  deletePeriodRecords,
  fetchExistingPeriodCodes,
  insertPeriodRecord,
  insertPeriodRecipients,
} from "../services/periodService";

type PeriodForm = {
  jenis_iuran_id: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
  tanggal_jatuh_tempo: string;
  target_penerima: string;
  kode_periode: string;
  nama_periode: string;
  nominal: string;
};

type PeriodFeeRow = {
  jenis_iuran_id: string;
  kode_periode: string;
  nama_periode: string;
  nominal: string;
};

type Props = {
  role: Role | null;
  periodForm: PeriodForm;
  periodFeeRows: PeriodFeeRow[];
  selectedRecipients: number[];
  types: any[];
  setPeriodForm: Dispatch<SetStateAction<PeriodForm>>;
  setPeriodFeeRows: Dispatch<SetStateAction<PeriodFeeRow[]>>;
  setSelectedRecipients: Dispatch<SetStateAction<number[]>>;
  setShowPeriodForm: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  loadData: () => Promise<void>;
};

export function useCreatePeriod({
  role,
  periodForm,
  periodFeeRows,
  selectedRecipients,
  types,
  setPeriodForm,
  setPeriodFeeRows,
  setSelectedRecipients,
  setShowPeriodForm,
  setNotice,
  loadData,
}: Props) {
  async function createPeriod(e: FormEvent) {
    e.preventDefault();
    if (!supabase || (role !== "super_admin" && role !== "bendahara")) return;

    const rows = periodFeeRows.map(row => ({
      ...row,
      jenis_iuran_id: row.jenis_iuran_id.trim(),
      kode_periode: buildPeriodCode(row.jenis_iuran_id, periodForm.tanggal_mulai, types),
      nama_periode: row.nama_periode.trim(),
      nominal: Number(row.nominal),
    }));

    if (!periodForm.tanggal_mulai || !periodForm.tanggal_akhir || periodForm.tanggal_akhir < periodForm.tanggal_mulai) {
      setNotice({ type: "error", text: "Tanggal mulai dan tanggal akhir periode tidak valid." });
      return;
    }
    if (periodForm.tanggal_jatuh_tempo && (periodForm.tanggal_jatuh_tempo < periodForm.tanggal_mulai || periodForm.tanggal_jatuh_tempo > periodForm.tanggal_akhir)) {
      setNotice({ type: "error", text: "Tanggal jatuh tempo harus berada dalam rentang tanggal periode." });
      return;
    }
    if (rows.length === 0 || rows.some(row => !row.jenis_iuran_id || !row.kode_periode || !row.nama_periode || !Number.isFinite(row.nominal) || row.nominal <= 0)) {
      setNotice({ type: "error", text: "Lengkapi jenis, kode, nama, dan nominal pada setiap jenis iuran." });
      return;
    }
    if (new Set(rows.map(row => row.jenis_iuran_id)).size !== rows.length) {
      setNotice({ type: "error", text: "Jenis iuran yang sama tidak boleh ditambahkan dua kali dalam satu bulan." });
      return;
    }
    const periodKeys = rows.map(row => row.jenis_iuran_id + "::" + row.kode_periode.toLowerCase());
    if (new Set(periodKeys).size !== rows.length) {
      setNotice({ type: "error", text: "Jenis iuran dan kode periode yang sama tidak boleh dimasukkan dua kali." });
      return;
    }
    if (periodForm.target_penerima === "kk_tertentu" && selectedRecipients.length === 0) {
      setNotice({ type: "error", text: "Pilih minimal satu KK penerima." });
      return;
    }

    const db = supabase;
    const generatedCodes = rows.map(row => row.kode_periode);
    const { data: existingCodes, error: codeCheckError } = await fetchExistingPeriodCodes(db, generatedCodes);
    if (codeCheckError) {
      setNotice({ type: "error", text: "Kode periode belum dapat diverifikasi: " + codeCheckError.message });
      return;
    }
    const duplicateCode = existingCodes?.find(item => rows.some(row =>
      String(row.jenis_iuran_id) === String(item.jenis_iuran_id) &&
      row.kode_periode.toLowerCase() === String(item.kode_periode).toLowerCase()
    ));
    if (duplicateCode) {
      setNotice({ type: "error", text: "Kode periode " + duplicateCode.kode_periode + " sudah digunakan untuk jenis iuran tersebut." });
      return;
    }

    const createdIds: number[] = [];
    for (const row of rows) {
      const payload = {
        jenis_iuran_id: Number(row.jenis_iuran_id),
        kode_periode: row.kode_periode,
        nama_periode: row.nama_periode,
        nominal: row.nominal,
        tanggal_mulai: periodForm.tanggal_mulai,
        tanggal_akhir: periodForm.tanggal_akhir,
        tanggal_jatuh_tempo: periodForm.tanggal_jatuh_tempo || null,
        target_penerima: periodForm.target_penerima,
      };
      const { data, error } = await insertPeriodRecord(db, payload);
      if (error) {
        let cleanupFailed = false;
        if (createdIds.length) {
          const { error: recipientCleanupError } = await deletePeriodRecipients(db, createdIds);
          const { error: periodCleanupError } = await deletePeriodRecords(db, createdIds);
          cleanupFailed = Boolean(recipientCleanupError || periodCleanupError);
        }
        await loadData();
        setNotice({
          type: "error",
          text: createdIds.length
            ? (cleanupFailed
              ? "Penyimpanan berhenti pada " + createdIds.length + " jenis. Pembersihan draft tidak sepenuhnya berhasil; periksa daftar periode. "
              : "Penyimpanan dibatalkan karena salah satu jenis gagal; draft yang sempat dibuat sudah dibersihkan. ") + error.message
            : error.message,
        });
        return;
      }

      createdIds.push(Number(data.id));
      if (periodForm.target_penerima === "kk_tertentu") {
        const { error: recipientError } = await insertPeriodRecipients(db, Number(data.id), selectedRecipients);
        if (recipientError) {
          const { error: recipientCleanupError } = await deletePeriodRecipients(db, createdIds);
          const { error: periodCleanupError } = await deletePeriodRecords(db, createdIds);
          await loadData();
          const cleanupFailed = Boolean(recipientCleanupError || periodCleanupError);
          setNotice({
            type: "error",
            text: cleanupFailed
              ? "Penerima gagal disimpan dan pembersihan draft tidak sepenuhnya berhasil. Periksa daftar periode sebelum mencoba lagi. " + recipientError.message
              : "Penerima gagal disimpan; draft yang dibuat dalam proses ini sudah dibersihkan. " + recipientError.message,
          });
          return;
        }
      }
    }

    setNotice({ type: "success", text: rows.length + " jenis iuran berhasil disimpan sebagai draft untuk periode " + dateID(periodForm.tanggal_mulai) + "." });
    setShowPeriodForm(false);
    setSelectedRecipients([]);
    setPeriodFeeRows([{ jenis_iuran_id: "", kode_periode: "", nama_periode: "", nominal: "" }]);
    setPeriodForm(current => ({ ...current, kode_periode: "", nama_periode: "", nominal: "" }));
    await loadData();
  }

  return { createPeriod };
}

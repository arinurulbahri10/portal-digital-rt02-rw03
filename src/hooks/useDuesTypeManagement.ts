import type { Dispatch, FormEvent, SetStateAction } from "react";
import type { Category, Notice, Role } from "../types";
import { supabase } from "../lib/supabase";
import { deleteDuesTypeRecord, fetchDuesTypeUsage, saveDuesTypeRecord, setDuesTypeActive } from "../services/duesTypeService";
import { buildDuesCode } from "../utils/billingCodes";

type DuesType = { id: number; kode_iuran: string; nama_iuran: string };
type DuesTypeForm = {
  nama_iuran: string;
  kode_iuran: string;
  kategori: string;
  frekuensi: string;
  kategori_kas_id: string;
  deskripsi: string;
  editingId: number | null;
};
type Confirmation = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type UseDuesTypeManagementInput = {
  role: Role | null;
  types: DuesType[];
  categories: Category[];
  typeForm: DuesTypeForm;
  setTypeForm: Dispatch<SetStateAction<DuesTypeForm>>;
  duesTypeSaving: boolean;
  setDuesTypeSaving: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: Confirmation) => void;
  loadData: () => Promise<void>;
};

export function useDuesTypeManagement({
  role, types, categories, typeForm, setTypeForm,
  duesTypeSaving, setDuesTypeSaving, setNotice, requestConfirmation, loadData,
}: UseDuesTypeManagementInput) {
  async function saveDuesType(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client || (role !== "super_admin" && role !== "bendahara") || duesTypeSaving) return;

    const nama_iuran = typeForm.nama_iuran.trim();
    const kode_iuran = buildDuesCode(nama_iuran);
    const kategori_kas_id = Number(typeForm.kategori_kas_id);

    if (!nama_iuran) { setNotice({ type: "error", text: "Nama jenis iuran wajib diisi." }); return; }
    if (!kode_iuran) { setNotice({ type: "error", text: "Kode iuran tidak dapat dibuat dari nama tersebut." }); return; }
    if (!["rutin", "kegiatan", "insidental"].includes(typeForm.kategori)) { setNotice({ type: "error", text: "Pilih tipe iuran yang valid." }); return; }
    if (!["bulanan", "tahunan", "sekali"].includes(typeForm.frekuensi)) { setNotice({ type: "error", text: "Pilih frekuensi iuran yang valid." }); return; }
    if (!Number.isInteger(kategori_kas_id) || !categories.some(item => item.id === kategori_kas_id && item.aktif && item.jenis_transaksi === "pemasukan")) {
      setNotice({ type: "error", text: "Pilih kategori kas pemasukan yang masih aktif." }); return;
    }
    if (types.some(item => item.kode_iuran === kode_iuran && item.id !== typeForm.editingId)) {
      setNotice({ type: "error", text: "Kode iuran sudah digunakan. Ubah nama jenis iuran agar kodenya berbeda." }); return;
    }

    setDuesTypeSaving(true);
    try {
      const payload = {
        nama_iuran, kode_iuran, kategori: typeForm.kategori, frekuensi: typeForm.frekuensi,
        kategori_kas_id, deskripsi: typeForm.deskripsi.trim() || null,
      };
      const result = await saveDuesTypeRecord(client, payload, typeForm.editingId);
      if (result.error) { setNotice({ type: "error", text: result.error.message }); return; }

      setNotice({ type: "success", text: typeForm.editingId ? "Jenis iuran berhasil diperbarui." : "Jenis iuran berhasil ditambahkan." });
      setTypeForm({ nama_iuran: "", kode_iuran: "", kategori: "insidental", frekuensi: "sekali", kategori_kas_id: "", deskripsi: "", editingId: null });
      await loadData();
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? "Gagal menyimpan jenis iuran: " + error.message : "Terjadi kesalahan saat menyimpan jenis iuran. Silakan coba lagi." });
    } finally {
      setDuesTypeSaving(false);
    }
  }

  async function toggleDuesType(id: number, aktif: boolean) {
    const client = supabase;
    if (!client || (role !== "super_admin" && role !== "bendahara")) return;
    const item = types.find(type => type.id === id);
    requestConfirmation({
      title: aktif ? "Nonaktifkan Jenis Tagihan?" : "Aktifkan Jenis Tagihan?",
      message: "Jenis tagihan " + (item?.nama_iuran || "ini") + (aktif ? " tidak akan tersedia untuk periode baru. Riwayat lama tetap dipertahankan." : " akan tersedia kembali untuk digunakan pada periode baru."),
      confirmLabel: aktif ? "Ya, Nonaktifkan" : "Ya, Aktifkan",
      tone: aktif ? "warning" : "primary",
      onConfirm: async () => {
        const { error } = await setDuesTypeActive(client, id, !aktif);
        if (error) { setNotice({ type: "error", text: error.message }); return; }
        setNotice({ type: "success", text: aktif ? "Jenis tagihan dinonaktifkan." : "Jenis tagihan diaktifkan kembali." });
        await loadData();
      },
    });
  }

  async function deleteDuesType(id: number, nama: string) {
    const client = supabase;
    if (!client || (role !== "super_admin" && role !== "bendahara")) return;
    const { data: used, error: checkError } = await fetchDuesTypeUsage(client, id);
    if (checkError) { setNotice({ type: "error", text: "Tidak dapat memeriksa riwayat penggunaan: " + checkError.message }); return; }
    if (used && used.length > 0) {
      setNotice({ type: "error", text: "Jenis tagihan ‘" + nama + "’ sudah digunakan pada periode. Nonaktifkan saja agar riwayat tetap aman." });
      return;
    }
    requestConfirmation({
      title: "Hapus Jenis Tagihan?",
      message: "Jenis tagihan ‘" + nama + "’ akan dihapus. Tindakan ini hanya tersedia jika belum pernah digunakan.",
      confirmLabel: "Ya, Hapus",
      tone: "danger",
      onConfirm: async () => {
        const { error } = await deleteDuesTypeRecord(client, id);
        if (error) { setNotice({ type: "error", text: error.message }); return; }
        setNotice({ type: "success", text: "Jenis iuran berhasil dihapus." });
        await loadData();
      },
    });
  }

  return { saveDuesType, toggleDuesType, deleteDuesType };
}

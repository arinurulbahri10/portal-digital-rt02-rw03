import type { Dispatch, SetStateAction } from "react";
import type { Category, Notice, Role } from "../types";
import { supabase } from "../lib/supabase";
import {
  addCashCategory,
  deleteCashCategory,
  setCashCategoryActive,
  updateCashCategory,
} from "../services/cashCategoryService";

type CategoryForm = {
  kode_kategori: string;
  nama_kategori: string;
  jenis_transaksi: string;
};

type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type UseCashCategoryManagementOptions = {
  role: Role | null;
  categories: Category[];
  categoryForm: CategoryForm;
  setCategoryForm: Dispatch<SetStateAction<CategoryForm>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: ConfirmationConfig) => void;
  loadData: () => void;
};

export function useCashCategoryManagement({
  role,
  categories,
  categoryForm,
  setCategoryForm,
  setNotice,
  requestConfirmation,
  loadData,
}: UseCashCategoryManagementOptions) {
  async function addCategory(event: { preventDefault: () => void }) {
    event.preventDefault();
    if (!supabase || role !== "super_admin") return;

    const kode = categoryForm.kode_kategori.trim().toUpperCase();
    const nama = categoryForm.nama_kategori.trim();
    if (!kode || !nama) {
      setNotice({ type: "error", text: "Kode dan Nama Kategori wajib diisi." });
      return;
    }

    const payload = {
      kode_kategori: kode,
      nama_kategori: nama,
      jenis_transaksi: categoryForm.jenis_transaksi,
      aktif: true,
    };
    const { error } = await addCashCategory(supabase, payload);
    if (error) {
      setNotice({ type: "error", text: error.message });
      return;
    }

    setNotice({ type: "success", text: "Kategori kas berhasil ditambahkan." });
    setCategoryForm({
      kode_kategori: "",
      nama_kategori: "",
      jenis_transaksi: "pemasukan",
    });
    loadData();
  }

  function toggleCategory(id: number, aktif: boolean) {
    if (!supabase || role !== "super_admin") return;
    const db = supabase;
    const category = categories.find((item) => item.id === id);
    requestConfirmation({
      title: aktif ? "Nonaktifkan Kategori Kas?" : "Aktifkan Kategori Kas?",
      message:
        "Kategori " +
        (category?.nama_kategori || "ini") +
        (aktif
          ? " tidak akan tersedia untuk transaksi baru. Riwayat transaksi tetap dipertahankan."
          : " akan tersedia kembali untuk transaksi baru."),
      confirmLabel: aktif ? "Ya, Nonaktifkan" : "Ya, Aktifkan",
      tone: aktif ? "warning" : "primary",
      onConfirm: async () => {
        const { error } = await setCashCategoryActive(db, id, !aktif);
        if (error) {
          setNotice({ type: "error", text: error.message });
        } else {
          setNotice({ type: "success", text: "Status kategori diperbarui." });
          loadData();
        }
      },
    });
  }

  async function updateCategory(
    id: number,
    payload: {
      kode_kategori: string;
      nama_kategori: string;
      jenis_transaksi: string;
    },
  ) {
    if (!supabase || role !== "super_admin") return;
    const { error } = await updateCashCategory(supabase, id, {
      kode_kategori: payload.kode_kategori.trim().toUpperCase(),
      nama_kategori: payload.nama_kategori.trim(),
      jenis_transaksi: payload.jenis_transaksi,
    });
    if (error) {
      setNotice({ type: "error", text: error.message });
    } else {
      setNotice({ type: "success", text: "Kategori kas berhasil diperbarui." });
      loadData();
    }
  }

  function deleteCategory(id: number, nama: string) {
    if (!supabase || role !== "super_admin") return;
    const db = supabase;
    requestConfirmation({
      title: "Hapus Kategori Kas?",
      message:
        "Kategori " +
        nama +
        " akan dihapus. Hanya kategori yang belum digunakan transaksi yang dapat dihapus.",
      confirmLabel: "Ya, Hapus",
      tone: "danger",
      onConfirm: async () => {
        const { error } = await deleteCashCategory(db, id);
        if (error) {
          setNotice({
            type: "error",
            text: "Kategori tidak dapat dihapus karena mungkin sudah digunakan transaksi.",
          });
        } else {
          setNotice({ type: "success", text: "Kategori kas berhasil dihapus." });
          loadData();
        }
      },
    });
  }

  return { addCategory, toggleCategory, updateCategory, deleteCategory };
}

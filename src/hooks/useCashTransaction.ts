import type { Dispatch, FormEvent, SetStateAction } from "react";
import type { Category, Notice, Role } from "../types";
import { supabase } from "../lib/supabase";
import { recordCashTransaction } from "../services/cashService";
import { money } from "../utils/format";

type CashForm = {
  transactionType: "pemasukan" | "pengeluaran" | "saldo_awal";
  categoryId: string;
  amount: string;
  date: string;
  method: string;
  note: string;
};

type Confirmation = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type UseCashTransactionInput = {
  role: Role | null;
  categories: Category[];
  cashForm: CashForm;
  setCashForm: Dispatch<SetStateAction<CashForm>>;
  setCashFormOpen: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  requestConfirmation: (config: Confirmation) => void;
  loadData: () => Promise<void>;
};

export function useCashTransaction({
  role,
  categories,
  cashForm,
  setCashForm,
  setCashFormOpen,
  setNotice,
  requestConfirmation,
  loadData,
}: UseCashTransactionInput) {
  async function recordCash(event: FormEvent) {
    event.preventDefault();
    const client = supabase;
    if (!client || (role !== "super_admin" && role !== "bendahara")) return;

    const category = categories.find(item => item.id === Number(cashForm.categoryId));
    if (!category) {
      setNotice({ type: "error", text: "Kategori wajib dipilih sesuai jenis transaksi." });
      return;
    }
    if (category.jenis_transaksi !== cashForm.transactionType) {
      setNotice({ type: "error", text: "Kategori tidak sesuai dengan jenis transaksi yang dipilih." });
      return;
    }
    if (!Number.isFinite(Number(cashForm.amount)) || Number(cashForm.amount) <= 0) {
      setNotice({ type: "error", text: "Nominal wajib diisi dengan angka lebih dari 0." });
      return;
    }
    if (!cashForm.date) {
      setNotice({ type: "error", text: "Tanggal wajib diisi." });
      return;
    }
    if (!cashForm.note.trim()) {
      setNotice({ type: "error", text: "Keterangan wajib diisi." });
      return;
    }

    const amount = Number(cashForm.amount);
    const date = cashForm.date;
    const method = cashForm.method;
    const note = cashForm.note.trim();

    requestConfirmation({
      title: "Konfirmasi Transaksi Kas",
      message: "Periksa kembali transaksi yang akan dicatat ke Buku Kas.",
      details: [
        "Jenis: " + (category.jenis_transaksi === "pemasukan" ? "Pemasukan" : category.jenis_transaksi === "pengeluaran" ? "Pengeluaran" : "Saldo Awal"),
        "Kategori: " + category.nama_kategori,
        "Nominal: " + money(amount),
        "Tanggal: " + date,
        "Metode: " + method,
        "Keterangan: " + note,
      ],
      confirmLabel: "Ya, Catat Transaksi",
      tone: "primary",
      onConfirm: async () => {
        const { error } = await recordCashTransaction(client, {
          categoryId: category.id,
          transactionType: category.jenis_transaksi,
          amount,
          date,
          method,
          note: note || null,
        });
        if (error) {
          setNotice({ type: "error", text: error.message });
        } else {
          setNotice({ type: "success", text: "Transaksi kas berhasil dicatat." });
          setCashForm(current => ({ ...current, amount: "", note: "" }));
          setCashFormOpen(false);
          await loadData();
        }
      },
    });
  }

  return { recordCash };
}

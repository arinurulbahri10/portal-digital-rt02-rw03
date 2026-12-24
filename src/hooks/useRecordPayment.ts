import type { Dispatch, SetStateAction } from "react";
import type { Bill, Family, Notice, Role } from "../types";
import type { Receipt as ReceiptData } from "../types";
import { supabase } from "../lib/supabase";
import { recordBatchPayment, fetchPaymentBatchReceipt } from "../services/paymentService";

type SelectedPaymentItem = {
  bill: Bill;
  amount: number;
  after: number;
  remaining: number;
  type: string;
  period: string;
};

type PaymentForm = {
  billId: string;
  amount: string;
  method: string;
  date: string;
  note: string;
};

type Props = {
  role: Role | null;
  selectedPaymentItems: SelectedPaymentItem[];
  selectedPaymentBill: Bill | null;
  selectedPaymentFamily: Family | null;
  selectedPaymentAmount: number;
  paymentForm: PaymentForm;
  paymentSaving: boolean;
  setPaymentSaving: Dispatch<SetStateAction<boolean>>;
  setPaymentForm: Dispatch<SetStateAction<PaymentForm>>;
  setSelectedPaymentBillIds: Dispatch<SetStateAction<number[]>>;
  setPaymentAmounts: Dispatch<SetStateAction<Record<number, string>>>;
  setPaymentConfirmOpen: Dispatch<SetStateAction<boolean>>;
  setReceipt: Dispatch<SetStateAction<ReceiptData | null>>;
  setReceiptOpen: Dispatch<SetStateAction<boolean>>;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  familyName: (id: number) => string;
  loadData: () => Promise<void>;
};

export function useRecordPayment({
  role,
  selectedPaymentItems,
  selectedPaymentBill,
  selectedPaymentFamily,
  selectedPaymentAmount,
  paymentForm,
  paymentSaving,
  setPaymentSaving,
  setPaymentForm,
  setSelectedPaymentBillIds,
  setPaymentAmounts,
  setPaymentConfirmOpen,
  setReceipt,
  setReceiptOpen,
  setNotice,
  familyName,
  loadData,
}: Props) {
  async function recordPayment() {
    const client = supabase;
    if (!client || (role !== "super_admin" && role !== "bendahara" && role !== "petugas") || !selectedPaymentItems.length || paymentSaving) return;
    const invalid = selectedPaymentItems.find(item =>
      !Number.isFinite(item.amount) || item.amount <= 0 || item.amount > item.remaining
    );
    if (invalid) {
      setPaymentConfirmOpen(false);
      setNotice({ type: "error", text: "Nominal pembayaran tidak valid untuk " + invalid.period + "." });
      return;
    }

    setPaymentSaving(true);
    const items = selectedPaymentItems.map(item => ({
      tagihan_iuran_id: item.bill.id,
      nominal_bayar: item.amount,
    }));
    let batchId: number;
    try {
      const { data, error } = await recordBatchPayment(client, {
        items,
        method: paymentForm.method,
        note: paymentForm.note.trim() || null,
        date: paymentForm.date,
      });
      if (error) {
        setPaymentSaving(false);
        setNotice({ type: "error", text: error.message });
        return;
      }
      if (data === null) {
        setPaymentSaving(false);
        setNotice({ type: "error", text: "ID pembayaran tidak diterima dari server." });
        return;
      }
      batchId = data;
    } catch (error) {
      setPaymentSaving(false);
      setNotice({
        type: "error",
        text: error instanceof Error
          ? "Gagal mencatat pembayaran: " + error.message
          : "Terjadi kesalahan saat mencatat pembayaran.",
      });
      return;
    }

    let batch: Awaited<ReturnType<typeof fetchPaymentBatchReceipt>>["data"] = null;
    let batchErrorMessage: string | null = null;
    try {
      const receiptResult = await fetchPaymentBatchReceipt(client, batchId);
      batch = receiptResult.data;
      batchErrorMessage = receiptResult.error?.message || null;
    } catch (error) {
      batchErrorMessage = error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat memuat data kwitansi.";
    }

    const receiptItems = selectedPaymentItems.map(item => ({
      name: item.type + " · " + item.period,
      amount: item.amount,
      billTotal: Number(item.bill.nominal_tagihan),
      remaining: item.after,
      status: item.after <= 0 ? "LUNAS" : "PEMBAYARAN SEBAGIAN",
    }));
    const remaining = receiptItems.reduce((total, item) => total + item.remaining, 0);
    const allPaid = receiptItems.every(item => item.remaining <= 0);
    const firstBill = selectedPaymentBill;
    if (!firstBill) {
      setPaymentSaving(false);
      setNotice({ type: "error", text: "Data tagihan tidak ditemukan setelah pembayaran." });
      await loadData();
      return;
    }

    setNotice({
      type: "success",
      text: "Pembayaran gabungan " + receiptItems.length + " tagihan berhasil dicatat dan disinkronkan ke Buku Kas.",
    });
    setReceipt({
      batchId: Number(batchId),
      number: batch?.nomor_kwitansi || ("KWT-" + batchId),
      date: batch?.tanggal_bayar || paymentForm.date,
      family: familyName(firstBill.id_kk),
      code: selectedPaymentFamily?.kode_kk || String(firstBill.id_kk),
      period: receiptItems.map(item => item.name).join(", "),
      amount: Number(batch?.total_nominal || selectedPaymentAmount),
      method: paymentForm.method,
      status: "TERCATAT",
      billStatus: allPaid ? "LUNAS" : "PEMBAYARAN SEBAGIAN",
      remaining,
      billTotal: receiptItems.reduce((total, item) => total + item.billTotal, 0),
      items: receiptItems,
    });
    setReceiptOpen(true);
    if (batchErrorMessage) {
      setNotice({
        type: "error",
        text: "Pembayaran tercatat, tetapi nomor kwitansi belum dapat dimuat: " + batchErrorMessage,
      });
    }
    setPaymentForm(current => ({
      billId: "",
      amount: "",
      method: current.method,
      date: current.date,
      note: "",
    }));
    setSelectedPaymentBillIds([]);
    setPaymentAmounts({});
    setPaymentConfirmOpen(false);
    setPaymentSaving(false);
    await loadData();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return { recordPayment };
}

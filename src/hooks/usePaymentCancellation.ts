import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Notice, Payment, Role } from "../types";
import { money } from "../utils/format";
import { cancelPaymentRecord } from "../services/paymentService";

type ConfirmationConfig = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel: string;
  tone?: "danger" | "warning" | "primary";
  onConfirm: () => void;
};

type Options = {
  supabase: SupabaseClient | null;
  role: Role | null;
  payments: Payment[];
  setNotice: (notice: Notice) => void;
  requestConfirmation: (config: ConfirmationConfig) => void;
  loadData: () => Promise<void>;
};

export function usePaymentCancellation({
  supabase,
  role,
  payments,
  setNotice,
  requestConfirmation,
  loadData,
}: Options) {
  const [cancelReasonPayment, setCancelReasonPayment] = useState<Payment | null>(null);
  const [cancelReasonDraft, setCancelReasonDraft] = useState("");

  function confirmCancelPayment(payment: Payment, cleanReason = "") {
    const batchId = (payment as Payment & { batch_id?: number }).batch_id;
    const isBatch = Boolean(batchId);
    const relatedPayments = isBatch
      ? payments.filter(
          (item) =>
            item.batch_id === batchId &&
            String(item.status_pembayaran || "").toLowerCase() === "tercatat",
        )
      : [payment];
    const displayedTotal = relatedPayments.reduce(
      (sum, item) => sum + Number(item.nominal_bayar || 0),
      0,
    );
    requestConfirmation({
      title: "Batalkan Pembayaran?",
      message: isBatch
        ? "Pembatalan akan menonaktifkan seluruh rincian dalam satu kwitansi gabungan dan mengoreksi transaksi terkait di Buku Kas."
        : "Pembayaran tunggal ini akan dibatalkan dan transaksi terkait di Buku Kas akan dikoreksi.",
      details: [
        "Kwitansi: " + (payment.nomor_bukti || "—"),
        "Jumlah rincian: " + relatedPayments.length,
        "Total nominal: " + money(displayedTotal),
        "Alasan: " + cleanReason,
      ],
      confirmLabel: "Ya, Batalkan Pembayaran",
      tone: "danger",
      onConfirm: async () => {
        if (!supabase) return;
        const { error } = await cancelPaymentRecord(supabase, {
          paymentId: payment.id,
          batchId,
          reason: cleanReason,
        });
        if (error) {
          setNotice({ type: "error", text: "Pembatalan gagal: " + error.message });
          return;
        }
        setNotice({
          type: "success",
          text: isBatch
            ? "Pembayaran gabungan berhasil dibatalkan. Buku Kas dan sisa tagihan diperbarui."
            : "Pembayaran tunggal berhasil dibatalkan. Buku Kas dan sisa tagihan diperbarui.",
        });
        await loadData();
      },
    });
  }

  function requestCancelPayment(payment: Payment) {
    if (role !== "super_admin") {
      setNotice({ type: "error", text: "Hanya Super Admin yang dapat membatalkan pembayaran." });
      return;
    }
    if (String(payment.status_pembayaran || "").toLowerCase() !== "tercatat") {
      setNotice({ type: "error", text: "Pembayaran ini sudah dibatalkan atau tidak aktif." });
      return;
    }
    setCancelReasonPayment(payment);
    setCancelReasonDraft("");
  }

  function submitCancelReason() {
    if (!cancelReasonPayment) return;
    const reason = cancelReasonDraft.trim();
    if (reason.length <= 5) {
      setNotice({ type: "error", text: "Alasan pembatalan wajib lebih dari 5 karakter (minimal 6 karakter)." });
      return;
    }
    const payment = cancelReasonPayment;
    setCancelReasonPayment(null);
    setCancelReasonDraft("");
    confirmCancelPayment(payment, reason);
  }

  return {
    cancelReasonPayment,
    setCancelReasonPayment,
    cancelReasonDraft,
    setCancelReasonDraft,
    requestCancelPayment,
    submitCancelReason,
  };
}

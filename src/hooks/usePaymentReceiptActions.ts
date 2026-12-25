import type { Dispatch, SetStateAction } from "react";
import type { Bill, Family, Payment, Period, Receipt } from "../types";
import { buildReceiptBlob, buildReceiptShareMessage } from "../utils/receiptExport";

type Notice = { type: "success" | "error" | "warning"; text: string };

type UsePaymentReceiptActionsParams = {
  receipt: Receipt | null;
  setReceipt: Dispatch<SetStateAction<Receipt | null>>;
  setReceiptOpen: Dispatch<SetStateAction<boolean>>;
  setNotice: (notice: Notice) => void;
  payments: Payment[];
  bills: Bill[];
  families: Family[];
  periods: Period[];
  types: any[];
};

export function usePaymentReceiptActions({
  receipt,
  setReceipt,
  setReceiptOpen,
  setNotice,
  payments,
  bills,
  families,
  periods,
  types,
}: UsePaymentReceiptActionsParams) {
  const familyName = (id: number) =>
    families.find((family) => family.id_kk === id)?.nama_kepala_keluarga || "Keluarga";

  async function downloadReceiptPNG() {
    if (!receipt) return;
    const blob = await buildReceiptBlob(receipt);
    if (!blob) {
      setNotice({ type: "error", text: "Gagal membuat gambar kwitansi." });
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = receipt.number + ".png";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function shareReceiptWhatsApp() {
    if (!receipt) return;
    const message = buildReceiptShareMessage(receipt);
    const blob = await buildReceiptBlob(receipt);
    if (blob) {
      const file = new File([blob], receipt.number + ".png", { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Kwitansi " + receipt.number, text: message });
          return;
        } catch (error) {
          if ((error as Error).name === "AbortError") return;
        }
      }
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
    setNotice({
      type: "success",
      text: "WhatsApp dibuka dengan rincian pembayaran. Jika gambar tidak ikut terlampir, unduh PNG kwitansi lalu lampirkan di WhatsApp.",
    });
  }

  function openPaymentReceipt(payment: Payment) {
    if (String(payment.status_pembayaran || "").toLowerCase() !== "tercatat") {
      setNotice({
        type: "error",
        text: "Transaksi ini sudah dibatalkan dan tidak dapat dibuka sebagai kwitansi pembayaran sah.",
      });
      return;
    }

    const bill = bills.find((item) => item.id === payment.tagihan_iuran_id);
    if (!bill) return;
    const family = families.find((item) => item.id_kk === bill.id_kk);
    // Batch identity is authoritative; receipt number is only a legacy fallback.
    const batchId = payment.batch_id;
    const sameReceipt = batchId
      ? payments.filter(
          (item) =>
            item.batch_id === batchId &&
            String(item.status_pembayaran || "").toLowerCase() === "tercatat",
        )
      : payment.nomor_bukti
        ? payments.filter(
            (item) =>
              !item.batch_id &&
              item.nomor_bukti === payment.nomor_bukti &&
              String(item.status_pembayaran || "").toLowerCase() === "tercatat",
          )
        : [payment];

    const receiptItems = sameReceipt
      .map((row) => {
        const rowBill = bills.find((item) => item.id === row.tagihan_iuran_id);
        if (!rowBill) return null;
        const cumulative = payments
          .filter((item) => {
            if (
              item.tagihan_iuran_id !== rowBill.id ||
              String(item.status_pembayaran || "").toLowerCase() !== "tercatat"
            ) return false;
            if (item.tanggal_bayar < row.tanggal_bayar) return true;
            if (item.tanggal_bayar > row.tanggal_bayar) return false;

            // Batch detail IDs are synthetic negative IDs in the UI mapper.
            // Compare batch headers instead so detail insertion order cannot
            // reverse the chronological order of same-day batch payments.
            if (row.batch_id != null && item.batch_id != null) {
              return item.batch_id <= row.batch_id;
            }

            // Preserve legacy ordering for standalone payments and mixed
            // legacy/batch records where no shared sequence is available.
            return item.id <= row.id;
          })
          .reduce((sum, item) => sum + Number(item.nominal_bayar || 0), 0);
        const total = Number(rowBill.nominal_tagihan);
        const period = periods.find((item) => item.id === rowBill.periode_iuran_id);
        const type = types.find((item) => item.id === period?.jenis_iuran_id)?.nama_iuran || "Iuran";
        const remaining = Math.max(0, total - cumulative);
        return {
          name: type + " · " + (period?.nama_periode || "Periode"),
          amount: Number(row.nominal_bayar),
          billTotal: total,
          remaining,
          status: remaining <= 0 ? "LUNAS" : "PEMBAYARAN SEBAGIAN",
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (!receiptItems.length) {
      setNotice({ type: "error", text: "Tidak ada rincian pembayaran aktif pada kwitansi ini." });
      return;
    }

    const amount = receiptItems.reduce((sum, item) => sum + item.amount, 0);
    const remaining = receiptItems.reduce((sum, item) => sum + item.remaining, 0);
    const allPaid = receiptItems.every((item) => item.remaining <= 0);
    setReceipt({
      batchId: batchId ?? Math.abs(payment.id),
      number: payment.nomor_bukti || "KWT-" + Math.abs(payment.id),
      date: payment.tanggal_bayar,
      family: familyName(bill.id_kk),
      code: family?.kode_kk || String(bill.id_kk),
      period: receiptItems.map((item) => item.name).join(", "),
      amount,
      method: payment.metode_pembayaran,
      status: "TERCATAT",
      billStatus: allPaid ? "LUNAS" : "PEMBAYARAN SEBAGIAN",
      remaining,
      billTotal: receiptItems.reduce((sum, item) => sum + item.billTotal, 0),
      items: receiptItems,
    });
    setReceiptOpen(true);
  }

  return { downloadReceiptPNG, shareReceiptWhatsApp, openPaymentReceipt };
}

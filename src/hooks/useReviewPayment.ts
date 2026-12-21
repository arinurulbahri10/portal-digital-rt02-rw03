import type { Dispatch, SetStateAction } from "react";
import type { FormEvent } from "react";
import type { Notice } from "../types";

type SelectedPaymentItem = {
  amount: number;
  remaining: number;
  type: string;
  period: string;
};

type Props = {
  selectedPaymentItems: SelectedPaymentItem[];
  paymentDate: string;
  setNotice: Dispatch<SetStateAction<Notice | null>>;
  setPaymentConfirmOpen: Dispatch<SetStateAction<boolean>>;
};

export function useReviewPayment({
  selectedPaymentItems,
  paymentDate,
  setNotice,
  setPaymentConfirmOpen,
}: Props) {
  function reviewPayment(event: FormEvent) {
    event.preventDefault();

    if (!selectedPaymentItems.length) {
      setNotice({ type: "error", text: "Pilih minimal satu tagihan." });
      return;
    }

    const invalid = selectedPaymentItems.find(item =>
      !Number.isFinite(item.amount) || item.amount <= 0 || item.amount > item.remaining
    );

    if (invalid) {
      setNotice({
        type: "error",
        text: "Periksa nominal " + invalid.type + " · " + invalid.period + ". Nominal harus lebih dari nol dan tidak melebihi sisa tagihan.",
      });
      return;
    }

    if (!paymentDate) {
      setNotice({ type: "error", text: "Tanggal pembayaran wajib diisi." });
      return;
    }

    setPaymentConfirmOpen(true);
  }

  return { reviewPayment };
}

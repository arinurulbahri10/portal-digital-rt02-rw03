import type { Bill } from "../types";

export function getBillRemaining(bill: Bill, paidAmount: number): number {
  return Math.max(0, Number(bill.nominal_tagihan) - paidAmount);
}

export function getBillStatusLabel(
  bill: Bill,
  paidAmount: number,
  today: string,
): string {
  const remaining = getBillRemaining(bill, paidAmount);
  if (remaining === 0) return "Lunas";
  if (paidAmount > 0) return "Bayar sebagian";
  if (bill.tanggal_jatuh_tempo && bill.tanggal_jatuh_tempo < today) return "Terlambat";
  return "Belum bayar";
}

export function getBillStatusClass(
  bill: Bill,
  paidAmount: number,
  today: string,
): string {
  const status = getBillStatusLabel(bill, paidAmount, today);
  if (status === "Lunas") return "payment-paid";
  if (status === "Bayar sebagian") return "payment-partial";
  return "payment-unpaid";
}

export function getPaymentPickerStatus(
  bill: Bill,
  paidAmount: number,
  today: string,
): { label: string; className: string } {
  const label = getBillStatusLabel(bill, paidAmount, today);
  const className = label === "Bayar sebagian"
    ? "is-partial"
    : label === "Terlambat"
      ? "is-overdue"
      : label === "Lunas"
        ? "is-paid"
        : "is-unpaid";

  return { label, className };
}

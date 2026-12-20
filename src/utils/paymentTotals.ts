import type { Payment } from "../types";

/** Aggregate recorded payment amounts by their linked bill. */
export function calculatePaidByBill(payments: Payment[]): Record<number, number> {
  return payments
    .filter((payment) => payment.status_pembayaran === "tercatat")
    .reduce((totals, payment) => ({
      ...totals,
      [payment.tagihan_iuran_id]:
        (totals[payment.tagihan_iuran_id] || 0) + Number(payment.nominal_bayar),
    }), {} as Record<number, number>);
}

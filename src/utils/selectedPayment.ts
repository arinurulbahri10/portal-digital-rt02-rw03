import type { Bill, Period } from "../types";

type FeeType = { id: number; nama_iuran: string };

export function calculateSelectedPaymentItems(
  bills: Bill[],
  paidByBill: Record<number, number>,
  paymentAmounts: Record<number, string>,
  periods: Period[],
  types: FeeType[],
) {
  const items = bills.map((bill) => {
    const paid = paidByBill[bill.id] || 0;
    const remaining = Math.max(0, Number(bill.nominal_tagihan) - paid);
    const amount = Number(paymentAmounts[bill.id] ?? remaining);
    const period = periods.find((item) => item.id === bill.periode_iuran_id);
    const type = types.find((item) => item.id === period?.jenis_iuran_id)?.nama_iuran || "Iuran";

    return {
      bill,
      paid,
      remaining,
      amount,
      after: Math.max(0, remaining - amount),
      period: period?.nama_periode || "Periode",
      type,
    };
  });

  return {
    items,
    remaining: items.reduce((total, item) => total + item.remaining, 0),
    amount: items.reduce((total, item) => total + (Number.isFinite(item.amount) ? item.amount : 0), 0),
    after: items.reduce((total, item) => total + item.after, 0),
  };
}

import type { Payment } from "../types";

/**
 * Present each batch as one history event while retaining its detail rows.
 * Legacy single payments remain individual events.
 */
export function groupPaymentHistory(payments: Payment[]): Payment[][] {
  const groups = new Map<string, Payment[]>();
  for (const payment of payments) {
    const key = payment.batch_id
      ? `batch:${payment.batch_id}`
      : `payment:${payment.id}`;
    const current = groups.get(key);
    if (current) current.push(payment);
    else groups.set(key, [payment]);
  }
  return [...groups.values()].sort((a, b) => {
    const dateOrder = b[0].tanggal_bayar.localeCompare(a[0].tanggal_bayar);
    return dateOrder || Math.abs(b[0].id) - Math.abs(a[0].id);
  });
}

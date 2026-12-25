import type { Cash } from "../types";

export type GroupedCashTransaction = {
  key: string;
  item: Cash;
  nominal: number;
  count: number;
};

/** Combine cash ledger rows created by one payment batch into one display transaction. */
export function groupCashTransactions(items: Cash[]): GroupedCashTransaction[] {
  const groups = new Map<string, GroupedCashTransaction>();
  for (const item of items) {
    const key = item.pembayaran_iuran_batch_id != null
      ? `batch:${item.pembayaran_iuran_batch_id}`
      : `cash:${item.id}`;
    const existing = groups.get(key);
    if (existing) {
      existing.nominal += Number(item.nominal) || 0;
      existing.count += 1;
    } else {
      groups.set(key, {
        key,
        item,
        nominal: Number(item.nominal) || 0,
        count: 1,
      });
    }
  }
  return [...groups.values()];
}

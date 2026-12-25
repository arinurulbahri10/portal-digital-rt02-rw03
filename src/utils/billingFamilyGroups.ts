import type { Bill } from "../types";

export type BillingFamilyGroup = { id_kk: number; bills: Bill[] };

/** Groups visible bills by household. Call with bills already scoped to one month. */
export function groupBillsByFamily(bills: Bill[]): BillingFamilyGroup[] {
  const groups = new Map<number, Bill[]>();
  for (const bill of bills) {
    const group = groups.get(bill.id_kk) || [];
    group.push(bill);
    groups.set(bill.id_kk, group);
  }
  return [...groups.entries()].map(([id_kk, items]) => ({
    id_kk,
    bills: [...items].sort((a, b) => a.periode_iuran_id - b.periode_iuran_id || a.id - b.id),
  }));
}

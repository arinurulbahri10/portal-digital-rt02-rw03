import { useCallback } from "react";
import type { Bill } from "../types";
import { getBillRemaining, getBillStatusClass, getBillStatusLabel } from "../utils/billStatus";

type UseBillStatusParams = {
  paidByBill: Record<number, number>;
  today: string;
};

/**
 * Keeps per-bill remaining amounts and status presentation derived from the
 * same payment totals and Jakarta date used by the billing page.
 */
export function useBillStatus({ paidByBill, today }: UseBillStatusParams) {
  const remainingForBill = useCallback(
    (bill: Bill) => getBillRemaining(bill, paidByBill[bill.id] || 0),
    [paidByBill],
  );

  const billStatusLabel = useCallback(
    (bill: Bill) => getBillStatusLabel(bill, paidByBill[bill.id] || 0, today),
    [paidByBill, today],
  );

  const billStatusClass = useCallback(
    (bill: Bill) => getBillStatusClass(bill, paidByBill[bill.id] || 0, today),
    [paidByBill, today],
  );

  return { remainingForBill, billStatusLabel, billStatusClass };
}

import { useMemo } from "react";
import type { Bill, Family, Payment } from "../types";
import { calculateSelectedFamilySummary } from "../utils/selectedFamilySummary";

type UseSelectedFamilySummaryInput = {
  families: Family[];
  bills: Bill[];
  payments: Payment[];
  paidByBill: Record<number, number>;
  selectedFamilyId: number | null;
};

export function useSelectedFamilySummary({
  families,
  bills,
  payments,
  paidByBill,
  selectedFamilyId,
}: UseSelectedFamilySummaryInput) {
  return useMemo(
    () => calculateSelectedFamilySummary({
      families,
      bills,
      payments,
      paidByBill,
      selectedFamilyId,
    }),
    [families, bills, payments, paidByBill, selectedFamilyId]
  );
}

import { useMemo } from "react";
import type { Bill, Family, Period } from "../types";
import { calculateSelectedPaymentItems } from "../utils/selectedPayment";

type FeeType = { id: number; nama_iuran: string };

interface UseSelectedPaymentParams {
  selectedBillIds: number[];
  bills: Bill[];
  families: Family[];
  periods: Period[];
  paidByBill: Record<number, number>;
  paymentAmounts: Record<number, string>;
  types: FeeType[];
}

/**
 * Derives the selected bills, family, period and payment totals for the
 * payment confirmation workflow. Keeps selection calculations out of App.
 */
export function useSelectedPayment({
  selectedBillIds,
  bills,
  families,
  periods,
  paidByBill,
  paymentAmounts,
  types,
}: UseSelectedPaymentParams) {
  const selectedBills = useMemo(
    () => selectedBillIds
      .map((id) => bills.find((bill) => bill.id === id))
      .filter((bill): bill is Bill => Boolean(bill)),
    [selectedBillIds, bills],
  );

  const selectedBill = selectedBills[0] ?? null;
  const selectedFamily = selectedBill
    ? families.find((family) => family.id_kk === selectedBill.id_kk) ?? null
    : null;
  const selectedPeriod = selectedBill
    ? periods.find((period) => period.id === selectedBill.periode_iuran_id) ?? null
    : null;

  const calculation = useMemo(
    () => calculateSelectedPaymentItems(selectedBills, paidByBill, paymentAmounts, periods, types),
    [selectedBills, paidByBill, paymentAmounts, periods, types],
  );

  return {
    selectedBills,
    selectedBill,
    selectedFamily,
    selectedPeriod,
    selectedItems: calculation.items,
    selectedRemaining: calculation.remaining,
    selectedAmount: calculation.amount,
    selectedAfter: calculation.after,
  };
}

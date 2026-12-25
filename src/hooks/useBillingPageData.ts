import { useMemo } from "react";
import type { Bill, Family, Payment, Period } from "../types";
import { calculateBillingOverview } from "../utils/billingOverview";
import { calculateBillingPeriodSelection } from "../utils/billingPeriodSelection";
import { filterBills } from "../utils/recordFilters";

interface UseBillingPageDataParams {
  periods: Period[];
  selectedPeriodId: number | null;
  bills: Bill[];
  payments: Payment[];
  families: Family[];
  paidByBill: Record<number, number>;
  today: string;
  billSearch: string;
  billStatusFilter: string;
}

/** Keeps the monthly Iuran workspace and its bills on the same period scope. */
export function useBillingPageData({
  periods,
  selectedPeriodId,
  bills,
  payments,
  families,
  paidByBill,
  today,
  billSearch,
  billStatusFilter,
}: UseBillingPageDataParams) {
  const periodSelection = useMemo(
    () => calculateBillingPeriodSelection(periods, selectedPeriodId),
    [periods, selectedPeriodId],
  );

  const selectedMonthPeriodIds = useMemo(
    () => new Set(periodSelection.selectedMonthPeriods.map((period) => period.id)),
    [periodSelection.selectedMonthPeriods],
  );

  const selectedPeriodBills = useMemo(
    () => selectedMonthPeriodIds.size
      ? bills.filter((bill) => selectedMonthPeriodIds.has(bill.periode_iuran_id))
      : [],
    [bills, selectedMonthPeriodIds],
  );

  const billingOverview = useMemo(
    () => calculateBillingOverview(selectedPeriodBills, bills, payments, paidByBill, today),
    [selectedPeriodBills, bills, payments, paidByBill, today],
  );

  const filteredBills = useMemo(
    () => filterBills(selectedPeriodBills, families, periods, paidByBill, billSearch, billStatusFilter, today),
    [selectedPeriodBills, families, periods, paidByBill, billSearch, billStatusFilter, today],
  );

  return {
    ...periodSelection,
    selectedPeriodBills,
    ...billingOverview,
    filteredBills,
  };
}

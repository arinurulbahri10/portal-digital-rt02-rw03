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

/**
 * Composes billing-period selection, period summaries and bill filtering
 * for the billing page without owning UI state or database operations.
 */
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

  const selectedPeriodBills = useMemo(
    () => periodSelection.selectedPeriod
      ? bills.filter((bill) => bill.periode_iuran_id === periodSelection.selectedPeriod?.id)
      : [],
    [bills, periodSelection.selectedPeriod],
  );

  const billingOverview = useMemo(
    () => calculateBillingOverview(selectedPeriodBills, bills, payments, paidByBill, today),
    [selectedPeriodBills, bills, payments, paidByBill, today],
  );

  const filteredBills = useMemo(
    () => filterBills(selectedPeriodBills, families, periods, paidByBill, billSearch, billStatusFilter),
    [selectedPeriodBills, families, periods, paidByBill, billSearch, billStatusFilter],
  );

  return {
    ...periodSelection,
    selectedPeriodBills,
    ...billingOverview,
    filteredBills,
  };
}

import { useMemo } from "react";
import type { Cash, Category } from "../types";
import { calculateCashReport } from "../utils/cashReport";
import { calculateFinanceOverview } from "../utils/financeOverview";
import { filterCashTransactions } from "../utils/recordFilters";

interface UseCashPageDataParams {
  cash: Cash[];
  categories: Category[];
  currentMonth: string;
  reportMonth: string;
  cashSearch: string;
  cashTypeFilter: string;
  cashCategoryFilter: string;
}

/**
 * Composes memoized cash overview, report-period calculations and transaction
 * filtering for the cash page without owning UI state or database operations.
 */
export function useCashPageData({
  cash,
  categories,
  currentMonth,
  reportMonth,
  cashSearch,
  cashTypeFilter,
  cashCategoryFilter,
}: UseCashPageDataParams) {
  const financeOverview = useMemo(
    () => calculateFinanceOverview(cash, categories, currentMonth),
    [cash, categories, currentMonth],
  );

  const cashReport = useMemo(
    () => calculateCashReport(cash, reportMonth, financeOverview.opening),
    [cash, reportMonth, financeOverview.opening],
  );

  const filteredCash = useMemo(
    () => filterCashTransactions(
      cash,
      categories,
      cashSearch,
      cashTypeFilter,
      cashCategoryFilter,
    ),
    [cash, categories, cashSearch, cashTypeFilter, cashCategoryFilter],
  );

  return {
    ...financeOverview,
    ...cashReport,
    filteredCash,
  };
}

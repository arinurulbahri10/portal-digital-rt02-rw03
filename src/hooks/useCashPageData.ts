import type { Cash, Category } from "../types";
import { calculateCashReport } from "../utils/cashReport";
import { calculateFinanceOverview } from "../utils/financeOverview";
import { filterCashTransactions } from "../utils/recordFilters";

interface UseCashPageDataParams {
  cash: Cash[];
  categories: Category[];
  reportMonth: string;
  cashSearch: string;
  cashTypeFilter: string;
  cashCategoryFilter: string;
}

/**
 * Composes cash overview, report-period calculations and transaction filtering
 * for the cash page without owning UI state or database operations.
 */
export function useCashPageData({
  cash,
  categories,
  reportMonth,
  cashSearch,
  cashTypeFilter,
  cashCategoryFilter,
}: UseCashPageDataParams) {
  const financeOverview = calculateFinanceOverview(cash, categories);
  const cashReport = calculateCashReport(cash, reportMonth, financeOverview.opening);
  const filteredCash = filterCashTransactions(
    cash,
    categories,
    cashSearch,
    cashTypeFilter,
    cashCategoryFilter,
  );

  return {
    ...financeOverview,
    ...cashReport,
    filteredCash,
  };
}

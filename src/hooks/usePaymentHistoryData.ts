import { useMemo } from "react";
import type { Bill, Family, Payment, Period } from "../types";
import { filterPayments } from "../utils/recordFilters";

type PaymentHistoryType = Parameters<typeof filterPayments>[4];

interface UsePaymentHistoryDataParams {
  payments: Payment[];
  bills: Bill[];
  families: Family[];
  periods: Period[];
  types: PaymentHistoryType;
  search: string;
  methodFilter: string;
  periodFilter: string;
  typeFilter: string;
}

export function usePaymentHistoryData({
  payments,
  bills,
  families,
  periods,
  types,
  search,
  methodFilter,
  periodFilter,
  typeFilter,
}: UsePaymentHistoryDataParams) {
  return useMemo(
    () =>
      filterPayments(
        payments,
        bills,
        families,
        periods,
        types,
        search,
        methodFilter,
        periodFilter,
        typeFilter,
      ),
    [
      payments,
      bills,
      families,
      periods,
      types,
      search,
      methodFilter,
      periodFilter,
      typeFilter,
    ],
  );
}

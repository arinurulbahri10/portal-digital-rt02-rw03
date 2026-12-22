import { useCallback } from "react";
import type { Bill, Cash, Category, Family, Payment, Period } from "../types";
import { getCashDisplayDescription, getCashPaymentInfo, type CashPaymentInfo } from "../utils/cashPaymentInfo";

interface UseCashPaymentDisplayParams {
  payments: Payment[];
  bills: Bill[];
  families: Family[];
  periods: Period[];
  types: { id: number; nama_iuran?: string | null }[];
  categories: Category[];
}

export function useCashPaymentDisplay({
  payments,
  bills,
  families,
  periods,
  types,
  categories,
}: UseCashPaymentDisplayParams) {
  const cashPaymentInfo = useCallback(
    (item: Cash): CashPaymentInfo | null =>
      getCashPaymentInfo(item, payments, bills, families, periods, types),
    [payments, bills, families, periods, types],
  );

  const cashDisplayDescription = useCallback(
    (item: Cash): string =>
      getCashDisplayDescription(item, cashPaymentInfo(item), categories),
    [cashPaymentInfo, categories],
  );

  return { cashPaymentInfo, cashDisplayDescription };
}

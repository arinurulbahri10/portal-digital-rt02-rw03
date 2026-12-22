import { useMemo } from "react";
import type { Bill, Family, Period } from "../types";

export function usePortalLookups(families: Family[], periods: Period[], bills: Bill[]) {
  const familyById = useMemo(
    () => new Map(families.map((family) => [family.id_kk, family])),
    [families],
  );
  const billById = useMemo(
    () => new Map(bills.map((bill) => [bill.id, bill])),
    [bills],
  );
  const periodById = useMemo(
    () => new Map(periods.map((period) => [period.id, period])),
    [periods],
  );

  const familyName = (id: number) =>
    familyById.get(id)?.nama_kepala_keluarga || "Keluarga";
  const familyCode = (id: number, fallback = `KK ${id}`) =>
    familyById.get(id)?.kode_kk || fallback;
  const billForPayment = (paymentBillId: number) => billById.get(paymentBillId);
  const periodName = (id: number) =>
    periodById.get(id)?.nama_periode || "Periode";

  return { familyName, familyCode, periodName, billForPayment };
}

import { useMemo } from "react";
import type { Exception, Family } from "../types";
import { calculateFamilyFilters } from "../utils/familyFilters";

type FamilyStatusFilter = "semua" | "aktif" | "pengecualian";

type UseFamilyPageDataInput = {
  families: Family[];
  exceptions: Exception[];
  today: string;
  search: string;
  statusFilter: FamilyStatusFilter;
  housingFilter: string;
};

export function useFamilyPageData({
  families,
  exceptions,
  today,
  search,
  statusFilter,
  housingFilter,
}: UseFamilyPageDataInput) {
  return useMemo(
    () => calculateFamilyFilters(families, exceptions, today, search, statusFilter, housingFilter),
    [families, exceptions, today, search, statusFilter, housingFilter],
  );
}

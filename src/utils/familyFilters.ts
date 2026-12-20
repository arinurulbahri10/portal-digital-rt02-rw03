import type { Exception, Family } from "../types";

type FamilyStatusFilter = "semua" | "aktif" | "pengecualian";

export function calculateFamilyFilters(
  families: Family[],
  exceptions: Exception[],
  today: string,
  search: string,
  statusFilter: FamilyStatusFilter,
  housingFilter: string,
) {
  const activeExceptionIds = new Set(
    exceptions
      .filter(
        (item) =>
          item.aktif &&
          item.berlaku_mulai <= today &&
          (!item.berlaku_sampai || item.berlaku_sampai >= today),
      )
      .map((item) => item.id_kk),
  );
  const normalizedSearch = search.trim().toLowerCase();
  const filteredFamilies = families.filter((family) => {
    const queryMatch = [
      family.nama_kepala_keluarga,
      family.kode_kk,
      family.blok,
      family.no_rumah,
    ]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
    const exceptionMatch = activeExceptionIds.has(family.id_kk);
    const statusMatch =
      statusFilter === "semua" ||
      (statusFilter === "aktif"
        ? family.status_hunian === "aktif"
        : exceptionMatch);
    const housingMatch =
      housingFilter === "semua" || family.jenis_hunian === housingFilter;
    return queryMatch && statusMatch && housingMatch;
  });

  return {
    activeExceptionIds,
    filteredFamilies,
    activeFamilyCount: families.filter((family) => family.status_hunian === "aktif").length,
    exceptionFamilyCount: families.filter((family) => activeExceptionIds.has(family.id_kk)).length,
  };
}

export function filterExceptions(
  exceptions: Exception[],
  families: Family[],
  search: string,
  statusFilter: string,
) {
  const normalizedSearch = search.trim().toLowerCase();
  return exceptions.filter((exception) => {
    const family = families.find((item) => item.id_kk === exception.id_kk);
    const matchesSearch =
      !normalizedSearch ||
      [
        family?.nama_kepala_keluarga,
        family?.kode_kk,
        exception.alasan,
        exception.jenis_perlakuan,
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);
    const matchesStatus =
      statusFilter === "semua" ||
      (statusFilter === "aktif" ? exception.aktif : !exception.aktif);
    return matchesSearch && matchesStatus;
  });
}

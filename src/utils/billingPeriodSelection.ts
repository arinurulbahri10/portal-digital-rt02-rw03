import type { Period } from "../types";

export function calculateBillingPeriodSelection(
  periods: Period[],
  selectedPeriodId: number | null,
) {
  const sortedPeriods = [...periods].sort(
    (a, b) =>
      String(a.tanggal_mulai || "").localeCompare(String(b.tanggal_mulai || "")) ||
      a.id - b.id,
  );
  const activePeriods = sortedPeriods.filter(
    (period) => period.status_periode === "diterbitkan" || period.status_periode === "aktif",
  );
  const defaultPeriod =
    activePeriods[activePeriods.length - 1] ||
    [...sortedPeriods].reverse().find((period) => period.status_periode !== "draft") ||
    sortedPeriods[sortedPeriods.length - 1] ||
    null;
  const selectedPeriod = sortedPeriods.find((period) => period.id === selectedPeriodId) || defaultPeriod;
  const selectedPeriodIndex = selectedPeriod
    ? sortedPeriods.findIndex((period) => period.id === selectedPeriod.id)
    : -1;
  const selectedMonthPeriods = selectedPeriod
    ? sortedPeriods.filter(
        (period) =>
          String(period.tanggal_mulai || "").slice(0, 7) ===
          String(selectedPeriod.tanggal_mulai || "").slice(0, 7),
      )
    : [];
  const selectedMonthLabel = selectedPeriod?.tanggal_mulai
    ? new Date(selectedPeriod.tanggal_mulai + "T00:00:00").toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      })
    : "";
  const selectedMonthIndex = selectedPeriod
    ? selectedMonthPeriods.findIndex((period) => period.id === selectedPeriod.id)
    : -1;

  return {
    sortedPeriods,
    activePeriods,
    selectedPeriod,
    selectedPeriodIndex,
    selectedMonthPeriods,
    selectedMonthLabel,
    selectedMonthIndex,
  };
}

import type { Period } from "../types";

/** Selects a month as the navigation unit while retaining each dues item as
 * its own existing period record for backward-compatible bill/payment links.
 */
export function calculateBillingPeriodSelection(
  periods: Period[],
  selectedPeriodId: number | null,
) {
  const allPeriods = [...periods].sort(
    (a, b) =>
      String(a.tanggal_mulai || "").localeCompare(String(b.tanggal_mulai || "")) ||
      a.id - b.id,
  );
  const monthKey = (period: Period) => String(period.tanggal_mulai || "").slice(0, 7);
  const monthGroups = new Map<string, Period[]>();
  allPeriods.forEach((period) => {
    const key = monthKey(period);
    if (!key) return;
    const group = monthGroups.get(key) || [];
    group.push(period);
    monthGroups.set(key, group);
  });

  const sortedPeriods = [...monthGroups.values()]
    .map((group) => group[0])
    .sort((a, b) =>
      String(a.tanggal_mulai || "").localeCompare(String(b.tanggal_mulai || "")) ||
      a.id - b.id,
    );
  const activePeriods = allPeriods.filter(
    (period) => period.status_periode === "diterbitkan" || period.status_periode === "aktif",
  );
  const selectedRecord = allPeriods.find((period) => period.id === selectedPeriodId) || null;
  const defaultPeriod =
    [...activePeriods].reverse()[0] ||
    [...allPeriods].reverse().find((period) => period.status_periode !== "draft") ||
    allPeriods[allPeriods.length - 1] ||
    null;
  const selectedPeriod = selectedRecord || defaultPeriod;
  const selectedMonthKey = selectedPeriod ? monthKey(selectedPeriod) : "";
  const selectedMonthPeriods = selectedMonthKey
    ? monthGroups.get(selectedMonthKey) || []
    : [];
  const selectedPeriodIndex = selectedPeriod
    ? sortedPeriods.findIndex((period) => monthKey(period) === selectedMonthKey)
    : -1;
  const selectedMonthLabel = selectedPeriod?.tanggal_mulai
    ? new Date(selectedPeriod.tanggal_mulai + "T00:00:00").toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      })
    : "";

  return {
    sortedPeriods,
    activePeriods,
    selectedPeriod,
    selectedPeriodIndex,
    selectedMonthPeriods,
    selectedMonthLabel,
    selectedMonthIndex: selectedPeriodIndex,
  };
}

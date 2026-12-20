import type { Cash } from "../types";

export type CashReportSummary = {
  reportMonths: string[];
  reportCash: Cash[];
  reportIncome: number;
  reportExpense: number;
  reportOpening: number;
  reportClosing: number;
};

/** Build a selected-period report and carry forward prior recorded transactions. */
export function calculateCashReport(cash: Cash[], reportMonth: string, opening: number): CashReportSummary {
  const recordedCash = cash.filter(item => item.status_transaksi === "tercatat");
  const reportMonths = [...new Set(recordedCash.map(item => item.tanggal_transaksi.slice(0, 7)))].sort().reverse();
  const reportCash = recordedCash.filter(item => reportMonth === "semua" || item.tanggal_transaksi.slice(0, 7) === reportMonth);
  const reportIncome = reportCash.filter(item => item.jenis_transaksi === "pemasukan").reduce((sum, item) => sum + Number(item.nominal), 0);
  const reportExpense = reportCash.filter(item => item.jenis_transaksi === "pengeluaran").reduce((sum, item) => sum + Number(item.nominal), 0);
  const priorCash = reportMonth === "semua" ? [] : recordedCash.filter(item => item.tanggal_transaksi.slice(0, 7) < reportMonth);
  const reportOpening = opening
    + priorCash.filter(item => item.jenis_transaksi === "pemasukan").reduce((sum, item) => sum + Number(item.nominal), 0)
    - priorCash.filter(item => item.jenis_transaksi === "pengeluaran").reduce((sum, item) => sum + Number(item.nominal), 0);
  return { reportMonths, reportCash, reportIncome, reportExpense, reportOpening, reportClosing: reportOpening + reportIncome - reportExpense };
}

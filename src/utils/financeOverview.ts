import type { Cash, Category } from "../types";

export type FinanceMonth = {
  key: string;
  label: string;
  income: number;
  expense: number;
};

export type CategoryTotal = {
  name: string;
  value: number;
};

export type FinanceOverview = {
  totalIncome: number;
  totalExpense: number;
  opening: number;
  balance: number;
  financeMonths: FinanceMonth[];
  maxTrend: number;
  incomeByCategory: CategoryTotal[];
  expenseByCategory: CategoryTotal[];
};

/** Derive dashboard finance totals and chart series from recorded cash transactions. */
export function calculateFinanceOverview(cash: Cash[], categories: Category[], currentMonth?: string): FinanceOverview {
  const recordedCash = cash.filter(item => item.status_transaksi === "tercatat");
  const totalIncome = recordedCash
    .filter(item => item.jenis_transaksi === "pemasukan")
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const totalExpense = recordedCash
    .filter(item => item.jenis_transaksi === "pengeluaran")
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const opening = recordedCash
    .filter(item => item.jenis_transaksi === "saldo_awal")
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const balance = opening + totalIncome - totalExpense;

  // Trend periods always end in the current calendar month. Opening-balance
  // entries are deliberately excluded from the trend's date range and series.
  const trendCash = recordedCash.filter(item =>
    (item.jenis_transaksi === "pemasukan" || item.jenis_transaksi === "pengeluaran") &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.tanggal_transaksi || "")
  );
  const financeMonths: FinanceMonth[] = [];
  if (trendCash.length) {
    const firstDate = trendCash.map(item => item.tanggal_transaksi).sort()[0];
    const [firstYear, firstMonth] = firstDate.slice(0, 7).split("-").map(Number);
    const now = currentMonth ? new Date(`${currentMonth}-01T00:00:00`) : new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    const begin = new Date(firstYear, firstMonth - 1, 1);
    for (const date = new Date(begin); date <= end; date.setMonth(date.getMonth() + 1)) {
      const key = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
      const rows = trendCash.filter(item => item.tanggal_transaksi.slice(0, 7) === key);
      financeMonths.push({
        key,
        label: date.toLocaleDateString("id-ID", { month: "short", year: "2-digit" }),
        income: rows.filter(item => item.jenis_transaksi === "pemasukan").reduce((sum, item) => sum + Number(item.nominal), 0),
        expense: rows.filter(item => item.jenis_transaksi === "pengeluaran").reduce((sum, item) => sum + Number(item.nominal), 0)
      });
    }
  }

  const maxTrend = Math.max(1, ...financeMonths.flatMap(month => [month.income, month.expense]));
  const categoryTotals = (transactionType: "pemasukan" | "pengeluaran"): CategoryTotal[] =>
    categories
      .map(category => ({
        name: category.nama_kategori,
        value: recordedCash
          .filter(item => item.jenis_transaksi === transactionType && item.kategori_id === category.id)
          .reduce((sum, item) => sum + Number(item.nominal), 0)
      }))
      .filter(item => item.value > 0)
      .sort((left, right) => right.value - left.value);

  return {
    totalIncome,
    totalExpense,
    opening,
    balance,
    financeMonths,
    maxTrend,
    incomeByCategory: categoryTotals("pemasukan"),
    expenseByCategory: categoryTotals("pengeluaran")
  };
}

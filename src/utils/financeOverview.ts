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
export function calculateFinanceOverview(cash: Cash[], categories: Category[]): FinanceOverview {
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

  const dates = recordedCash.map(item => item.tanggal_transaksi).filter(Boolean).sort();
  const financeMonths: FinanceMonth[] = [];
  if (dates.length) {
    const latest = new Date(dates[dates.length - 1] + "T00:00:00");
    const end = new Date(latest.getFullYear(), latest.getMonth(), 1);
    for (let index = 0; index < 6; index++) {
      const date = new Date(end.getFullYear(), end.getMonth() - (5 - index), 1);
      const key = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
      const rows = recordedCash.filter(item => item.tanggal_transaksi?.slice(0, 7) === key);
      financeMonths.push({
        key,
        label: date.toLocaleDateString("id-ID", { month: "short" }),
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

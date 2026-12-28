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

/** Return the calendar month encoded in a valid date/date-time without timezone shifting. */
function getTransactionMonthKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;

  // Date-only values are calendar dates. Timestamp values must also be parseable,
  // but their month remains the date prefix supplied by the transaction.
  if (value.length > 10 && !Number.isFinite(Date.parse(value))) return null;
  return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0");
}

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

  // Trend periods include recorded transaction months, including future-dated
  // entries, and extend at least through the current month. Opening balances
  // remain excluded from the trend's date range and series.
  const trendCash = recordedCash.filter(item =>
    (item.jenis_transaksi === "pemasukan" || item.jenis_transaksi === "pengeluaran") &&
    getTransactionMonthKey(item.tanggal_transaksi) !== null
  );
  const financeMonths: FinanceMonth[] = [];
  if (trendCash.length) {
    const monthKeys = trendCash.map(item => item.tanggal_transaksi.slice(0, 7));
    const firstKey = monthKeys.sort()[0];
    const latestKey = monthKeys.reduce((latest, key) => key > latest ? key : latest, firstKey);
    const [firstYear, firstMonth] = firstKey.split("-").map(Number);
    const [latestYear, latestMonth] = latestKey.split("-").map(Number);
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const latestTransactionMonth = new Date(latestYear, latestMonth - 1, 1);
    const end = latestTransactionMonth > currentMonth ? latestTransactionMonth : currentMonth;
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

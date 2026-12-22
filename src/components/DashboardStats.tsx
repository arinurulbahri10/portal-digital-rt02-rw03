import { Wallet, Users } from "lucide-react";
import { money } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type DashboardStatsProps = {
  balance: number;
  totalIncome: number;
  totalExpense: number;
  familyCount: number;
};

export function DashboardStats({ balance, totalIncome, totalExpense, familyCount }: DashboardStatsProps) {
  return (
    <section className="stats-grid">
      <article className="stat-card"><div className="stat-top"><span>Total Saldo Kas</span><span className="stat-icon"><Wallet size={18}/></span></div><strong>{money(balance)}</strong><small>Saldo awal + pemasukan − pengeluaran</small></article>
      <article className="stat-card"><div className="stat-top"><span>Total Pemasukan</span><TransactionTypeIcon type="pemasukan" size="md"/></div><strong>{money(totalIncome)}</strong><small>Transaksi tercatat</small></article>
      <article className="stat-card"><div className="stat-top"><span>Total Pengeluaran</span><TransactionTypeIcon type="pengeluaran" size="md"/></div><strong>{money(totalExpense)}</strong><small>Transaksi tercatat</small></article>
      <article className="stat-card"><div className="stat-top"><span>Data Keluarga</span><span className="stat-icon"><Users size={18}/></span></div><strong>{familyCount}</strong><small>KK terdaftar</small></article>
    </section>
  );
}

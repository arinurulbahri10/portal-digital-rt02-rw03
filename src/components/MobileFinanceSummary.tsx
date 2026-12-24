import { Wallet, WalletCards } from "lucide-react";
import { money } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type MobileFinanceSummaryProps = {
  balance: number;
  loading: boolean;
  databaseConnected: boolean;
  totalIncome: number;
  totalExpense: number;
};

export function MobileFinanceSummary({
  balance,
  loading,
  databaseConnected,
  totalIncome,
  totalExpense,
}: MobileFinanceSummaryProps) {
  return (
    <>
      <section className={`finance-balance-card ${loading ? "is-syncing" : databaseConnected ? "is-synced" : "is-offline"}`}>
        <div className="finance-balance-top">
          <div className="finance-balance-title">
            <span className="finance-balance-icon" aria-hidden="true"><Wallet /></span>
            <span>Total saldo kas</span>
          </div>
          <span className="finance-live-pill" role="status" aria-live="polite">
            <i aria-hidden="true" />
            {loading ? "Menyinkronkan" : databaseConnected ? "Tersinkron" : "Tidak tersinkron"}
          </span>
        </div>
        <strong>{money(balance)}</strong>
        <small>Saldo awal + pemasukan − pengeluaran</small>
        <div className="finance-wallet-ornament" aria-hidden="true"><WalletCards /></div>
        <svg className="finance-balance-corner-ornament" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true">
          <path d="M100 0 C97 17 92 29 80 37 C68 45 56 49 51 60 C48 67 43 70 35 70 H100 Z" />
        </svg>
      </section>
      <section className="finance-mini-stats">
        <article className="mobile-income-stat">
          <span className="mobile-stat-label"><TransactionTypeIcon type="pemasukan" size="xs" />Pemasukan</span>
          <b>{money(totalIncome)}</b>
        </article>
        <article className="mobile-expense-stat">
          <span className="mobile-stat-label"><TransactionTypeIcon type="pengeluaran" size="xs" />Pengeluaran</span>
          <b>{money(totalExpense)}</b>
        </article>
      </section>
    </>
  );
}

import { useState } from "react";
import { Eye, EyeOff, Wallet } from "lucide-react";
import { money } from "../utils/format";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type MobileFinanceSummaryProps = {
  balance: number;
  totalIncome: number;
  totalExpense: number;
};

export function MobileFinanceSummary({
  balance,
  totalIncome,
  totalExpense,
}: MobileFinanceSummaryProps) {
  const [balanceVisible, setBalanceVisible] = useState(false);

  return (
    <>
      <section className="finance-balance-card">
        <div className="finance-balance-top">
          <div className="finance-balance-title">
            <span className="finance-balance-icon" aria-hidden="true"><Wallet /></span>
            <span>Total saldo kas</span>
          </div>
          <button type="button" className="finance-balance-visibility" onClick={() => setBalanceVisible((visible) => !visible)} aria-label={balanceVisible ? "Sembunyikan saldo" : "Lihat saldo"} aria-pressed={balanceVisible}>
            {balanceVisible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            <span>{balanceVisible ? "Sembunyikan Saldo" : "Lihat Saldo"}</span>
          </button>
        </div>
        <strong>{balanceVisible ? money(balance) : "••••••••"}</strong>
        <small>Saldo awal + pemasukan − pengeluaran</small>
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

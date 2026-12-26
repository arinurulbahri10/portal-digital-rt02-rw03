import { ArrowDown, Layers, WalletCards } from "lucide-react";
import { TransactionTypeIcon } from "./TransactionTypeIcon";

type PaymentOverviewCardsProps = {
  transactionCount: number;
  totalIncome: number;
  paidHouseholds: number;
  formatMoney: (amount: number) => string;
};

export function PaymentOverviewCards({
  transactionCount,
  totalIncome,
  paidHouseholds,
  formatMoney,
}: PaymentOverviewCardsProps) {
  return (
    <section className="payment-overview-grid" aria-label="Ringkasan pembayaran">
      <article className="payment-overview-card">
        <span className="payment-overview-icon"><WalletCards size={19}/></span>
        <div><small>Total Transaksi</small><b>{transactionCount}</b></div>
      </article>
      <article className="payment-overview-card payment-overview-income">
        <span className="payment-overview-icon"><ArrowDown size={19}/></span>
        <div><small>Total Pemasukan</small><b>{formatMoney(totalIncome)}</b></div>
      </article>
      <article className="payment-overview-card payment-overview-paid">
        <span className="payment-overview-icon"><Layers size={19}/></span>
        <div><small>Tagihan Lunas</small><b>{paidHouseholds} KK</b></div>
      </article>
    </section>
  );
}

import { BadgeCheck, Clock3, Coins, ReceiptText } from "lucide-react";

type BillingSummary = {
  total: number;
  paid: number;
  partial: number;
  unpaid: number;
};

type BillingOverviewCardsProps = {
  summary: BillingSummary;
};

export function BillingOverviewCards({ summary }: BillingOverviewCardsProps) {
  return (
    <section className="billing-summary-grid">
      <article className="billing-summary-card billing-summary-total"><div className="billing-summary-icon"><ReceiptText size={19}/></div><div className="billing-summary-copy"><span>Total Tagihan</span><strong>{summary.total}</strong><small>Tagihan yang sudah diterbitkan</small></div></article>
      <article className="billing-summary-card billing-summary-paid"><div className="billing-summary-icon"><BadgeCheck size={19}/></div><div className="billing-summary-copy"><span>Lunas</span><strong>{summary.paid}</strong><small>Sudah dibayar penuh</small></div></article>
      <article className="billing-summary-card billing-summary-partial"><div className="billing-summary-icon"><Coins size={19}/></div><div className="billing-summary-copy"><span>Sebagian</span><strong>{summary.partial}</strong><small>Masih memiliki sisa tagihan</small></div></article>
      <article className="billing-summary-card billing-summary-unpaid"><div className="billing-summary-icon"><Clock3 size={19}/></div><div className="billing-summary-copy"><span>Belum Bayar</span><strong>{summary.unpaid}</strong><small>Belum ada pembayaran tercatat</small></div></article>
    </section>
  );
}

import { CalendarDays, CreditCard, ReceiptText, UsersRound } from "lucide-react";
import type { Payment } from "../types";
import { dateID, money } from "../utils/format";

type Props = {
  payments: Payment[];
  familyName: string;
  periodName: string;
  items: { name: string; amount: number }[];
  canCancel: boolean;
  onViewReceipt: () => void;
  onCancel: () => void;
};

export function PaymentHistoryMobileCard({
  payments,
  familyName,
  periodName,
  items,
  canCancel,
  onViewReceipt,
  onCancel,
}: Props) {
  const payment = payments[0];
  const total = payments.reduce((sum, item) => sum + Number(item.nominal_bayar || 0), 0);
  const status = String(payment.status_pembayaran || "");
  const normalizedStatus = status.toLowerCase();
  const statusClass = /belum|sebagian|parsial/i.test(normalizedStatus)
    ? "payment-unpaid"
    : /lunas|tercatat/i.test(normalizedStatus)
      ? "payment-paid"
      : "";

  const itemCount = items.length;

  return (
    <article className="payment-history-card">
      <div className="payment-history-card-top">
        <div className="payment-history-family">
          <span className="payment-history-family-icon"><UsersRound size={19}/></span>
          <div>
            <div className="payment-history-family-name">{familyName}</div>
            <small className="payment-history-date">{dateID(payment.tanggal_bayar)}</small>
          </div>
        </div>
        <span className={`status-pill ${statusClass}`}>{payment.status_pembayaran}</span>
      </div>

      <div className="payment-history-primary">
        <div className="payment-history-total">
          <small>Total pembayaran</small>
          <strong className="payment-history-amount">{money(total)}</strong>
        </div>
        <div className="payment-history-summary">
          <div><CalendarDays size={17}/><span><small>Periode tagihan</small><b>{periodName}</b></span></div>
          <div><CreditCard size={17}/><span><small>Metode pembayaran</small><b>{payment.metode_pembayaran || "—"}</b></span></div>
        </div>
      </div>

      <section className="payment-history-items" aria-label="Rincian tagihan">
        <div className="payment-history-items-heading">
          <ReceiptText size={15}/>
          <b>Rincian tagihan ({itemCount} {itemCount === 1 ? "iuran" : "iuran"})</b>
        </div>
        {items.length ? items.map((item, index) => (
          <div className="payment-history-item" key={`${item.name}-${index}`}>
            <span>{item.name}</span><b>{money(item.amount)}</b>
          </div>
        )) : (
          <div className="payment-history-item"><span>Rincian tidak tersedia</span><b>{money(total)}</b></div>
        )}
      </section>

      <div className="payment-receipt-actions">
        <button type="button" className="text-button" onClick={onViewReceipt}>
          <ReceiptText size={16}/> Lihat Kwitansi
        </button>
        {canCancel ? (
          <button type="button" className="text-button danger-text" onClick={onCancel}>
            Batalkan
          </button>
        ) : null}
      </div>
    </article>
  );
}

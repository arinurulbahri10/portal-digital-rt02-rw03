import { ReceiptText, UsersRound } from "lucide-react";
import type { Payment } from "../types";
import { dateID, money } from "../utils/format";

type Props = {
  payments: Payment[];
  familyName: string;
  periodName: string;
  canCancel: boolean;
  onViewReceipt: () => void;
  onCancel: () => void;
};

export function PaymentHistoryMobileCard({
  payments,
  familyName,
  periodName,
  canCancel,
  onViewReceipt,
  onCancel,
}: Props) {
  const payment = payments[0];
  const total = payments.reduce((sum, item) => sum + Number(item.nominal_bayar || 0), 0);
  const isBatch = Boolean(payment.batch_id);
  const status = String(payment.status_pembayaran || "");
  const normalizedStatus = status.toLowerCase();
  const statusClass = /belum|sebagian|parsial/i.test(normalizedStatus)
    ? "payment-unpaid"
    : /lunas|tercatat/i.test(normalizedStatus)
      ? "payment-paid"
      : "";

  return (
    <article className="payment-history-card">
      <div className="payment-history-card-top">
        <div className="payment-history-family">
          <span className="payment-history-family-icon"><UsersRound size={17}/></span>
          <div>
            <div className="payment-history-family-name">{familyName}</div>
            <small className="payment-history-date">{dateID(payment.tanggal_bayar)}</small>
          </div>
        </div>
        <span className={`status-pill ${statusClass}`}>{payment.status_pembayaran}</span>
      </div>
      <div className="payment-history-amount-row">
        <div className="payment-history-amount-label">
          <small>Total pembayaran</small>
          <small>{isBatch ? `${payments.length} rincian pembayaran` : "1 pembayaran"}</small>
        </div>
        <strong className="payment-history-amount">{money(total)}</strong>
      </div>
      <div className="payment-history-meta">
        <div><small>Periode</small><b>{periodName}</b></div>
        <div><small>Metode pembayaran</small><b>{payment.metode_pembayaran || "—"}</b></div>
      </div>
      <div className="payment-receipt-actions">
        <button type="button" className="text-button" onClick={onViewReceipt}>
          <ReceiptText size={14}/> Lihat Kwitansi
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

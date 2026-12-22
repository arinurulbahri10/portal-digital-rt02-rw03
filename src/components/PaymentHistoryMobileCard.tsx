import { ReceiptText } from "lucide-react";
import type { Payment } from "../types";
import { dateID, money } from "../utils/format";

type Props = {
  payment: Payment;
  familyName: string;
  periodName: string;
  canCancel: boolean;
  onViewReceipt: () => void;
  onCancel: () => void;
};

export function PaymentHistoryMobileCard({
  payment,
  familyName,
  periodName,
  canCancel,
  onViewReceipt,
  onCancel,
}: Props) {
  const status = String(payment.status_pembayaran || "");
  const normalizedStatus = status.toLowerCase();
  const statusClass = /belum|sebagian|parsial/i.test(normalizedStatus)
    ? "payment-unpaid"
    : /lunas|tercatat/i.test(normalizedStatus)
      ? "payment-paid"
      : "";

  return (
    <article className="mobile-record-card">
      <div className="mobile-record-head">
        <b>{familyName}</b>
        <span className={`status-pill ${statusClass}`}>{payment.status_pembayaran}</span>
      </div>
      <small>{periodName} · {dateID(payment.tanggal_bayar)}</small>
      <div className="mobile-record-compact-meta">
        <span>{payment.metode_pembayaran || "—"} · {dateID(payment.tanggal_bayar)}</span>
        <b>{money(payment.nominal_bayar)}</b>
      </div>
      <div className="payment-receipt-actions">
        <button type="button" className="text-button" onClick={onViewReceipt}>
          <ReceiptText size={14}/> Lihat Kwitansi
        </button>
        {canCancel ? (
          <button type="button" className="text-button danger-text" onClick={onCancel}>
            Batalkan Pembayaran
          </button>
        ) : null}
      </div>
    </article>
  );
}

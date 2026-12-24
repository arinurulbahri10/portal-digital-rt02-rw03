import { ReceiptText } from "lucide-react";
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
    <article className="mobile-record-card">
      <div className="mobile-record-head">
        <b>{familyName}</b>
        <span className={`status-pill ${statusClass}`}>{payment.status_pembayaran}</span>
      </div>
      <small>{periodName} · {dateID(payment.tanggal_bayar)}</small>
      <div className="mobile-record-compact-meta">
        <span>{payment.metode_pembayaran || "—"} · {isBatch ? `${payments.length} rincian` : "Pembayaran"}</span>
        <b>{money(total)}</b>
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

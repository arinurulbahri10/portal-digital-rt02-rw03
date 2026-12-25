import { Ban } from "lucide-react";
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

export function PaymentHistoryDesktopRow({
  payments,
  familyName,
  periodName,
  canCancel,
  onViewReceipt,
  onCancel,
}: Props) {
  const payment = payments[0];
  const total = payments.reduce((sum, item) => sum + Number(item.nominal_bayar || 0), 0);
  return (
    <tr>
      <td>{dateID(payment.tanggal_bayar)}</td>
      <td>{familyName}</td>
      <td>{periodName}</td>
      <td>{money(total)}{payment.batch_id ? <small className="muted"> · {payments.length} rincian</small> : null}</td>
      <td>{payment.metode_pembayaran}</td>
      <td>
        <span className={`status-pill ${/belum|sebagian|parsial/i.test(payment.status_pembayaran) ? "payment-unpaid" : /lunas|tercatat/i.test(payment.status_pembayaran) ? "payment-paid" : ""}`}>
          {payment.status_pembayaran}
        </span>
      </td>
      <td>
        <div className="payment-receipt-actions">
          <button type="button" className="text-button" onClick={onViewReceipt}>Lihat / Unduh</button>
          {canCancel && (
            <button type="button" className="text-button danger-text" onClick={onCancel}>
              <Ban size={14}/> Batalkan
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

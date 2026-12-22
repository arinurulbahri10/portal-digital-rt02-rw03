import { Ban } from "lucide-react";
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

export function PaymentHistoryDesktopRow({
  payment,
  familyName,
  periodName,
  canCancel,
  onViewReceipt,
  onCancel,
}: Props) {
  return (
    <tr>
      <td>{dateID(payment.tanggal_bayar)}</td>
      <td>{familyName}</td>
      <td>{periodName}</td>
      <td>{money(payment.nominal_bayar)}</td>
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

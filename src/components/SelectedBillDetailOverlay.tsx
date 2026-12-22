import type { Bill, Family, Payment, Period } from "../types";
import { BillingDetailModal } from "./BillingDetailModal";

type Props = {
  selectedBillId: number | null;
  bills: Bill[];
  periods: Period[];
  families: Family[];
  payments: Payment[];
  paidByBill: Record<number, number>;
  today: string;
  remainingForBill: (bill: Bill) => number;
  onClose: () => void;
  onDownloadReceipt: (payment: Payment) => void;
};

export function SelectedBillDetailOverlay({
  selectedBillId,
  bills,
  periods,
  families,
  payments,
  paidByBill,
  today,
  remainingForBill,
  onClose,
  onDownloadReceipt,
}: Props) {
  if (selectedBillId === null) return null;

  const bill = bills.find(item => item.id === selectedBillId);
  if (!bill) return null;

  const period = periods.find(item => item.id === bill.periode_iuran_id);
  const family = families.find(item => item.id_kk === bill.id_kk);
  const paid = paidByBill[bill.id] || 0;
  const remaining = remainingForBill(bill);
  const isOverdue = remaining > 0 && Boolean(bill.tanggal_jatuh_tempo) && bill.tanggal_jatuh_tempo! < today;
  const status = remaining === 0 ? "Lunas" : paid > 0 ? "Bayar sebagian" : isOverdue ? "Terlambat" : "Belum bayar";
  const history = payments
    .filter(payment => payment.tagihan_iuran_id === bill.id)
    .sort((a, b) => b.tanggal_bayar.localeCompare(a.tanggal_bayar));

  return (
    <BillingDetailModal
      bill={bill}
      period={period}
      family={family}
      paid={paid}
      remaining={remaining}
      status={status}
      history={history}
      onClose={onClose}
      onDownloadReceipt={onDownloadReceipt}
    />
  );
}

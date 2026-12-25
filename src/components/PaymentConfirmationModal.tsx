import { Activity, CheckCircle2, Pencil, ReceiptText, ShieldCheck, WalletCards, X } from "lucide-react";
import type { Bill, Family, Period } from "../types";

type PaymentConfirmationItem = {
  bill: Bill;
  type: string;
  period: string;
  amount: number;
};

type Props = {
  open: boolean;
  selectedPaymentBill: Bill | null;
  selectedPaymentFamily: Family | null;
  selectedPaymentPeriod: Period | null;
  items: PaymentConfirmationItem[];
  remaining: number;
  amount: number;
  after: number;
  paymentForm: { date: string; method: string; note: string };
  paymentSaving: boolean;
  formatMoney: (amount: number) => string;
  formatDate: (date: string) => string;
  onClose: () => void;
  onSave: () => void;
};

export function PaymentConfirmationModal({
  open,
  selectedPaymentBill,
  selectedPaymentFamily,
  selectedPaymentPeriod,
  items,
  remaining,
  amount,
  after,
  paymentForm,
  paymentSaving,
  formatMoney,
  formatDate,
  onClose,
  onSave,
}: Props) {
  const selectedPeriodLabels = [...new Set(items.map(item => item.period))];
  const periodSummary = selectedPeriodLabels.length > 1
    ? `${selectedPeriodLabels.length} periode`
    : selectedPaymentPeriod?.nama_periode || "Periode";

  if (!open || !selectedPaymentBill) return null;

  return (
    <>
      <div className="payment-confirm-backdrop" role="presentation" onClick={() => !paymentSaving && onClose()}>
        <section className="payment-confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="payment-confirm-title" onClick={e => e.stopPropagation()}>
          <div className="payment-confirm-header">
            <div><span>Periksa sebelum menyimpan</span><h3 id="payment-confirm-title">Konfirmasi Pembayaran</h3></div>
            <button type="button" className="payment-confirm-close" aria-label="Tutup konfirmasi" disabled={paymentSaving} onClick={onClose}><X size={19}/></button>
          </div>
          <div className="payment-confirm-person">
            <span className="payment-summary-avatar">{(selectedPaymentFamily?.nama_kepala_keluarga||"K").trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span>
            <div><b>{selectedPaymentFamily?.nama_kepala_keluarga||"Keluarga"}</b><small>{selectedPaymentFamily?.kode_kk||"KK "+selectedPaymentBill.id_kk} · {periodSummary}</small></div>
          </div>
          <div className="payment-confirm-group">
            <h4><ReceiptText size={15}/> Rincian Tagihan ({items.length})</h4>
            {items.map(item=><div key={item.bill.id}><span>{item.type} · {item.period}</span><b>{formatMoney(item.amount)}</b></div>)}
            <div><span>Total sisa sebelum bayar</span><b>{formatMoney(remaining)}</b></div>
          </div>
          <div className="payment-confirm-group">
            <h4><WalletCards size={15}/> Informasi Transaksi</h4>
            <div><span>Total pembayaran</span><b className="payment-confirm-amount">{formatMoney(amount)}</b></div>
            <div><span>Sisa setelah pembayaran</span><b className={after>0?"payment-unpaid-text":"payment-paid-text"}>{formatMoney(after)}</b></div>
            <div><span>Tanggal</span><b>{formatDate(paymentForm.date)}</b></div>
            <div><span>Metode</span><b>{paymentForm.method.toUpperCase()}</b></div>
            {paymentForm.note.trim()&&<div><span>Keterangan</span><b>{paymentForm.note}</b></div>}
          </div>
          <div className="payment-confirm-actions">
            <button type="button" className="payment-confirm-edit" disabled={paymentSaving} onClick={onClose}><Pencil size={15}/> Ubah</button>
            <button type="button" className="payment-confirm-save" disabled={paymentSaving} onClick={onSave}>{paymentSaving?<Activity size={16} className="payment-saving-spin"/>:<CheckCircle2 size={16}/>} {paymentSaving?"Menyimpan...":"Simpan Pembayaran"}</button>
          </div>
          <p className="payment-confirm-footnote"><ShieldCheck size={13}/> Transaksi baru dicatat setelah tombol Simpan Pembayaran ditekan.</p>
        </section>
      </div>
    </>
  );
}

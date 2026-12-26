import { CheckCircle2, ChevronRight, ReceiptText, UsersRound, Wallet, WalletCards, X } from "lucide-react";
import type { Bill, Family, Period } from "../types";
import { money } from "../utils/format";
import { PaymentMethodSelector } from "./PaymentMethodSelector";

export type PaymentEntryFormValues = {
  billId: string;
  amount: string;
  method: string;
  date: string;
  note: string;
};

type SelectedPaymentItem = {
  bill: Bill;
  type: string;
  period: string;
  remaining: number;
};

type Props = {
  paymentForm: PaymentEntryFormValues;
  selectedPaymentBill: Bill | null;
  selectedPaymentBills: Bill[];
  selectedPaymentFamily: Family | null;
  selectedPaymentPeriod: Period | null;
  selectedPaymentItems: SelectedPaymentItem[];
  paymentBillOptions: Bill[];
  periods: Period[];
  types: { id: number; nama_iuran: string }[];
  paidByBill: Record<number, number>;
  paymentAmounts: Record<number, string>;
  selectedPaymentAmount: number;
  selectedPaymentRemaining: number;
  onPaymentFormChange: (value: PaymentEntryFormValues) => void;
  onOpenFamilyPicker: () => void;
  onResetSelectedFamily: () => void;
  onPaymentAmountChange: (billId: number, value: string) => void;
  onToggleSelectedBill: (bill: Bill) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
};

export function PaymentEntryPanel({
  paymentForm, selectedPaymentBill, selectedPaymentBills,
  selectedPaymentFamily, selectedPaymentPeriod, selectedPaymentItems, paymentBillOptions, periods, types, paidByBill, paymentAmounts,
  selectedPaymentAmount, selectedPaymentRemaining,
  onPaymentFormChange, onOpenFamilyPicker, onResetSelectedFamily, onPaymentAmountChange, onToggleSelectedBill, onSubmit,
}: Props) {
  const selectedPeriodLabels = [...new Set(selectedPaymentItems.map(item => item.period))];
  const periodSummary = selectedPeriodLabels.length > 1
    ? `${selectedPeriodLabels.length} periode`
    : selectedPaymentPeriod?.nama_periode || "Periode";

  return (
    <section className="panel payment-entry-panel">
      <div className="panel-heading payment-entry-heading">
        <div className="payment-entry-title">
          <span className="payment-entry-icon"><WalletCards size={21}/></span>
          <div><h3>Form Pembayaran Iuran</h3><p>Catat pembayaran iuran warga</p></div>
        </div>
        <button type="button" className="payment-entry-reset" aria-label="Batalkan pilihan keluarga" title="Batalkan pilihan keluarga" onClick={onResetSelectedFamily}><X size={20}/></button>
      </div>
      <form className="data-form payment-form" onSubmit={onSubmit}>
        <section className="payment-form-section payment-information-section">
          <div className="payment-form-section-heading"><UsersRound size={17}/><h4>Informasi Pembayaran</h4></div>
        <div className="payment-field payment-family-picker-field" aria-required="true">
          <span>Pilih Keluarga <i className="required-indicator">*</i></span>
          <button type="button" className={`payment-family-picker-trigger ${selectedPaymentBill ? "has-selection" : ""}`} onClick={onOpenFamilyPicker}>
            <span>{selectedPaymentBill ? <>
              <b>{selectedPaymentFamily?.nama_kepala_keluarga || "Keluarga"}</b>
              <small>{selectedPaymentFamily?.kode_kk || "KK " + selectedPaymentBill.id_kk} · {selectedPaymentBills.length} tagihan dipilih</small>
            </> : "Pilih keluarga yang membayar"}</span>
            <span className="payment-family-picker-action">{selectedPaymentBill ? "Ubah pilihan" : "Lihat daftar"} <ChevronRight size={16}/></span>
          </button>
        </div>
        {selectedPaymentBill && <div className="payment-auto-summary">
          <div className="payment-summary-heading">
            <span><ReceiptText size={16}/> Ringkasan Tagihan</span>
            <span className="payment-summary-live"><CheckCircle2 size={12}/> Otomatis</span>
          </div>
          <div className="payment-summary-person">
            <span className="payment-summary-avatar">{(selectedPaymentFamily?.nama_kepala_keluarga || "K").trim().split(/\s+/).slice(0, 2).map(value => value[0]).join("").toUpperCase()}</span>
            <div><b>{selectedPaymentFamily?.nama_kepala_keluarga || "Keluarga"}</b><small>{selectedPaymentFamily?.kode_kk || "KK " + selectedPaymentBill.id_kk} · {periodSummary}</small></div>
          </div>
          <div className="payment-batch-list-heading">
            <b>Daftar Tagihan</b>
            <small>Pilih tagihan yang akan dibayar</small>
          </div>
          <div className="payment-batch-item-list">
            {paymentBillOptions.map(bill => {
              const checked = selectedPaymentBills.some(selected => selected.id === bill.id);
              const period = periods.find(item => item.id === bill.periode_iuran_id);
              const type = types.find(item => item.id === period?.jenis_iuran_id)?.nama_iuran || "Iuran";
              const remaining = Math.max(0, Number(bill.nominal_tagihan) - (paidByBill[bill.id] || 0));
              return <div className={`payment-batch-item ${checked ? "is-selected" : "is-unselected"}`} key={bill.id}>
                <label className="payment-batch-select">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={checked && selectedPaymentBills.length === 1}
                    onChange={() => onToggleSelectedBill(bill)}
                    aria-label={`Pilih tagihan ${type} periode ${period?.nama_periode || "Periode"}`}
                  />
                  <span className="payment-batch-checkmark" aria-hidden="true"/>
                </label>
                <div className="payment-batch-item-detail"><b>{type}</b><small>{period?.nama_periode || "Periode"} · Sisa {money(remaining)}</small></div>
                {checked && <label className="payment-batch-amount"><span>Nominal bayar</span><input type="number" min="1" max={remaining} value={paymentAmounts[bill.id] ?? String(remaining)} onChange={event => onPaymentAmountChange(bill.id, event.target.value)}/></label>}
              </div>;
            })}
          </div>
          <div className="payment-batch-total"><span>Total dibayarkan</span><b>{money(selectedPaymentAmount)}</b></div>
        </div>}
        <div className="payment-remaining-card payment-batch-remaining"><small>Total sisa tagihan terpilih</small><b>{money(selectedPaymentRemaining)}</b></div>
        <small className="payment-field-hint payment-amount-hint">Atur nominal pada setiap tagihan. Satu kwitansi hanya untuk satu KK.</small>
        </section>
        <section className="payment-form-section payment-details-section">
          <div className="payment-form-section-heading"><Wallet size={17}/><h4>Detail Pembayaran</h4></div>
        <label className="payment-field">
          <span>Tanggal Pembayaran <i className="required-indicator">*</i></span>
          <input required type="date" min="2026-12-01" value={paymentForm.date} onChange={event => onPaymentFormChange({ ...paymentForm, date: event.target.value })}/>
        </label>
        <div className="payment-field payment-method-field">
          <span>Metode Pembayaran</span>
          <PaymentMethodSelector value={paymentForm.method} onChange={method => onPaymentFormChange({ ...paymentForm, method })}/>
        </div>
        <label className="payment-field">
          <span>Keterangan <small>(opsional)</small></span>
          <input type="text" maxLength={180} value={paymentForm.note} placeholder="Contoh: Pembayaran iuran Januari 2027" onChange={event => onPaymentFormChange({ ...paymentForm, note: event.target.value })}/>
        </label>
        </section>
        <div className="form-actions payment-form-actions"><button type="submit" className="primary-small"><CheckCircle2 size={16}/> Lanjutkan ke Konfirmasi</button></div>
      </form>
    </section>
  );
}

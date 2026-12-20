import { CheckCircle2, ChevronRight, Search, X } from "lucide-react";
import type { Bill, Family, Period } from "../types";

type Props = {
  open: boolean;
  bills: Bill[];
  families: Family[];
  periods: Period[];
  selectedBillIds: number[];
  selectedBill: Bill | null;
  search: string;
  onSearchChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  onToggleBill: (bill: Bill) => void;
  familyName: (idKK: number) => string;
  periodName: (periodId: number) => string;
  remainingAmount: (bill: Bill) => number;
  paymentStatus: (bill: Bill) => { label: string; className: string };
  isDisabled: (bill: Bill) => boolean;
  formatMoney: (amount: number) => string;
};

export function PaymentFamilyPicker({
  open, bills, families, periods, selectedBillIds, selectedBill, search,
  onSearchChange, onClose, onConfirm, onToggleBill, familyName, periodName,
  remainingAmount, paymentStatus, isDisabled, formatMoney,
}: Props) {
  if (!open) return null;

  return (
    <div className="payment-family-picker-backdrop" role="presentation" onClick={onClose}>
      <section className="payment-family-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="payment-family-picker-title" onClick={event => event.stopPropagation()}>
        <div className="payment-family-picker-grabber"/>
        <div className="payment-family-picker-header">
          <div><span>Pilih tagihan yang akan dibayar</span><h3 id="payment-family-picker-title">Daftar Keluarga</h3></div>
          <button type="button" aria-label="Tutup daftar keluarga" onClick={onClose}><X size={20}/></button>
        </div>
        <div className="payment-family-picker-search"><Search size={17}/><input type="search" value={search} onChange={event => onSearchChange(event.target.value)} placeholder="Cari nama Kepala Keluarga / kode KK..."/></div>
        <div className="payment-family-picker-meta">
          <b>{bills.length} tagihan tersedia</b><small>Hanya tagihan yang belum lunas</small>
        </div>
        <div className="payment-family-picker-list">
          {bills.map(bill => {
            const family = families.find(item => item.id_kk === bill.id_kk);
            const period = periods.find(item => item.id === bill.periode_iuran_id);
            const status = paymentStatus(bill);
            const selected = selectedBillIds.includes(bill.id);
            return (
              <button type="button" disabled={isDisabled(bill)} className={`payment-family-picker-row ${selected ? "is-selected" : ""}`} key={bill.id} onClick={() => onToggleBill(bill)}>
                <span className="payment-family-picker-avatar">{selected ? <CheckCircle2 size={18}/> : ((family?.nama_kepala_keluarga || "K").trim().split(/\\s+/).slice(0, 2).map(value => value[0]).join("").toUpperCase())}</span>
                <span className="payment-family-picker-info"><b>{family?.nama_kepala_keluarga || "Keluarga"}</b><small>{family?.kode_kk || "KK " + bill.id_kk} · {period?.nama_periode || "Periode"}</small><em className={status.className}>{status.label}</em></span>
                <span className="payment-family-picker-amount"><b>{formatMoney(remainingAmount(bill))}</b><small>Sisa tagihan</small></span><ChevronRight size={17}/>
              </button>
            );
          })}
          {bills.length === 0 && <div className="payment-family-picker-empty"><Search size={24}/><b>Tidak ada tagihan ditemukan</b><span>Coba kata kunci nama atau kode KK yang lain.</span></div>}
        </div>
        <div className="payment-family-picker-footer"><span>{selectedBillIds.length} tagihan dipilih</span><button type="button" disabled={!selectedBillIds.length} onClick={onConfirm}>Gunakan Pilihan</button></div>
      </section>
    </div>
  );
}

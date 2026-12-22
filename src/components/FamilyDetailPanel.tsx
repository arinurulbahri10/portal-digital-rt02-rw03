import { X } from "lucide-react";
import type { Family, Bill, Payment } from "../types";
import { money, dateID } from "../utils/format";

type FamilyDetailPanelProps = {
  family: Family;
  bills: Bill[];
  payments: Payment[];
  totalBilled: number;
  totalPaid: number;
  remaining: number;
  paidByBill: Record<number, number>;
  periodName: (periodId: number) => string;
  remainingForBill: (bill: Bill) => number;
  onClose: () => void;
};

export function FamilyDetailPanel({
  family, bills, payments, totalBilled, totalPaid, remaining,
  paidByBill, periodName, remainingForBill, onClose,
}: FamilyDetailPanelProps) {
  return (
    <div className="family-detail-overlay" onClick={onClose}>
      <section className="family-detail-panel" onClick={event => event.stopPropagation()}>
        <div className="panel-heading">
          <div><span className="family-code">{family.kode_kk}</span><h3>{family.nama_kepala_keluarga}</h3><p>Detail administrasi keluarga</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Tutup detail"><X size={19}/></button>
        </div>
        <div className="family-detail-grid">
          <div><small>Blok / Rumah</small><b>{[family.blok, family.no_rumah].filter(Boolean).join(" / ") || "—"}</b></div>
          <div><small>Nomor HP</small><b>{family.no_hp || "—"}</b></div>
          <div><small>Jumlah Anggota</small><b>{family.jumlah_anggota} orang</b></div>
          <div><small>Jenis Hunian</small><b>{family.jenis_hunian === "kontrak" ? "Kontrak" : "Tetap"}</b></div>
          <div><small>Status Hunian</small><b>{family.status_hunian === "aktif" ? "Aktif" : "Tidak aktif"}</b></div>
          <div><small>Catatan</small><b>{family.catatan || "—"}</b></div>
        </div>
        <div className="family-detail-finance">
          <div><small>Total Tagihan</small><b>{money(totalBilled)}</b></div>
          <div><small>Total Dibayar</small><b>{money(totalPaid)}</b></div>
          <div><small>Sisa Kewajiban</small><b>{money(remaining)}</b></div>
        </div>
        <div className="family-detail-history">
          <h4>Riwayat Tagihan</h4>
          {bills.length === 0 ? <p className="muted small">Belum ada tagihan untuk keluarga ini.</p> : bills.slice(0, 8).map(bill => <div className="family-detail-row" key={bill.id}>
            <div><b>{periodName(bill.periode_iuran_id)}</b><small>Jatuh tempo {dateID(bill.tanggal_jatuh_tempo)}</small></div>
            <div><b>{money(bill.nominal_tagihan)}</b><small>Sisa {money(remainingForBill(bill))}</small></div>
            <span className="status-pill">{remainingForBill(bill) === 0 ? "Lunas" : (paidByBill[bill.id] || 0) > 0 ? "Sebagian" : "Belum bayar"}</span>
          </div>)}
        </div>
        <div className="family-detail-history">
          <h4>Pembayaran Terakhir</h4>
          {payments.length === 0 ? <p className="muted small">Belum ada pembayaran tercatat.</p> : payments.slice(0, 5).map(payment => <div className="family-detail-row" key={payment.id}>
            <div><b>{dateID(payment.tanggal_bayar)}</b><small>{payment.metode_pembayaran}</small></div>
            <div><b>{money(payment.nominal_bayar)}</b><small>{payment.nomor_bukti || "Tanpa nomor bukti"}</small></div>
          </div>)}
        </div>
      </section>
    </div>
  );
}

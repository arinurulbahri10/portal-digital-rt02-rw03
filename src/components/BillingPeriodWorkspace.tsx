import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Coins, Info, LockKeyhole, Plus, Send, UsersRound } from "lucide-react";
type BillingPeriod = {
  id: number;
  nama_periode: string;
  status_periode: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
  tanggal_jatuh_tempo: string | null;
  nominal: number;
  jenis_iuran_id: number;
  target_penerima: string;
};

type Props = {
  role: string | null;
  selectedPeriod: BillingPeriod | null;
  selectedPeriodIndex: number;
  sortedPeriods: BillingPeriod[];
  selectedMonthLabel: string;
  selectedMonthPeriods: BillingPeriod[];
  types: { id: number; nama_iuran: string }[];
  periodRecipients: Record<number, number[]>;
  activePeriodCount: number;
  totalPeriodCount: number;
  onSelectPeriod: (id: number | null) => void;
  onCreatePeriod: () => void;
  onIssuePeriod: (id: number) => void;
  onClosePeriod: (id: number) => void;
  formatMoney: (value: number) => string;
  formatDate: (value: string | null | undefined) => string;
};

export function BillingPeriodWorkspace({
  role, selectedPeriod, selectedPeriodIndex, sortedPeriods, selectedMonthLabel,
  selectedMonthPeriods, types, periodRecipients, activePeriodCount, totalPeriodCount,
  onSelectPeriod, onCreatePeriod, onIssuePeriod, onClosePeriod, formatMoney, formatDate,
}: Props) {
  return (
    <>
      {selectedPeriod ? <div className="billing-selected-period-card">
        <div className="billing-selected-period-switcher">
          <button type="button" aria-label="Periode sebelumnya" disabled={selectedPeriodIndex <= 0} onClick={() => onSelectPeriod(sortedPeriods[selectedPeriodIndex - 1]?.id ?? null)}><ChevronLeft size={21}/></button>
          <div className="billing-selected-period-name"><small>Periode Bulanan</small><h2>{selectedMonthLabel || selectedPeriod.nama_periode}</h2><span className={"billing-active-period-status " + (selectedPeriod.status_periode === "diterbitkan" || selectedPeriod.status_periode === "aktif" ? "is-active" : selectedPeriod.status_periode === "ditutup" ? "is-closed" : "is-draft")}>{selectedPeriod.status_periode === "diterbitkan" || selectedPeriod.status_periode === "aktif" ? "Diterbitkan" : selectedPeriod.status_periode === "ditutup" ? "Ditutup" : "Draft"}</span></div>
          <button type="button" aria-label="Periode berikutnya" disabled={selectedPeriodIndex < 0 || selectedPeriodIndex >= sortedPeriods.length - 1} onClick={() => onSelectPeriod(sortedPeriods[selectedPeriodIndex + 1]?.id ?? null)}><ChevronRight size={21}/></button>
        </div>
        <div className="billing-selected-period-dates"><CalendarDays size={17}/><span>{selectedMonthPeriods.length ? selectedMonthPeriods.length + " jenis iuran terdaftar" : formatDate(selectedPeriod.tanggal_mulai) + " – " + formatDate(selectedPeriod.tanggal_akhir)}</span></div>
        <div className="billing-month-fee-group" aria-label={"Jenis iuran pada " + selectedMonthLabel}>
          <div className="billing-month-fee-group-heading"><strong>Pilih Jenis Iuran</strong><span>Menampilkan {selectedMonthPeriods.findIndex(period => period.id === selectedPeriod.id) + 1} dari {selectedMonthPeriods.length} jenis iuran</span></div>
          <div className="billing-month-fee-options">{selectedMonthPeriods.map(period => {
            const feeType = types.find(type => Number(type.id) === Number(period.jenis_iuran_id));
            const isSelected = period.id === selectedPeriod.id;
            const status = period.status_periode === "diterbitkan" || period.status_periode === "aktif" ? "Diterbitkan" : period.status_periode === "ditutup" ? "Ditutup" : "Draft";
            return <button type="button" key={period.id} className={"billing-month-fee-option" + (isSelected ? " is-selected" : "")} aria-pressed={isSelected} onClick={() => onSelectPeriod(period.id)}>
              <span className="billing-month-fee-option-copy"><strong>{feeType?.nama_iuran || period.nama_periode}</strong><small>{status} · {formatMoney(period.nominal)} / KK</small></span>
              <span className="billing-month-fee-option-check">{isSelected ? <><CheckCircle2 size={16}/> Terpilih</> : "Lihat"}</span>
            </button>;
          })}</div>
        </div>
        <section className="billing-selected-period-summary" aria-label="Detail Iuran Terpilih">
          <div className="billing-selected-period-detail-panel">
            <div className="billing-selected-period-detail-heading">
              <span>Detail Iuran Terpilih</span>
              <strong>{types.find(type => Number(type.id) === Number(selectedPeriod.jenis_iuran_id))?.nama_iuran || selectedPeriod.nama_periode}</strong>
            </div>
            <div className="billing-selected-period-detail-nominal">
              <small><Coins size={14}/> Nominal per KK</small>
              <strong>{formatMoney(selectedPeriod.nominal)}</strong>
            </div>
            <div className="billing-selected-period-detail-dates">
              <div><small><CalendarDays size={14}/> Tanggal Mulai</small><strong>{formatDate(selectedPeriod.tanggal_mulai)}</strong></div>
              <div><small><Clock3 size={14}/> Jatuh Tempo</small><strong>{formatDate(selectedPeriod.tanggal_jatuh_tempo)}</strong></div>
            </div>
            <div className="billing-selected-period-detail-recipient">
              <small><UsersRound size={14}/> Penerima</small>
              <strong>{selectedPeriod.target_penerima === "semua_kk" ? "Semua KK aktif" : (periodRecipients[selectedPeriod.id] || []).length + " KK dipilih"}</strong>
            </div>
          </div>
          {(selectedPeriod.status_periode === "draft" || selectedPeriod.status_periode === "diterbitkan" || selectedPeriod.status_periode === "aktif") && <div className="billing-selected-period-actions">{selectedPeriod.status_periode === "draft" ? <button type="button" className="primary-small" onClick={() => onIssuePeriod(selectedPeriod.id)}><Send size={15}/> Terbitkan Tagihan</button> : <button type="button" className="secondary-button billing-close-period" onClick={() => onClosePeriod(selectedPeriod.id)}><LockKeyhole size={15}/> Tutup Periode</button>}</div>}
        </section>
      </div> : <div className="billing-selected-period-empty"><CalendarDays size={25}/><strong>Belum ada periode tagihan</strong><span>Buat periode baru untuk mulai menerbitkan tagihan warga.</span>{role && <button type="button" className="primary-small" onClick={onCreatePeriod}><Plus size={15}/> Buat Periode</button>}</div>}
      {!activePeriodCount && totalPeriodCount > 0 && <div className="billing-no-active-period"><Info size={15}/><div><strong>Tidak ada periode aktif</strong><small>Belum ada periode iuran yang diterbitkan untuk saat ini.</small></div></div>}
    </>
  );
}


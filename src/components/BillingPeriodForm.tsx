import { useEffect, useState } from "react";
import { CalendarCheck, CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock3, FileText, Hash, ListChecks, Plus, Save, Trash2, UsersRound, Wallet, X } from "lucide-react";
import type { FormEvent } from "react";
import type { Family } from "../types";
import { buildPeriodCode } from "../utils/billingCodes";

type PeriodFeeRow = {
  jenis_iuran_id: string;
  kode_periode: string;
  nama_periode: string;
  nominal: string;
};

type PeriodForm = {
  jenis_iuran_id: string;
  kode_periode: string;
  nama_periode: string;
  nominal: string;
  tanggal_mulai: string;
  tanggal_akhir: string;
  tanggal_jatuh_tempo: string;
  target_penerima: string;
};

type FeeType = {
  id: number;
  nama_iuran: string;
  aktif: boolean;
};

type Props = {
  open: boolean;
  periodForm: PeriodForm;
  periodFeeRows: PeriodFeeRow[];
  selectedRecipients: number[];
  families: Family[];
  types: FeeType[];
  onPeriodFormChange: (value: PeriodForm) => void;
  onPeriodFeeRowsChange: (updater: (current: PeriodFeeRow[]) => PeriodFeeRow[]) => void;
  onSelectedRecipientsChange: (updater: (current: number[]) => number[]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const toDateValue = (year: number, monthIndex: number, day: number) =>
  year + "-" + String(monthIndex + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");

const getMonthRange = (year: number, monthIndex: number) => ({
  start: toDateValue(year, monthIndex, 1),
  end: toDateValue(year, monthIndex, new Date(year, monthIndex + 1, 0).getDate()),
});

const getDateParts = (value: string, fallbackDay = 10) => {
  const parts = value.split("-").map(Number);
  return { year: parts[0] || 2027, monthIndex: Number.isFinite(parts[1]) && parts[1] > 0 ? parts[1] - 1 : 0, day: parts[2] || fallbackDay };
};

const formatPeriodDate = (value: string) => {
  if (!value) return "";
  const { year, monthIndex, day } = getDateParts(value);
  return String(day).padStart(2, "0") + " " + MONTHS[monthIndex] + " " + year;
};

export function BillingPeriodForm({
  open,
  periodForm,
  periodFeeRows,
  selectedRecipients,
  families,
  types,
  onPeriodFormChange,
  onPeriodFeeRowsChange,
  onSelectedRecipientsChange,
  onSubmit,
  onClose,
}: Props) {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => getDateParts(periodForm.tanggal_mulai).year);
  const [expandedFeeIndex, setExpandedFeeIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setMonthPickerOpen(false);
      setPickerYear(getDateParts(periodForm.tanggal_mulai).year);
      setExpandedFeeIndex(0);
    }
  }, [open, periodForm.tanggal_mulai]);

  if (!open) return null;

  const selectedDate = getDateParts(periodForm.tanggal_mulai);
  const selectedMonthLabel = MONTHS[selectedDate.monthIndex] + " " + selectedDate.year;

  const selectMonth = (monthIndex: number) => {
    const range = getMonthRange(pickerYear, monthIndex);
    const currentDue = getDateParts(periodForm.tanggal_jatuh_tempo, 10);
    const dueDay = Math.min(currentDue.day, new Date(pickerYear, monthIndex + 1, 0).getDate());
    onPeriodFormChange({
      ...periodForm,
      tanggal_mulai: range.start,
      tanggal_akhir: range.end,
      tanggal_jatuh_tempo: toDateValue(pickerYear, monthIndex, dueDay),
    });
    onPeriodFeeRowsChange(current => current.map(row => {
      const feeType = types.find(type => String(type.id) === row.jenis_iuran_id);
      const previousAutoName = feeType ? feeType.nama_iuran + " " + selectedMonthLabel : "";
      const nextAutoName = feeType ? feeType.nama_iuran + " " + MONTHS[monthIndex] + " " + pickerYear : "";
      return {
        ...row,
        kode_periode: buildPeriodCode(row.jenis_iuran_id, range.start, types),
        nama_periode: !row.nama_periode.trim() || row.nama_periode === previousAutoName ? nextAutoName : row.nama_periode,
      };
    }));
    setMonthPickerOpen(false);
  };

  const updateFeeRow = (index: number, patch: Partial<PeriodFeeRow>) => {
    onPeriodFeeRowsChange(current => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  };

  return (
    <section className="panel billing-period-panel">
      <div className="panel-heading billing-period-panel-heading">
        <div className="billing-period-panel-title">
          <span className="billing-period-panel-icon"><CalendarDays size={21}/></span>
          <div><h3>Form Periode Tagihan</h3><p>Buat dan atur periode tagihan iuran</p></div>
        </div>
        <button type="button" className="billing-period-form-back" aria-label="Kembali" title="Kembali" onClick={onClose}>
          <ChevronLeft size={21}/>
        </button>
      </div>
      <form className="data-form billing-period-form portal-form-system" onSubmit={onSubmit}>
      <section className="wide billing-period-info-group">
        <div className="billing-period-info-heading"><CalendarDays size={16}/> Informasi Periode</div>
        <div className="billing-period-info-fields">
          <div className="billing-period-month-picker-wrap">
            <label className="billing-period-field-label" htmlFor="billing-period-month-trigger">Periode Tagihan <i className="required-indicator">*</i></label>
            <button
              id="billing-period-month-trigger"
              type="button"
              className="billing-period-month-trigger"
              aria-expanded={monthPickerOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setPickerYear(selectedDate.year);
                setMonthPickerOpen(value => !value);
              }}
            >
              <CalendarDays size={16}/>
              <span>{selectedMonthLabel}</span>
              <ChevronDown size={17} className={monthPickerOpen ? "is-rotated" : ""}/>
            </button>
            <div className="billing-period-range-hint">
              <CalendarCheck size={14}/>
              <span>{formatPeriodDate(periodForm.tanggal_mulai)} – {formatPeriodDate(periodForm.tanggal_akhir)}</span>
              <span className="billing-period-range-auto">Otomatis</span>
            </div>
            {monthPickerOpen && (
              <div className="billing-month-picker-popover" role="dialog" aria-label="Pilih bulan dan tahun periode">
                <div className="billing-month-picker-year">
                  <button type="button" aria-label="Tahun sebelumnya" onClick={() => setPickerYear(year => year - 1)}><ChevronLeft size={18}/></button>
                  <strong>{pickerYear}</strong>
                  <button type="button" aria-label="Tahun berikutnya" onClick={() => setPickerYear(year => year + 1)}><ChevronRight size={18}/></button>
                </div>
                <div className="billing-month-picker-grid">
                  {MONTHS.map((month, index) => (
                    <button
                      key={month}
                      type="button"
                      className={pickerYear === selectedDate.year && index === selectedDate.monthIndex ? "is-selected" : ""}
                      aria-pressed={pickerYear === selectedDate.year && index === selectedDate.monthIndex}
                      onClick={() => selectMonth(index)}
                    >{month}</button>
                  ))}
                </div>
                <button type="button" className="billing-month-picker-cancel" onClick={() => setMonthPickerOpen(false)}>Tutup</button>
              </div>
            )}
          </div>
          <label>
            <span className="family-field-label">Jatuh Tempo <i className="required-indicator">*</i></span>
            <span className="family-field-control"><Clock3 size={16}/>
              <input
                required
                type="date"
                min={periodForm.tanggal_mulai}
                max={periodForm.tanggal_akhir}
                value={periodForm.tanggal_jatuh_tempo}
                onChange={e => onPeriodFormChange({ ...periodForm, tanggal_jatuh_tempo: e.target.value })}
              />
            </span>
          </label>
          <label>
            <span className="family-field-label">Target Penerima <i className="required-indicator">*</i></span>
            <span className="family-field-control"><UsersRound size={16}/>
              <select required value={periodForm.target_penerima} onChange={e => onPeriodFormChange({ ...periodForm, target_penerima: e.target.value })}>
                <option value="semua_kk">Semua KK aktif</option>
                <option value="kk_tertentu">KK tertentu</option>
              </select>
            </span>
          </label>
        </div>
      </section>

      <section className="wide billing-period-fee-list">
        <div className="billing-period-fee-heading">
          <div className="billing-period-fee-heading-copy">
            <strong><ListChecks size={16}/> Atur Iuran Periode Ini</strong>
            <small>Atur nominal dan ketentuan setiap jenis iuran.</small>
          </div>
          <span>{periodFeeRows.length} jenis</span>
        </div>
        {periodFeeRows.map((row, index) => {
          const feeType = types.find(type => String(type.id) === row.jenis_iuran_id);
          const isExpanded = expandedFeeIndex === index;
          const feeName = feeType?.nama_iuran || "Jenis Iuran " + (index + 1);
          const amount = row.nominal ? "Rp" + Number(row.nominal).toLocaleString("id-ID") + " / KK" : "Nominal belum diisi";
          const isComplete = Boolean(
            row.jenis_iuran_id &&
            row.nama_periode.trim() &&
            Number.isFinite(Number(row.nominal)) &&
            Number(row.nominal) > 0
          );
          return (
            <article className={"billing-period-fee-card" + (isExpanded ? " is-expanded" : "") + (isComplete ? " is-complete" : "")} key={index}>
              <div className="billing-period-fee-card-heading">
                <button type="button" className="billing-period-fee-toggle" aria-expanded={isExpanded} onClick={() => setExpandedFeeIndex(isExpanded ? -1 : index)}>
                  <span className="billing-period-fee-card-copy"><strong>{feeName}</strong><small>{amount}</small></span>
                  <span className="billing-period-fee-toggle-icons">
                    {isComplete && <CheckCircle2 size={18} aria-label="Jenis iuran lengkap"/>}
                    {isExpanded ? <ChevronUp size={19}/> : <ChevronDown size={19}/>}
                  </span>
                </button>
                {periodFeeRows.length > 1 && (
                  <button type="button" className="billing-period-remove-fee" aria-label={"Hapus " + feeName} onClick={() => {
                    onPeriodFeeRowsChange(current => current.filter((_, i) => i !== index));
                    setExpandedFeeIndex(current => current === index ? Math.max(0, index - 1) : current > index ? current - 1 : current);
                  }}><Trash2 size={15}/></button>
                )}
              </div>
              {isExpanded && (
                <div className="billing-period-fee-fields">
                  <label className="wide">
                    <span className="family-field-label">Jenis Iuran <i className="required-indicator">*</i></span>
                    <span className="family-field-control"><ListChecks size={16}/>
                      <select required value={row.jenis_iuran_id} onChange={e => updateFeeRow(index, {
                        jenis_iuran_id: e.target.value,
                        kode_periode: buildPeriodCode(e.target.value, periodForm.tanggal_mulai, types),
                        nama_periode: row.nama_periode.trim() || ((types.find(type => String(type.id) === e.target.value)?.nama_iuran || "Tagihan") + " " + selectedMonthLabel),
                      })}>
                        <option value="">Pilih jenis iuran</option>
                        {types.filter(type => type.aktif).map(type => <option key={type.id} value={type.id}>{type.nama_iuran}</option>)}
                      </select>
                    </span>
                  </label>
                  <label>
                    <span className="family-field-label">Kode Periode</span>
                    <span className="family-field-control"><Hash size={16}/><input readOnly value={row.kode_periode || buildPeriodCode(row.jenis_iuran_id, periodForm.tanggal_mulai, types)} placeholder="Otomatis setelah jenis iuran dipilih"/></span>
                  </label>
                  <label>
                    <span className="family-field-label">Nama Tagihan <i className="required-indicator">*</i></span>
                    <span className="family-field-control"><FileText size={16}/><input required value={row.nama_periode} onChange={e => updateFeeRow(index, { nama_periode: e.target.value })} placeholder="Contoh: Kas RT Januari 2027"/></span>
                    <small className="billing-period-field-help">Nama yang akan ditampilkan pada tagihan warga.</small>
                  </label>
                  <label>
                    <span className="family-field-label">Nominal per KK <i className="required-indicator">*</i></span>
                    <span className="family-field-control"><Wallet size={16}/><input required type="number" min="1" step="1" inputMode="numeric" value={row.nominal} onChange={e => updateFeeRow(index, { nominal: e.target.value })} placeholder="Masukkan nominal"/></span>
                  </label>
                </div>
              )}
            </article>
          );
        })}
        <button type="button" className="billing-period-add-fee" onClick={() => {
          onPeriodFeeRowsChange(current => [...current, { jenis_iuran_id: "", kode_periode: "", nama_periode: "", nominal: "" }]);
          setExpandedFeeIndex(periodFeeRows.length);
        }}><Plus size={17}/> Tambah Jenis Iuran</button>
      </section>

      {periodForm.target_penerima === "kk_tertentu" && (
        <div className="wide recipient-picker">
          <b>Pilih KK penerima ({selectedRecipients.length} dipilih)</b>
          <div className="recipient-grid">{families.filter(family => family.status_hunian === "aktif").map(family => (
            <label key={family.id_kk} className="recipient-option">
              <input type="checkbox" checked={selectedRecipients.includes(family.id_kk)} onChange={e => onSelectedRecipientsChange(current => e.target.checked ? [...current, family.id_kk] : current.filter(id => id !== family.id_kk))}/>
              <span>{family.nama_kepala_keluarga}<small>{family.kode_kk || "KK " + family.id_kk}</small></span>
            </label>
          ))}</div>
        </div>
      )}

      <div className="form-actions billing-period-form-actions">
        <button className="primary-small billing-period-save" type="submit"><Save size={16}/> Simpan Draft</button>
        <button type="button" className="secondary-button billing-period-cancel danger-text" onClick={onClose}><X size={16}/> Batal</button>
      </div>
      </form>
    </section>
  );
}

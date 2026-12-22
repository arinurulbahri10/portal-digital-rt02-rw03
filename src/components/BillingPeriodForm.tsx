import { CalendarCheck, CalendarDays, Clock3, Plus, Save, Trash2, UsersRound, X } from "lucide-react";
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
  if (!open) return null;

  return (
    <form className="data-form billing-period-form portal-form-system" onSubmit={onSubmit}>
      <div className="wide billing-period-info-group">
        <div className="billing-period-info-heading">Informasi Periode</div>
        <div className="billing-period-info-grid">
          <label className="billing-period-start-field"><span className="billing-period-field-label"><CalendarDays size={14}/> Tanggal Mulai <i className="required-indicator">*</i></span><input required type="date" min="2026-12-01" value={periodForm.tanggal_mulai} onChange={e=>{const tanggal_mulai=e.target.value;onPeriodFormChange({...periodForm,tanggal_mulai});onPeriodFeeRowsChange(current=>current.map(row=>({...row,kode_periode:buildPeriodCode(row.jenis_iuran_id,tanggal_mulai,types)})));}}/></label>
          <label className="billing-period-target-field"><span className="billing-period-field-label"><UsersRound size={14}/> Target Penerima</span><select value={periodForm.target_penerima} onChange={e=>onPeriodFormChange({...periodForm,target_penerima:e.target.value})}><option value="semua_kk">Semua KK aktif</option><option value="kk_tertentu">KK tertentu</option></select></label>
          <label><span className="billing-period-field-label"><CalendarCheck size={14}/> Tanggal Akhir <i className="required-indicator">*</i></span><input required type="date" min={periodForm.tanggal_mulai} value={periodForm.tanggal_akhir} onChange={e=>onPeriodFormChange({...periodForm,tanggal_akhir:e.target.value})}/></label>
          <label><span className="billing-period-field-label"><Clock3 size={14}/> Jatuh Tempo</span><input type="date" min={periodForm.tanggal_mulai} value={periodForm.tanggal_jatuh_tempo} onChange={e=>onPeriodFormChange({...periodForm,tanggal_jatuh_tempo:e.target.value})}/></label>
        </div>
      </div>
      <div className="wide billing-period-fee-list">
        <div className="billing-period-fee-heading"><strong>Jenis Iuran dalam Periode</strong><small>{periodFeeRows.length} jenis</small></div>
        {periodFeeRows.map((row,index)=><div className="billing-period-fee-row" key={index}>
          <div className="billing-period-fee-row-heading"><strong>Jenis Iuran {index+1}</strong>{periodFeeRows.length>1&&<button type="button" className="text-button danger-text billing-period-remove-fee" onClick={()=>onPeriodFeeRowsChange(current=>current.filter((_,i)=>i!==index))}><Trash2 size={14}/> Hapus</button>}</div>
          <label className="billing-period-fee-type-field"><span className="billing-period-field-label">Jenis Iuran <i className="required-indicator">*</i></span><select required value={row.jenis_iuran_id} onChange={e=>onPeriodFeeRowsChange(current=>current.map((item,i)=>i===index?{...item,jenis_iuran_id:e.target.value,kode_periode:buildPeriodCode(e.target.value,periodForm.tanggal_mulai,types)}:item))}><option value="">Pilih jenis iuran</option>{types.filter(t=>t.aktif).map(t=><option key={t.id} value={t.id}>{t.nama_iuran}</option>)}</select></label>
          <label><span className="billing-period-field-label">Kode Periode</span><input readOnly value={row.kode_periode||buildPeriodCode(row.jenis_iuran_id,periodForm.tanggal_mulai,types)} placeholder="Otomatis setelah jenis iuran dipilih"/></label>
          <label><span className="billing-period-field-label">Nama Periode <i className="required-indicator">*</i></span><input required value={row.nama_periode} onChange={e=>onPeriodFeeRowsChange(current=>current.map((item,i)=>i===index?{...item,nama_periode:e.target.value}:item))} placeholder="Kas RT Januari 2027"/></label>
          <div className="billing-period-fee-bottom">
            <label><span className="billing-period-field-label">Nominal per KK <i className="required-indicator">*</i></span><input required type="number" min="1" value={row.nominal} onChange={e=>onPeriodFeeRowsChange(current=>current.map((item,i)=>i===index?{...item,nominal:e.target.value}:item))} placeholder="Rp"/></label>
            {index===periodFeeRows.length-1&&<button type="button" className="primary-small billing-period-add-fee" onClick={()=>onPeriodFeeRowsChange(current=>[...current,{jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:""}])}><Plus size={14}/> Tambah Iuran</button>}
          </div>
        </div>)}
      </div>
      {periodForm.target_penerima==="kk_tertentu"&&<div className="wide recipient-picker"><b>Pilih KK penerima ({selectedRecipients.length} dipilih)</b><div className="recipient-grid">{families.filter(x=>x.status_hunian==="aktif").map(x=><label key={x.id_kk} className="recipient-option"><input type="checkbox" checked={selectedRecipients.includes(x.id_kk)} onChange={e=>onSelectedRecipientsChange(current=>e.target.checked?[...current,x.id_kk]:current.filter(v=>v!==x.id_kk))}/><span>{x.nama_kepala_keluarga}<small>{x.kode_kk||"KK "+x.id_kk}</small></span></label>)}</div></div>}
      <div className="form-actions billing-period-form-actions"><button className="primary-small billing-period-save" type="submit"><Save size={16}/> Simpan Draft</button><button type="button" className="secondary-button billing-period-cancel danger-text" onClick={onClose}><X size={16}/> Batal</button></div>
    </form>
  );
}

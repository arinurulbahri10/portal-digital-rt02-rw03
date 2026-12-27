import { useEffect, useState } from "react";
import { CalendarDays, CalendarCheck, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock3, FileText, Hash, ListChecks, Plus, Save, Trash2, UsersRound, Wallet, X } from "lucide-react";
import type { FormEvent } from "react";
import type { Family } from "../types";
import { buildPeriodCode } from "../utils/billingCodes";

type PeriodFeeRow = { jenis_iuran_id: string; kode_periode: string; nama_periode: string; nominal: string };
type PeriodForm = { jenis_iuran_id: string; kode_periode: string; nama_periode: string; nominal: string; tanggal_mulai: string; tanggal_akhir: string; tanggal_jatuh_tempo: string; target_penerima: string };
type FeeType = { id: number; nama_iuran: string; aktif: boolean };
type Props = {
  open: boolean; periodForm: PeriodForm; periodFeeRows: PeriodFeeRow[]; selectedRecipients: number[];
  families: Family[]; types: FeeType[];
  onPeriodFormChange: (value: PeriodForm) => void;
  onPeriodFeeRowsChange: (updater: (current: PeriodFeeRow[]) => PeriodFeeRow[]) => void;
  onSelectedRecipientsChange: (updater: (current: number[]) => number[]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void;
};
const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const dateValue = (year:number, month:number, day:number) => year+"-"+String(month+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
const monthRange = (year:number, month:number) => ({ start:dateValue(year,month,1), end:dateValue(year,month,new Date(year,month+1,0).getDate()) });
const parts = (value:string, fallback=10) => { const p=value.split("-").map(Number); return { year:p[0]||2027, month:p[1]>0?p[1]-1:0, day:p[2]||fallback }; };
const dateLabel = (value:string) => { if(!value)return ""; const d=parts(value); return String(d.day).padStart(2,"0")+" "+MONTHS[d.month]+" "+d.year; };

export function BillingPeriodFormV2({open,periodForm,periodFeeRows,selectedRecipients,families,types,onPeriodFormChange,onPeriodFeeRowsChange,onSelectedRecipientsChange,onSubmit,onClose}:Props) {
  const [monthOpen,setMonthOpen]=useState(false);
  const [year,setYear]=useState(()=>parts(periodForm.tanggal_mulai).year);
  const [expanded,setExpanded]=useState(0);
  useEffect(()=>{ if(open){setMonthOpen(false);setYear(parts(periodForm.tanggal_mulai).year);setExpanded(0);} },[open,periodForm.tanggal_mulai]);
  if(!open)return null;
  const selected=parts(periodForm.tanggal_mulai);
  const monthLabel=MONTHS[selected.month]+" "+selected.year;
  const chooseMonth=(month:number)=>{
    const range=monthRange(year,month), due=parts(periodForm.tanggal_jatuh_tempo,10);
    const day=Math.min(due.day,new Date(year,month+1,0).getDate());
    onPeriodFormChange({...periodForm,tanggal_mulai:range.start,tanggal_akhir:range.end,tanggal_jatuh_tempo:dateValue(year,month,day)});
    onPeriodFeeRowsChange(current=>current.map(row=>{
      const type=types.find(t=>String(t.id)===row.jenis_iuran_id);
      const previous=type?type.nama_iuran+" "+monthLabel:"";
      const next=type?type.nama_iuran+" "+MONTHS[month]+" "+year:"";
      return {...row,kode_periode:buildPeriodCode(row.jenis_iuran_id,range.start,types),nama_periode:!row.nama_periode.trim()||row.nama_periode===previous?next:row.nama_periode};
    }));
    setMonthOpen(false);
  };
  const updateRow=(index:number,patch:Partial<PeriodFeeRow>)=>onPeriodFeeRowsChange(current=>current.map((row,i)=>i===index?{...row,...patch}:row));
  return <section className="panel billing-period-v2-panel" aria-label="Form Periode Tagihan versi baru">
    <header className="billing-period-v2-header">
      <div className="billing-period-v2-identity">
        <span className="billing-period-v2-icon"><CalendarDays size={22}/></span>
        <span className="billing-period-v2-heading-copy"><strong>Form Periode Tagihan</strong><small>Buat dan atur periode tagihan iuran</small></span>
      </div>
      <button type="button" className="billing-period-v2-back" aria-label="Kembali" title="Kembali" onClick={onClose}><ChevronLeft size={20}/></button>
    </header>
    <form className="billing-period-v2-form" onSubmit={onSubmit}>
      <section className="billing-period-v2-section">
        <div className="billing-period-v2-section-heading"><span><CalendarDays size={16}/></span><div><strong>Informasi periode</strong><small>Atur bulan, jatuh tempo, dan sasaran tagihan.</small></div></div>
        <div className="billing-period-v2-fields">
          <div className="billing-period-v2-field billing-period-v2-month">
            <label htmlFor="billing-period-v2-month">Periode tagihan <i>*</i></label>
            <button id="billing-period-v2-month" type="button" className="billing-period-v2-control" aria-expanded={monthOpen} aria-haspopup="dialog" onClick={()=>{setYear(selected.year);setMonthOpen(v=>!v);}}><CalendarDays size={16}/><span>{monthLabel}</span><ChevronDown size={16}/></button>
            <div className="billing-period-v2-date-hint"><CalendarCheck size={14}/><span>{dateLabel(periodForm.tanggal_mulai)} – {dateLabel(periodForm.tanggal_akhir)}</span><small>Otomatis</small></div>
            {monthOpen&&<div className="billing-period-v2-month-popover" role="dialog" aria-label="Pilih bulan dan tahun periode">
              <div className="billing-period-v2-year"><button type="button" aria-label="Tahun sebelumnya" onClick={()=>setYear(v=>v-1)}><ChevronLeft size={18}/></button><strong>{year}</strong><button type="button" aria-label="Tahun berikutnya" onClick={()=>setYear(v=>v+1)}><ChevronRight size={18}/></button></div>
              <div className="billing-period-v2-month-grid">{MONTHS.map((m,i)=><button key={m} type="button" className={year===selected.year&&i===selected.month?"is-selected":""} aria-pressed={year===selected.year&&i===selected.month} onClick={()=>chooseMonth(i)}>{m}</button>)}</div>
              <button type="button" className="billing-period-v2-close-picker" onClick={()=>setMonthOpen(false)}>Tutup</button>
            </div>}
          </div>
          <label className="billing-period-v2-field"><span>Jatuh tempo <i>*</i></span><span className="billing-period-v2-control"><Clock3 size={16}/><input required type="date" min={periodForm.tanggal_mulai} max={periodForm.tanggal_akhir} value={periodForm.tanggal_jatuh_tempo} onChange={e=>onPeriodFormChange({...periodForm,tanggal_jatuh_tempo:e.target.value})}/></span></label>
          <label className="billing-period-v2-field"><span>Target penerima <i>*</i></span><span className="billing-period-v2-control"><UsersRound size={16}/><select required value={periodForm.target_penerima} onChange={e=>onPeriodFormChange({...periodForm,target_penerima:e.target.value})}><option value="semua_kk">Semua KK aktif</option><option value="kk_tertentu">KK tertentu</option></select></span></label>
        </div>
      </section>

      <section className="billing-period-v2-section">
        <div className="billing-period-v2-section-heading"><span><ListChecks size={16}/></span><div><strong>Daftar tagihan periode</strong><small>Atur jenis iuran, nama tagihan, dan nominal per KK.</small></div><em>{periodFeeRows.length} jenis</em></div>
        <div className="billing-period-v2-fees">{periodFeeRows.map((row,index)=>{
          const type=types.find(t=>String(t.id)===row.jenis_iuran_id), expandedNow=expanded===index;
          const name=type?.nama_iuran||"Jenis iuran "+(index+1);
          const amount=row.nominal?"Rp"+Number(row.nominal).toLocaleString("id-ID")+" / KK":"Nominal belum diisi";
          const complete=Boolean(row.jenis_iuran_id&&row.nama_periode.trim()&&Number.isFinite(Number(row.nominal))&&Number(row.nominal)>0);
          return <article className={"billing-period-v2-fee"+(expandedNow?" is-expanded":"")+(complete?" is-complete":"")} key={index}>
            <div className="billing-period-v2-fee-head"><button type="button" className="billing-period-v2-fee-toggle" aria-expanded={expandedNow} onClick={()=>setExpanded(expandedNow?-1:index)}><span><strong>{name}</strong><small>{amount}</small></span><span className="billing-period-v2-fee-icons">{complete&&<CheckCircle2 size={17} />}{expandedNow?<ChevronUp size={18}/>:<ChevronDown size={18}/>}</span></button>{periodFeeRows.length>1&&<button type="button" className="billing-period-v2-remove" aria-label={"Hapus "+name} onClick={()=>{onPeriodFeeRowsChange(current=>current.filter((_,i)=>i!==index));setExpanded(current=>current===index?Math.max(0,index-1):current>index?current-1:current);}}><Trash2 size={15}/></button>}</div>
            {expandedNow&&<div className="billing-period-v2-fee-fields">
              <label className="billing-period-v2-field billing-period-v2-full"><span>Jenis iuran <i>*</i></span><span className="billing-period-v2-control"><ListChecks size={16}/><select required value={row.jenis_iuran_id} onChange={e=>updateRow(index,{jenis_iuran_id:e.target.value,kode_periode:buildPeriodCode(e.target.value,periodForm.tanggal_mulai,types),nama_periode:row.nama_periode.trim()||((types.find(t=>String(t.id)===e.target.value)?.nama_iuran||"Tagihan")+" "+monthLabel)})}><option value="">Pilih jenis iuran</option>{types.filter(t=>t.aktif).map(t=><option key={t.id} value={t.id}>{t.nama_iuran}</option>)}</select></span></label>
              <label className="billing-period-v2-field"><span>Kode periode</span><span className="billing-period-v2-control"><Hash size={16}/><input readOnly value={row.kode_periode||buildPeriodCode(row.jenis_iuran_id,periodForm.tanggal_mulai,types)} placeholder="Otomatis setelah jenis iuran dipilih"/></span></label>
              <label className="billing-period-v2-field"><span>Nama tagihan <i>*</i></span><span className="billing-period-v2-control"><FileText size={16}/><input required value={row.nama_periode} onChange={e=>updateRow(index,{nama_periode:e.target.value})} placeholder="Contoh: Kas RT Januari 2027"/></span><small>Nama yang akan ditampilkan pada tagihan warga.</small></label>
              <label className="billing-period-v2-field"><span>Nominal per KK <i>*</i></span><span className="billing-period-v2-control"><Wallet size={16}/><input required type="number" min="1" step="1" inputMode="numeric" value={row.nominal} onChange={e=>updateRow(index,{nominal:e.target.value})} placeholder="Masukkan nominal"/></span></label>
            </div>}
          </article>;
        })}</div>
        <button type="button" className="billing-period-v2-add" onClick={()=>{onPeriodFeeRowsChange(current=>[...current,{jenis_iuran_id:"",kode_periode:"",nama_periode:"",nominal:""}]);setExpanded(periodFeeRows.length);}}><Plus size={16}/> Tambah jenis iuran</button>
      </section>

      {periodForm.target_penerima==="kk_tertentu"&&<section className="billing-period-v2-section billing-period-v2-recipients">
        <div className="billing-period-v2-section-heading"><span><UsersRound size={16}/></span><div><strong>Pilih KK penerima</strong><small>{selectedRecipients.length} keluarga dipilih</small></div></div>
        <div className="billing-period-v2-recipient-grid">{families.filter(f=>f.status_hunian==="aktif").map(f=><label key={f.id_kk} className="billing-period-v2-recipient"><input type="checkbox" checked={selectedRecipients.includes(f.id_kk)} onChange={e=>onSelectedRecipientsChange(current=>e.target.checked?[...current,f.id_kk]:current.filter(id=>id!==f.id_kk))}/><span><strong>{f.nama_kepala_keluarga}</strong><small>{f.kode_kk||"KK "+f.id_kk}</small></span></label>)}</div>
      </section>}
      <footer className="billing-period-v2-actions"><button className="billing-period-v2-save" type="submit"><Save size={16}/> Simpan Draft</button><button type="button" className="billing-period-v2-cancel" onClick={onClose}><X size={16}/> Batal</button></footer>
    </form>
  </section>;
}

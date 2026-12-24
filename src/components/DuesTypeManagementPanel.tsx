import { BadgeCheck, CalendarDays, FileText, Hash, Layers, LockKeyhole, MoreVertical, Pencil, ReceiptText, Save, WalletCards, X } from "lucide-react";
import type { Role } from "../types";
import { canManageModule } from "../utils/roleAccess";

type DuesTypeManagementPanelProps = {
  role: Role | null;
  typeForm: any;
  types: any[];
  categories: any[];
  periods: any[];
  duesTypeSaving: boolean;
  expandedDuesActions: number | null;
  onTypeFormChange: (value: any) => void;
  onExpandedActionsChange: (value: number | null) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onToggle: (id: number, active: boolean) => void;
  onDelete: (id: number, name: string) => void;
  buildCode: (name: string) => string;
  renderTable: (headers: string[], rows: React.ReactNode[]) => React.ReactNode;
};

export function DuesTypeManagementPanel({
  role, typeForm, types, categories, periods, duesTypeSaving, expandedDuesActions,
  onTypeFormChange, onExpandedActionsChange, onSubmit, onToggle, onDelete, buildCode, renderTable,
}: DuesTypeManagementPanelProps) {
  const canManage = canManageModule(role, "Iuran & Tagihan");
  const editType = (type: any) => onTypeFormChange({
    nama_iuran: type.nama_iuran,
    kode_iuran: type.kode_iuran || buildCode(type.nama_iuran),
    kategori: type.kategori || "insidental",
    frekuensi: type.frekuensi || "sekali",
    kategori_kas_id: String(type.kategori_kas_id || ""),
    deskripsi: type.deskripsi || "",
    editingId: type.id,
  });

  const emptyState = (
    <div className="empty-state billing-empty-state">
      <span className="billing-empty-icon"><Layers size={28}/></span>
      <b>Belum Ada Jenis Iuran</b>
      <span>{canManage ? "Tambahkan jenis iuran agar dapat digunakan saat membuat periode tagihan." : "Belum ada jenis iuran yang tersedia untuk ditampilkan."}</span>
    </div>
  );

  return (
    <div id="billing-types-anchor" className="billing-types-anchor">
      <section className="panel dues-type-panel">
          <div className="panel-heading">
            <div className="billing-section-title">
              <span className="billing-section-icon"><ReceiptText size={20}/></span>
              <div><h3>{canManage ? "Kelola Jenis Tagihan" : "Jenis Iuran"}</h3><p>{canManage ? "Kelola jenis iuran warga" : "Daftar jenis iuran yang tersedia"}</p></div>
            </div>
          </div>
          {canManage && <form className="data-form dues-type-form family-form" onSubmit={onSubmit}>
            <label className="wide"><span className="family-field-label"><ReceiptText size={15}/> Nama Jenis Iuran <i className="required-indicator">*</i></span><span className="family-field-control"><FileText size={17}/><input required maxLength={80} value={typeForm.nama_iuran} onChange={e=>onTypeFormChange({...typeForm,nama_iuran:e.target.value,kode_iuran:buildCode(e.target.value)})} placeholder="Contoh: Iuran Kegiatan 17 Agustus"/></span></label>
            <label className="wide"><span className="family-field-label"><Hash size={15}/> Kode Iuran</span><span className="family-field-control dues-code-control"><input readOnly value={typeForm.kode_iuran||buildCode(typeForm.nama_iuran)} placeholder="Kode otomatis"/><LockKeyhole size={16}/></span><small className="muted small dues-type-help">Dibuat otomatis dari nama iuran dan tidak dapat diedit.</small></label>
            <label><span className="family-field-label"><Layers size={15}/> Tipe Iuran <i className="required-indicator">*</i></span><span className="family-field-control"><Layers size={17}/><select required value={typeForm.kategori} onChange={e=>onTypeFormChange({...typeForm,kategori:e.target.value})}><option value="rutin">Rutin</option><option value="kegiatan">Kegiatan</option><option value="insidental">Insidental</option></select></span></label>
            <label><span className="family-field-label"><CalendarDays size={15}/> Frekuensi <i className="required-indicator">*</i></span><span className="family-field-control"><CalendarDays size={17}/><select required value={typeForm.frekuensi} onChange={e=>onTypeFormChange({...typeForm,frekuensi:e.target.value})}><option value="bulanan">Rutin Bulanan</option><option value="tahunan">Tahunan</option><option value="sekali">Sekali / Insidental</option></select></span></label>
            <label className="wide"><span className="family-field-label"><WalletCards size={15}/> Kategori Kas <i className="required-indicator">*</i></span><span className="family-field-control"><WalletCards size={17}/><select required value={typeForm.kategori_kas_id} onChange={e=>onTypeFormChange({...typeForm,kategori_kas_id:e.target.value})}><option value="">Pilih kategori pemasukan</option>{categories.filter(x=>x.aktif&&x.jenis_transaksi==="pemasukan").map(x=><option key={x.id} value={x.id}>{x.nama_kategori}</option>)}</select></span><small className="muted small dues-type-help">Diambil dari kategori pemasukan aktif pada menu Kategori Kas.</small></label>
            <label className="wide"><span className="family-field-label"><FileText size={15}/> Deskripsi <small>(opsional)</small></span><span className="family-field-control"><FileText size={17}/><input maxLength={180} value={typeForm.deskripsi} onChange={e=>onTypeFormChange({...typeForm,deskripsi:e.target.value})} placeholder="Keterangan singkat jenis iuran"/></span></label>
            <div className="dues-type-status-row wide"><span><BadgeCheck size={16}/> Status setelah disimpan</span><span className="status-pill payment-paid">Aktif</span></div>
            <div className="form-actions wide"><button className="primary-small" type="submit" disabled={duesTypeSaving}><Save size={16}/>{duesTypeSaving?"Menyimpan…":typeForm.editingId?"Simpan Perubahan":"Tambah Jenis Iuran"}</button>{typeForm.editingId&&<button className="secondary-button dues-type-cancel" type="button" onClick={()=>onTypeFormChange({nama_iuran:"",kode_iuran:"",kategori:"insidental",frekuensi:"sekali",kategori_kas_id:"",deskripsi:"",editingId:null})}><X size={15}/>Batal</button>}</div>
          </form>}
          <div className="desktop-record-table">{types.length===0?emptyState:renderTable(canManage ? ["Nama Jenis Iuran","Tipe","Kategori Kas","Status","Aksi"] : ["Nama Jenis Iuran","Tipe","Kategori Kas","Status"],types.map(t=><tr key={t.id}><td><b>{t.nama_iuran}</b><small className="cell-sub">{t.kode_iuran}</small></td><td>{t.kategori==="rutin"?"Rutin":t.kategori==="kegiatan"?"Kegiatan":"Insidental"} · {t.frekuensi==="bulanan"?"Bulanan":t.frekuensi==="tahunan"?"Tahunan":"Sekali"}</td><td>{categories.find(x=>x.id===t.kategori_kas_id)?.nama_kategori||"—"}</td><td><span className={"status-pill "+(t.aktif?"payment-paid status-active":"payment-unpaid")}>{t.aktif?"Aktif":"Nonaktif"}</span></td>{canManage && <td><button type="button" className="text-button" onClick={()=>editType(t)}><Pencil size={14}/>Edit</button><button type="button" className="text-button" onClick={()=>onToggle(t.id,t.aktif)}>{t.aktif?"Nonaktifkan":"Aktifkan"}</button>{!periods.some(p=>p.jenis_iuran_id===t.id)&&<button type="button" className="text-button danger-text" onClick={()=>onDelete(t.id,t.nama_iuran)}>Hapus</button>}</td>}</tr>))}</div>
          <div className="dues-type-compact-list">
            <div className="dues-type-list-heading"><b>Daftar Jenis Iuran</b><span>{types.length} jenis</span></div>
            {types.length===0?emptyState:types.map(t=><article className="dues-type-compact-row" key={t.id}><div className="dues-type-compact-copy"><div className="dues-type-compact-title"><b>{t.nama_iuran}</b><span className={"status-pill "+(t.aktif?"payment-paid":"payment-unpaid")}>{t.aktif?"Aktif":"Nonaktif"}</span></div><div className="dues-type-compact-meta"><span>{t.kode_iuran||"Tanpa kode"}</span><i>·</i><span>{t.kategori==="rutin"?"Rutin":t.kategori==="kegiatan"?"Kegiatan":"Insidental"} / {t.frekuensi==="bulanan"?"Bulanan":t.frekuensi==="tahunan"?"Tahunan":"Sekali"}</span><i>·</i><span>{categories.find(x=>x.id===t.kategori_kas_id)?.nama_kategori||"—"}</span></div></div>{canManage && <div className="dues-type-compact-actions"><button type="button" className="dues-type-icon-action" aria-label={"Edit "+t.nama_iuran} onClick={()=>{onExpandedActionsChange(null);editType(t);}}><Pencil size={16}/></button><button type="button" className="dues-type-icon-action" aria-label={"Tindakan "+t.nama_iuran} aria-expanded={expandedDuesActions===t.id} onClick={()=>onExpandedActionsChange(expandedDuesActions===t.id?null:t.id)}><MoreVertical size={17}/></button>{expandedDuesActions===t.id&&<div className="dues-type-action-menu"><button type="button" onClick={()=>{onExpandedActionsChange(null);onToggle(t.id,t.aktif);}}>{t.aktif?"Nonaktifkan":"Aktifkan"}</button>{!periods.some(p=>p.jenis_iuran_id===t.id)&&<button type="button" className="danger-text" onClick={()=>{onExpandedActionsChange(null);onDelete(t.id,t.nama_iuran);}}>Hapus</button>}</div>}</div>}</article>)}
          </div>
        </section>
    </div>
  );
}

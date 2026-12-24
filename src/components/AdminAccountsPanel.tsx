import { Search, ShieldCheck } from "lucide-react";
import { dateID } from "../utils/format";

type AdminAccount = {
  id: string;
  nama?: string | null;
  email?: string | null;
  role?: string | null;
  created_at?: string | null;
  aktif?: boolean;
};

type AdminForm = {
  nama_lengkap: string;
  email: string;
  password: string;
  role: string;
};

type Props = {
  adminForm: AdminForm;
  adminBusy: boolean;
  adminSearch: string;
  adminUsers: AdminAccount[];
  filteredAdminUsers: AdminAccount[];
  onAdminFormChange: (value: AdminForm) => void;
  onAdminSearchChange: (value: string) => void;
  onCreate: (event: React.FormEvent<HTMLFormElement>) => void;
  onLoad: () => void;
  onResetPassword: (userId: string) => void;
  onToggleActive: (userId: string, active: boolean) => void;
  onRoleChange: (userId: string, role: string) => void;
};

export function AdminAccountsPanel({
  adminForm, adminBusy, adminSearch, filteredAdminUsers,
  onAdminFormChange, onAdminSearchChange, onCreate, onLoad,
  onResetPassword, onToggleActive, onRoleChange,
}: Props) {
  return (
    <details className="panel settings-accordion">
      <summary className="settings-accordion-head"><span className="settings-accordion-icon"><ShieldCheck size={18}/></span><div><h3>Akun Pengurus</h3><p>Kelola akun dan akses petugas.</p></div><span className="settings-accordion-chevron">⌄</span></summary>
      <div className="settings-accordion-content">
        <div className="settings-inline-action"><button type="button" className="secondary-button" onClick={onLoad}>Muat Akun</button></div>
        <form className="data-form portal-form-system admin-account-create-form" onSubmit={onCreate}>
          <label><span>Nama Lengkap <i className="required-indicator">*</i></span><input required value={adminForm.nama_lengkap} onChange={e=>onAdminFormChange({...adminForm,nama_lengkap:e.target.value})} placeholder="Nama petugas"/></label>
          <label><span>Email Login <i className="required-indicator">*</i></span><input required type="email" value={adminForm.email} onChange={e=>onAdminFormChange({...adminForm,email:e.target.value})} placeholder="petugas@email.com"/></label>
          <label><span>Peran Akun <i className="required-indicator">*</i></span><select required value={adminForm.role} onChange={e=>onAdminFormChange({...adminForm,role:e.target.value})}><option value="petugas">Admin / Petugas</option><option value="ketua_rt">Ketua RT</option><option value="bendahara">Bendahara</option><option value="sekretaris">Sekretaris</option></select></label>
          <label><span>Kata Sandi Awal <i className="required-indicator">*</i></span><input required type="password" minLength={8} value={adminForm.password} onChange={e=>onAdminFormChange({...adminForm,password:e.target.value})} placeholder="Minimal 8 karakter"/></label>
          <div className="form-actions"><button className="primary-small" disabled={adminBusy}>{adminBusy?"Menyimpan…":"Buat Akun Pengurus"}</button></div>
        </form>
        <div className="cash-filter-toolbar"><div className="search-box"><Search size={15}/><input value={adminSearch} onChange={e=>onAdminSearchChange(e.target.value)} placeholder="Cari nama, email, atau peran akun"/></div><span className="muted small">{filteredAdminUsers.length} akun</span></div>
        <div className="desktop-record-table"><table><thead><tr>{["Nama","Email","Peran","Tanggal Dibuat","Status","Aksi"].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>{filteredAdminUsers.map(u=><tr key={u.id}><td>{u.nama||"—"}</td><td>{u.email||"—"}</td><td>{u.role==="tanpa_role"?"Belum diberi akses":u.role}</td><td>{u.created_at?dateID(u.created_at):"—"}</td><td><span className={`status-pill settings-status-pill ${u.aktif?"settings-status-active":"settings-status-inactive"}`}>{u.aktif?"Aktif":"Nonaktif"}</span></td><td>{u.role!=="super_admin"&&u.role!=="tanpa_role"?<><select aria-label={"Ubah peran "+(u.nama||u.email||"akun")} value={u.role||"petugas"} onChange={e=>onRoleChange(u.id,e.target.value)}><option value="ketua_rt">Ketua RT</option><option value="bendahara">Bendahara</option><option value="sekretaris">Sekretaris</option><option value="petugas">Admin / Petugas</option><option value="admin" disabled>Legacy Admin (tidak dapat dipilih)</option></select>{u.aktif?<><button className="text-button" onClick={()=>onResetPassword(u.id)}>Ubah sandi</button><button className="text-button danger-text" onClick={()=>onToggleActive(u.id,false)}>Nonaktifkan</button></>:<button className="text-button" onClick={()=>onToggleActive(u.id,true)}>Aktifkan</button>}</>:<span className="muted small">{u.role==="tanpa_role"?"Tidak memiliki akses":"Dilindungi"}</span>}</td></tr>)}</tbody></table></div>
        <div className="mobile-record-list">{filteredAdminUsers.length===0?<p className="muted small">Tidak ada akun yang cocok.</p>:filteredAdminUsers.map(u=><article className="mobile-record-card" key={u.id}><div className="mobile-record-head"><b>{u.nama||"Tanpa nama"}</b><span className={`status-pill settings-status-pill ${u.aktif?"settings-status-active":"settings-status-inactive"}`}>{u.aktif?"Aktif":"Nonaktif"}</span></div><small>{u.email||"Email tidak tersedia"} · {u.role==="tanpa_role"?"Belum diberi akses":u.role}</small><div className="mobile-record-meta"><span>Dibuat</span><b>{u.created_at?dateID(u.created_at):"—"}</b></div>{u.role!=="super_admin"&&u.role!=="tanpa_role"?<><label className="small">Peran<select aria-label={"Ubah peran "+(u.nama||u.email||"akun")} value={u.role||"petugas"} onChange={e=>onRoleChange(u.id,e.target.value)}><option value="ketua_rt">Ketua RT</option><option value="bendahara">Bendahara</option><option value="sekretaris">Sekretaris</option><option value="petugas">Admin / Petugas</option><option value="admin" disabled>Legacy Admin (tidak dapat dipilih)</option></select></label>{u.aktif?<div className="form-actions"><button className="text-button" onClick={()=>onResetPassword(u.id)}>Ubah sandi</button><button className="text-button danger-text" onClick={()=>onToggleActive(u.id,false)}>Nonaktifkan</button></div>:<button className="text-button" onClick={()=>onToggleActive(u.id,true)}>Aktifkan</button>}</>:<span className="muted small">{u.role==="tanpa_role"?"Tidak memiliki akses":"Akun dilindungi"}</span>}</article>)}</div>
      </div>
    </details>
  );
}

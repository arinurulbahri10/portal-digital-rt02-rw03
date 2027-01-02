import { ShieldCheck, X } from "lucide-react";
import { ExceptionForm } from "./ExceptionForm";
import type { Exception, Family, Role } from "../types";
import { dateID, money } from "../utils/format";

type Props = {
  role: Role | null;
  onClose: () => void;
  exceptionForm: any;
  families: Family[];
  exceptionSearch: string;
  exceptionStatusFilter: string;
  filteredExceptions: Exception[];
  familyName: (id: number) => string;
  onFormChange: (value: any) => void;
  onSave: (event: React.FormEvent) => void;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onToggle: (id: number, active: boolean) => void;
  renderTable: (headers: string[], rows: React.ReactNode[]) => React.ReactNode;
};

export function ExceptionManagementPage({
  role, onClose, exceptionForm, families, exceptionSearch, exceptionStatusFilter,
  filteredExceptions, familyName, onFormChange, onSave, onSearchChange,
  onStatusFilterChange, onToggle, renderTable,
}: Props) {
  return (
    <section className="panel exception-page-panel exception-master-panel" aria-label="Pengecualian Iuran">
      <header className="exception-master-header">
        <span className="exception-master-header-icon"><ShieldCheck aria-hidden="true" /></span>
        <div className="exception-master-header-copy">
          <h2>Pengecualian Iuran</h2>
          <p>Kelola pengecualian tagihan iuran per KK</p>
        </div>
        <button type="button" className="exception-master-header-close" aria-label="Tutup halaman Pengecualian Iuran" onClick={onClose}><X aria-hidden="true" /></button>
      </header>
      {role === "super_admin" && (
        <ExceptionForm value={exceptionForm} families={families} onChange={onFormChange} onSubmit={onSave} />
      )}
      <section className="exception-master-list" aria-label="Daftar pengecualian">
        <div className="cash-filter-toolbar">
          <div className="search-box"><input aria-label="Cari pengecualian" value={exceptionSearch} onChange={e => onSearchChange(e.target.value)} placeholder="Cari nama / kode KK / alasan" /></div>
          <select aria-label="Filter status pengecualian" value={exceptionStatusFilter} onChange={e => onStatusFilterChange(e.target.value)}>
            <option value="semua">Semua status</option><option value="aktif">Aktif</option><option value="nonaktif">Nonaktif</option>
          </select>
        </div>
        <div className="desktop-record-table">{renderTable(["Kepala Keluarga","Perlakuan","Nominal","Masa Berlaku","Alasan","Status","Aksi"], filteredExceptions.map(x => <tr key={x.id}>
          <td>{familyName(x.id_kk)}</td><td>{x.jenis_perlakuan === "bebas_iuran" ? "Bebas iuran" : "Nominal khusus"}</td><td>{x.nominal_khusus == null ? "—" : money(x.nominal_khusus)}</td><td>{dateID(x.berlaku_mulai)} – {dateID(x.berlaku_sampai)}</td><td>{x.alasan || "—"}</td>
          <td><span className={`status-pill exception-status-pill ${x.aktif ? "exception-status-active status-active" : "exception-status-inactive"}`}>{x.aktif ? "Aktif" : "Nonaktif"}</span></td>
          <td>{role === "super_admin" && <button className="text-button" onClick={() => onToggle(x.id, x.aktif)}>{x.aktif ? "Nonaktifkan" : "Aktifkan"}</button>}</td>
        </tr>))}</div>
        <div className="mobile-record-list">{filteredExceptions.length === 0 ? <p className="muted small">Tidak ada pengecualian yang cocok.</p> : filteredExceptions.map(x => <article className="mobile-record-card" key={x.id}>
          <div className="mobile-record-head"><b>{familyName(x.id_kk)}</b><span className={`status-pill exception-status-pill ${x.aktif ? "exception-status-active" : "exception-status-inactive"}`}>{x.aktif ? "Aktif" : "Nonaktif"}</span></div>
          <small>{x.jenis_perlakuan === "bebas_iuran" ? "Bebas iuran" : "Nominal khusus"} · {x.nominal_khusus == null ? "Tanpa nominal" : money(x.nominal_khusus)}</small>
          <div className="mobile-record-meta"><span>Berlaku mulai</span><b>{dateID(x.berlaku_mulai)}</b><span>Berlaku sampai</span><b>{dateID(x.berlaku_sampai)}</b></div>
          <p className="mobile-record-description">{x.alasan || "Tidak ada catatan"}</p>
          {role === "super_admin" && <button className="text-button" onClick={() => onToggle(x.id, x.aktif)}>{x.aktif ? "Nonaktifkan" : "Aktifkan"}</button>}
        </article>)}</div>
      </section>
    </section>
  );
}

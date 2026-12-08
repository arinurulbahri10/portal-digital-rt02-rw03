import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import { Coins } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Category } from "../types";

type CategoryForm = {
  kode_kategori: string;
  nama_kategori: string;
  jenis_transaksi: string;
};

type CategoryManagementPageProps = {
  categories: Category[];
  categoryForm: CategoryForm;
  setCategoryForm: Dispatch<SetStateAction<CategoryForm>>;
  onAddCategory: (event: FormEvent) => void;
  onToggleCategory: (id: number, aktif: boolean) => void;
  renderTable: (headers: string[], rows: ReactNode) => ReactNode;
};

export function CategoryManagementPage({
  categories,
  categoryForm,
  setCategoryForm,
  onAddCategory,
  onToggleCategory,
  renderTable
}: CategoryManagementPageProps) {
  return (
    <section className="page-section category-management-page">
      <PageHeading icon={Coins} title="Kategori Kas" description="Kelola kategori pemasukan dan pengeluaran Buku Kas" />
      <details className="panel settings-accordion category-management-panel" open>
        <summary className="settings-accordion-head"><span className="settings-accordion-icon"><Coins size={18}/></span><div><h3>Pengaturan Kategori Kas</h3><p>Tambah kategori dan atur status penggunaannya di Buku Kas.</p></div><span className="settings-accordion-chevron">⌄</span></summary>
        <form className="data-form" onSubmit={onAddCategory}>
          <label><span>Kode Kategori <i className="required-indicator">*</i></span><input required value={categoryForm.kode_kategori} onChange={e=>setCategoryForm({...categoryForm,kode_kategori:e.target.value.toUpperCase().replace(/\\s+/g,"-")})} placeholder="PEMASUKAN-DONASI"/></label>
          <label><span>Nama Kategori <i className="required-indicator">*</i></span><input required value={categoryForm.nama_kategori} onChange={e=>setCategoryForm({...categoryForm,nama_kategori:e.target.value})} placeholder="Donasi Warga"/></label>
          <label>Jenis Transaksi<select value={categoryForm.jenis_transaksi} onChange={e=>setCategoryForm({...categoryForm,jenis_transaksi:e.target.value})}><option value="pemasukan">Pemasukan</option><option value="pengeluaran">Pengeluaran</option><option value="saldo_awal">Saldo Awal</option></select></label>
          <div className="form-actions"><button className="primary-small">Tambah Kategori</button></div>
        </form>
        <div className="cash-filter-toolbar"><b>Daftar Kategori</b><span className="muted small">{categories.length} kategori</span></div>
        <div className="desktop-record-table">{renderTable(["Kode","Nama Kategori","Jenis","Status","Aksi"],categories.map(c=><tr key={c.id}><td>{c.kode_kategori}</td><td>{c.nama_kategori}</td><td>{c.jenis_transaksi==="pemasukan"?"Pemasukan":c.jenis_transaksi==="pengeluaran"?"Pengeluaran":"Saldo Awal"}</td><td><span className={`status-pill settings-status-pill ${c.aktif?"settings-status-active status-active":"settings-status-inactive"}`}>{c.aktif?"Aktif":"Nonaktif"}</span></td><td><button className="text-button" onClick={()=>onToggleCategory(c.id,c.aktif)}>{c.aktif?"Nonaktifkan":"Aktifkan"}</button></td></tr>))}</div>
        <div className="mobile-record-list">{categories.length===0?<p className="muted small">Belum ada kategori kas.</p>:categories.map(c=><article className="mobile-record-card" key={c.id}><div className="mobile-record-head"><b>{c.nama_kategori}</b><span className={`status-pill settings-status-pill ${c.aktif?"settings-status-active status-active":"settings-status-inactive"}`}>{c.aktif?"Aktif":"Nonaktif"}</span></div><small>{c.kode_kategori} · {c.jenis_transaksi==="pemasukan"?"Pemasukan":c.jenis_transaksi==="pengeluaran"?"Pengeluaran":"Saldo Awal"}</small><div className="form-actions"><button className="text-button" onClick={()=>onToggleCategory(c.id,c.aktif)}>{c.aktif?"Nonaktifkan":"Aktifkan"}</button></div></article>)}</div>
      </details>
    </section>
  );
}
